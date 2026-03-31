"""
Agent 编排器（Orchestrator）—— Agent 主循环

核心流程：
  用户消息 → 构建 system prompt（含动态上下文）→ 调用 Claude API（带 tools）
  → stop_reason="tool_use" → 执行工具 → 结果追加到 messages → 再次调 Claude（循环）
  → stop_reason="end_turn" → 提取文本 → 尝试解析评分 → 返回
"""

import anthropic
import httpx
from loguru import logger

from app.config import settings
from app.agent.tools import TOOLS, execute_tool
from app.agent.memory import SessionMemory
from app.agent.prompts import build_system_prompt
from app.rag.retriever import KnowledgeRetriever


# Anthropic 客户端单例（懒加载，复用连接池）
_client: anthropic.Anthropic | None = None


def get_client() -> anthropic.Anthropic:
    """获取 Anthropic 客户端单例。"""
    global _client
    if _client is None:
        _client = anthropic.Anthropic(
            api_key=settings.anthropic_api_key,
            base_url=settings.anthropic_base_url,
            timeout=httpx.Timeout(300.0, connect=10.0),
        )
        logger.info(
            "Anthropic 客户端初始化完成, base_url={}", settings.anthropic_base_url
        )
    return _client


# ==================== Agent 主循环 ====================


async def run_agent(
    user_message: str,
    session: SessionMemory,
    retriever: KnowledgeRetriever,
    max_tool_rounds: int = 10,
) -> dict:
    """
    Agent 主循环。

    流程：
    1. 将用户消息加入对话历史
    2. 构建系统提示词（注入动态上下文）
    3. 调用 Claude API（带 tools 定义）
    4. 根据 stop_reason 决定：执行工具并继续循环 / 提取文本并返回
    5. 尝试从响应中解析结构化评分报告

    Args:
        user_message: 用户的输入文本
        session: 会话记忆
        retriever: RAG 知识库检索器
        max_tool_rounds: 最大工具调用轮数（防止死循环）

    Returns:
        dict: {response, tool_calls, grading_report}
    """
    client = get_client()

    # 如果有未评分题目且不是出题/统计指令，注入评分指令
    import re
    is_command = bool(re.search(
        r'出题|来一道|下一题|换个话题|再来|统计|薄弱|情况|怎么样|表现|成绩|得分|看看|分析一下|总结',
        user_message
    ))
    if session.current_question and not is_command:
        user_message = (
            f"[用户对上一道题的回答] {user_message}\n\n"
            f"[系统指令] 用户已回答完毕。请立即调用 search_knowledge_base 获取参考答案，"
            f"然后调用 grade_answer 对这个回答进行评分。不要跳过评分。"
        )

    # Step 1: 将用户消息加入对话历史
    session.messages.append({"role": "user", "content": user_message})

    # Step 2: 构建系统提示词（注入动态上下文：已答几题、薄弱领域、用户偏好）
    system_prompt = build_system_prompt(
        session_id=session.session_id,
        preferred_topic=session.preferred_topic,
        difficulty=session.difficulty,
        history_summary=session.get_history_summary(),
    )

    tool_call_records = []

    # Step 3-5: Agent 循环
    for round_num in range(max_tool_rounds):
        logger.info(
            "Agent 循环 round {}, messages 数量: {}",
            round_num + 1,
            len(session.messages),
        )

        try:
            response = client.messages.create(
                model=settings.claude_model,
                max_tokens=4096,
                system=system_prompt,
                tools=TOOLS,
                messages=session.messages,
            )
        except anthropic.APIError as e:
            logger.error("Claude API 调用失败: {}", str(e))
            error_msg = f"抱歉，AI 服务暂时不可用，请稍后重试。({str(e)[:100]})"
            session.messages.append({"role": "assistant", "content": error_msg})
            return {
                "response": error_msg,
                "tool_calls": tool_call_records,
                "grading_report": None,
            }

        if response.stop_reason == "tool_use":
            # 将 assistant 的完整响应（含 text + tool_use blocks）加入历史
            session.messages.append(
                {
                    "role": "assistant",
                    "content": [block.model_dump() for block in response.content],
                }
            )

            # 遍历所有 tool_use block，逐个执行
            tool_results = []
            for block in response.content:
                if block.type == "tool_use":
                    logger.info("调用工具: {} (id: {})", block.name, block.id)

                    result = execute_tool(
                        tool_name=block.name,
                        tool_input=block.input,
                        session=session,
                        retriever=retriever,
                    )

                    tool_results.append(
                        {
                            "type": "tool_result",
                            "tool_use_id": block.id,
                            "content": result,
                        }
                    )

                    tool_call_records.append(
                        {
                            "tool_name": block.name,
                            "tool_input": block.input,
                            "tool_result_preview": result[:200],
                        }
                    )

            # tool_result 以 role="user" 追加（Anthropic API 要求）
            session.messages.append({"role": "user", "content": tool_results})
            continue

        # stop_reason="end_turn"：提取最终文本
        text_parts = []
        for block in response.content:
            if hasattr(block, "text"):
                text_parts.append(block.text)

        final_text = "\n".join(text_parts)
        session.messages.append({"role": "assistant", "content": final_text})

        # 尝试解析评分报告
        grading_report = None
        if any(tc["tool_name"] == "grade_answer" for tc in tool_call_records):
            topic = "未知"
            for tc in tool_call_records:
                if tc["tool_name"] == "grade_answer":
                    topic = tc["tool_input"].get("topic", "未知")
                    break
            grading_report = session.parse_and_record_grading(final_text, topic)

        logger.info(
            "Agent 循环完成: {} 轮, {} 次工具调用, 响应长度: {} 字",
            round_num + 1,
            len(tool_call_records),
            len(final_text),
        )

        return {
            "response": final_text,
            "tool_calls": tool_call_records,
            "grading_report": grading_report.model_dump() if grading_report else None,
        }

    # 超过最大轮数的兜底
    logger.warning("Agent 循环超过最大轮数 {}", max_tool_rounds)
    fallback = "抱歉，处理过程较复杂，请重新提问。"
    session.messages.append({"role": "assistant", "content": fallback})
    return {
        "response": fallback,
        "tool_calls": tool_call_records,
        "grading_report": None,
    }


async def run_agent_sync_wrapper(
    user_message: str,
    session: SessionMemory,
    retriever: KnowledgeRetriever,
) -> dict:
    """包装器，方便测试脚本通过 asyncio.run() 调用。"""
    return await run_agent(user_message, session, retriever)
