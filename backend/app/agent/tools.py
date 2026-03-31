"""5 个工具的定义和执行"""

import json
import uuid
from datetime import datetime
from loguru import logger
from app.models.schemas import QuestionData, GradingReport, DimensionScore


# ==================== Tool Schema 定义 ====================

TOOLS = [
    {
        "name": "search_knowledge_base",
        "description": "从NLP/AI知识库中检索相关知识片段。出题前用于获取准确知识点，评分前用于获取标准答案。每次出题或评分前都应该先调用此工具。",
        "input_schema": {
            "type": "object",
            "properties": {
                "query": {
                    "type": "string",
                    "description": "检索查询，如'LoRA低秩分解原理'或'attention计算复杂度'",
                },
                "top_k": {
                    "type": "integer",
                    "description": "返回的文档片段数量，默认5",
                    "default": 5,
                },
            },
            "required": ["query"],
        },
    },
    {
        "name": "generate_question",
        "description": "基于知识库内容生成一道面试题。必须先调用search_knowledge_base获取知识后再调用此工具。",
        "input_schema": {
            "type": "object",
            "properties": {
                "topic": {
                    "type": "string",
                    "description": "题目主题，如'Transformer'、'LoRA'、'知识蒸馏'",
                },
                "difficulty": {
                    "type": "string",
                    "enum": ["easy", "medium", "hard"],
                    "description": "难度等级",
                },
                "knowledge_context": {
                    "type": "string",
                    "description": "从search_knowledge_base获取的相关知识内容",
                },
                "avoid_topics": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "已经出过的子话题，避免重复",
                },
            },
            "required": ["topic", "difficulty", "knowledge_context"],
        },
    },
    {
        "name": "grade_answer",
        "description": "对用户的面试回答进行多维度评分，生成结构化评分报告。必须先调用search_knowledge_base获取参考知识。",
        "input_schema": {
            "type": "object",
            "properties": {
                "question": {"type": "string", "description": "原始问题"},
                "user_answer": {"type": "string", "description": "用户的回答"},
                "reference_knowledge": {
                    "type": "string",
                    "description": "从知识库检索的参考知识",
                },
                "topic": {"type": "string", "description": "题目所属主题"},
                "difficulty": {
                    "type": "string",
                    "description": "题目难度",
                    "default": "medium",
                },
            },
            "required": ["question", "user_answer", "reference_knowledge", "topic"],
        },
    },
    {
        "name": "get_session_stats",
        "description": "获取当前会话的答题统计数据，包括各主题得分和答题数量。用户询问学习情况时调用。",
        "input_schema": {
            "type": "object",
            "properties": {"session_id": {"type": "string", "description": "会话ID"}},
            "required": ["session_id"],
        },
    },
    {
        "name": "get_weak_areas",
        "description": "分析用户的薄弱领域，返回得分最低的话题列表。用于自适应出题，优先从薄弱领域出题。",
        "input_schema": {
            "type": "object",
            "properties": {
                "session_id": {"type": "string", "description": "会话ID"},
                "top_n": {
                    "type": "integer",
                    "description": "返回前N个薄弱领域，默认3",
                    "default": 3,
                },
            },
            "required": ["session_id"],
        },
    },
]

TOOL_DEFINITIONS = TOOLS


# ==================== Tool 执行路由 ====================


def execute_tool(
    tool_name: str,
    tool_input: dict,
    session,
    retriever,
) -> str:
    """根据 tool_name 路由到对应的处理函数，返回 JSON 字符串。"""
    logger.info(
        "执行工具: {} | 参数: {}",
        tool_name,
        json.dumps(tool_input, ensure_ascii=False)[:200],
    )
    try:
        if tool_name == "search_knowledge_base":
            return _tool_search_kb(tool_input, retriever)
        elif tool_name == "generate_question":
            return _tool_generate_question(tool_input, session)
        elif tool_name == "grade_answer":
            return _tool_grade_answer(tool_input, session)
        elif tool_name == "get_session_stats":
            return _tool_get_stats(session)
        elif tool_name == "get_weak_areas":
            return _tool_get_weak_areas(tool_input, session)
        else:
            return json.dumps({"error": f"未知工具: {tool_name}"}, ensure_ascii=False)

    except Exception as e:
        logger.error("工具执行失败: {} | 错误: {}", tool_name, str(e))
        return json.dumps({"error": str(e)}, ensure_ascii=False)


# ==================== 各工具的具体实现 ====================


def _tool_search_kb(tool_input: dict, retriever) -> str:
    query = tool_input["query"]
    top_k = tool_input.get("top_k", 5)
    return retriever.search_formatted(query, top_k=top_k)


def _tool_generate_question(tool_input: dict, session) -> str:
    topic = tool_input["topic"]
    difficulty = tool_input.get("difficulty", "medium")
    knowledge_context = tool_input.get("knowledge_context", "")
    avoid_topics = tool_input.get("avoid_topics", [])

    question_id = f"q_{uuid.uuid4().hex[:8]}"

    question = QuestionData(
        question_id=question_id,
        topic=topic,
        difficulty=difficulty,
        question_text="",  # 由 Claude 在响应中填充实际题目文本
        key_points=[],
        reference_answer=knowledge_context[:500],
    )

    session.current_question = question
    session.questions_asked.append(question_id)

    result = {
        "status": "ready",
        "question_id": question_id,
        "topic": topic,
        "difficulty": difficulty,
        "knowledge_context": knowledge_context,
        "already_asked": avoid_topics,
        "instruction": "请基于上述知识内容出一道面试题。要求：只问一个核心问题，不要拆分成多个子问题。题目简洁明了，一两句话即可。",
    }
    return json.dumps(result, ensure_ascii=False)


def _tool_grade_answer(tool_input: dict, session) -> str:
    question = tool_input["question"]
    user_answer = tool_input["user_answer"]
    reference_knowledge = tool_input["reference_knowledge"]
    topic = tool_input["topic"]
    difficulty = tool_input.get("difficulty", "medium")

    from app.agent.prompts import build_grading_prompt

    grading_prompt = build_grading_prompt(question, user_answer, reference_knowledge)

    session.current_question = None

    result = {
        "status": "grading_ready",
        "topic": topic,
        "difficulty": difficulty,
        "grading_instruction": grading_prompt,
    }
    return json.dumps(result, ensure_ascii=False)


def _tool_get_stats(session) -> str:
    stats = session.get_stats()
    return json.dumps(stats.model_dump(), ensure_ascii=False)


def _tool_get_weak_areas(tool_input: dict, session) -> str:
    top_n = tool_input.get("top_n", 3)
    weak_areas = session.get_weak_areas(top_n=top_n)

    if not weak_areas:
        return json.dumps(
            {"message": "还没有足够的答题数据来分析薄弱领域，请至少回答2-3道题。"},
            ensure_ascii=False,
        )

    return json.dumps(
        [wa.model_dump() for wa in weak_areas],
        ensure_ascii=False,
    )
