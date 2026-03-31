"""FastAPI REST 接口"""

import json
import re
import uuid
from datetime import datetime
from fastapi import APIRouter, Request, HTTPException
from fastapi.responses import StreamingResponse
from loguru import logger
import anthropic
import httpx

from app.models.schemas import ChatRequest, ChatResponse, SessionCreateResponse
from app.agent.orchestrator import run_agent, get_client
from app.agent.tools import TOOLS, execute_tool
from app.agent.prompts import build_system_prompt
from app.config import settings

router = APIRouter()

AVAILABLE_TOPICS = [
    {"id": "transformer_attention", "name": "Transformer / Attention", "description": "自注意力机制、多头注意力、位置编码"},
    {"id": "bert_pretrain", "name": "BERT / 预训练", "description": "MLM、NSP、BERT变体"},
    {"id": "gpt_decoder", "name": "GPT / 解码器", "description": "自回归生成、GPT系列、解码策略"},
    {"id": "lora_peft", "name": "LoRA / 参数高效微调", "description": "LoRA、Adapter、Prefix-Tuning"},
    {"id": "distillation_quantization", "name": "蒸馏与量化", "description": "知识蒸馏、模型量化、剪枝"},
    {"id": "rag_retrieval", "name": "RAG / 检索增强", "description": "向量检索、RAG流程、Embedding"},
    {"id": "agent_function_calling", "name": "Agent / Function Calling", "description": "Agent架构、工具调用、ReAct"},
    {"id": "training_optimization", "name": "训练优化", "description": "优化器、学习率调度、正则化"},
    {"id": "sft_rlhf_dpo", "name": "SFT / RLHF / DPO", "description": "指令微调、人类反馈强化学习、DPO"},
    {"id": "traditional_ml", "name": "传统机器学习", "description": "SVM、决策树、集成方法"},
    {"id": "nlp_tasks", "name": "NLP 基础任务", "description": "分词、NER、文本分类、情感分析"},
    {"id": "math_foundations", "name": "数学基础", "description": "线性代数、概率论、信息论"},
]


@router.post("/session/new")
async def create_session(request: Request):
    session_id = uuid.uuid4().hex[:12]
    session_store = request.app.state.session_store
    session_store.create(session_id)
    logger.info("创建新会话: {}", session_id)
    return SessionCreateResponse(
        session_id=session_id,
        created_at=datetime.now().isoformat(),
    )


@router.post("/chat")
async def chat(req: ChatRequest, request: Request):
    session_store = request.app.state.session_store
    retriever = request.app.state.retriever

    session = session_store.get(req.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="会话不存在，请先创建会话")

    logger.info("收到消息: session={}, message={}", req.session_id, req.message[:50])

    result = await run_agent(
        user_message=req.message,
        session=session,
        retriever=retriever,
    )

    return ChatResponse(
        response=result["response"],
        grading_report=result.get("grading_report"),
    )


@router.get("/session/{session_id}/report")
async def get_report(session_id: str, request: Request):
    session_store = request.app.state.session_store
    session = session_store.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="会话不存在")

    reports = [r.model_dump() for r in session.grading_reports]
    return {
        "latest_report": reports[-1] if reports else None,
        "total_reports": len(reports),
        "reports": reports,
    }


@router.get("/session/{session_id}/stats")
async def get_stats(session_id: str, request: Request):
    session_store = request.app.state.session_store
    session = session_store.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="会话不存在")

    return session.get_stats().model_dump()


@router.get("/topics")
async def get_topics():
    return {"topics": AVAILABLE_TOPICS}


@router.post("/session/{session_id}/settings")
async def update_settings(session_id: str, request: Request):
    session_store = request.app.state.session_store
    session = session_store.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="会话不存在")

    body = await request.json()
    if "preferred_topic" in body:
        session.preferred_topic = body["preferred_topic"]
    if "difficulty" in body:
        session.difficulty = body["difficulty"]

    logger.info("更新设置: session={}, topic={}, difficulty={}",
                session_id, session.preferred_topic, session.difficulty)
    return {"status": "ok"}


# ==================== 流式输出端点（SSE）====================

TOOL_STATUS_MAP = {
    "search_knowledge_base": "正在检索知识库...",
    "generate_question": "正在生成面试题...",
    "grade_answer": "正在评分中...",
    "get_session_stats": "正在获取统计数据...",
    "get_weak_areas": "正在分析薄弱领域...",
}


@router.post("/chat/stream")
async def chat_stream(req: ChatRequest, request: Request):
    """SSE 流式聊天端点，逐 token 推送到前端。"""
    session_store = request.app.state.session_store
    retriever = request.app.state.retriever

    session = session_store.get(req.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="会话不存在，请先创建会话")

    logger.info("流式请求: session={}, message={}", req.session_id, req.message[:50])

    async def event_stream():
        user_msg = req.message

        # 如果有未评分的题目，注入评分指令
        is_new_question_request = bool(re.search(
            r'出题|来一道|下一题|换个话题|再来|统计|薄弱|情况|怎么样|表现|成绩|得分|看看|分析一下|总结',
            user_msg
        ))
        if session.current_question and not is_new_question_request:
            user_msg = (
                f"[用户对上一道题的回答] {user_msg}\n\n"
                f"[系统指令] 用户已回答完毕。请立即调用 search_knowledge_base 获取参考答案，"
                f"然后调用 grade_answer 对这个回答进行评分。不要跳过评分。"
            )

        session.messages.append({"role": "user", "content": user_msg})

        system_prompt = build_system_prompt(
            session_id=session.session_id,
            preferred_topic=session.preferred_topic,
            difficulty=session.difficulty,
            history_summary=session.get_history_summary(),
        )

        tool_call_records = []
        full_response = ""
        grading_report = None

        client = anthropic.AsyncAnthropic(
            api_key=settings.anthropic_api_key,
            base_url=settings.anthropic_base_url,
            timeout=httpx.Timeout(300.0, connect=10.0),
        )

        max_loops = 10
        for loop_idx in range(max_loops):
            try:
                collected_text = ""
                tool_use_blocks = []
                current_tool_input = ""
                current_tool_id = None
                current_tool_name = None

                async with client.messages.stream(
                    model=settings.claude_model,
                    max_tokens=4096,
                    system=system_prompt,
                    tools=TOOLS,
                    messages=session.messages,
                ) as stream:
                    async for event in stream:
                        if event.type == "content_block_start":
                            block = event.content_block
                            if block.type == "tool_use":
                                current_tool_id = block.id
                                current_tool_name = block.name
                                current_tool_input = ""
                                status = TOOL_STATUS_MAP.get(block.name, f"正在执行 {block.name}...")
                                yield f"data: {json.dumps({'type': 'tool_start', 'tool': block.name, 'status': status}, ensure_ascii=False)}\n\n"

                        elif event.type == "content_block_delta":
                            delta = event.delta
                            if delta.type == "text_delta":
                                collected_text += delta.text
                                yield f"data: {json.dumps({'type': 'token', 'content': delta.text}, ensure_ascii=False)}\n\n"
                            elif delta.type == "input_json_delta":
                                current_tool_input += delta.partial_json

                        elif event.type == "content_block_stop":
                            if current_tool_id:
                                try:
                                    parsed_input = json.loads(current_tool_input) if current_tool_input else {}
                                except json.JSONDecodeError:
                                    parsed_input = {}
                                tool_use_blocks.append({
                                    "id": current_tool_id,
                                    "name": current_tool_name,
                                    "input": parsed_input,
                                })
                                current_tool_id = None
                                current_tool_name = None
                                current_tool_input = ""

                    final_message = await stream.get_final_message()

                if final_message.stop_reason == "tool_use" and tool_use_blocks:
                    session.messages.append({
                        "role": "assistant",
                        "content": [block.model_dump() for block in final_message.content],
                    })

                    tool_results = []
                    for tool_block in tool_use_blocks:
                        result = execute_tool(
                            tool_name=tool_block["name"],
                            tool_input=tool_block["input"],
                            session=session,
                            retriever=retriever,
                        )
                        tool_results.append({
                            "type": "tool_result",
                            "tool_use_id": tool_block["id"],
                            "content": result,
                        })
                        tool_call_records.append({
                            "tool_name": tool_block["name"],
                            "tool_input": tool_block["input"],
                            "tool_result_preview": result[:200],
                        })
                        yield f"data: {json.dumps({'type': 'tool_end', 'tool': tool_block['name']}, ensure_ascii=False)}\n\n"

                    session.messages.append({"role": "user", "content": tool_results})
                    continue
                else:
                    full_response = collected_text
                    break

            except Exception as e:
                logger.error("流式输出错误 loop {}: {}", loop_idx, str(e))
                yield f"data: {json.dumps({'type': 'error', 'content': f'AI 响应出错: {str(e)}'}, ensure_ascii=False)}\n\n"
                break

        if full_response:
            session.messages.append({"role": "assistant", "content": full_response})

        has_grading = any(tc["tool_name"] == "grade_answer" for tc in tool_call_records)
        if has_grading:
            topic = "未知"
            for tc in tool_call_records:
                if tc["tool_name"] == "grade_answer":
                    topic = tc["tool_input"].get("topic", "未知")
                    break
            grading_report = session.parse_and_record_grading(full_response, topic)

        done_data = {"type": "done", "content": full_response}
        if grading_report:
            done_data["grading_report"] = grading_report.model_dump()
        yield f"data: {json.dumps(done_data, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
