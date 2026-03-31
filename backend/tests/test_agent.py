"""
Agent 端到端测试脚本

用法:
    cd backend
    python -m app.rag.indexer        # 先构建向量库
    python -m tests.test_agent       # 完整测试（需要 Claude API）
    python -m tests.test_agent rag   # 只测 RAG（不需要 API）
"""

import asyncio
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


async def test_full_interview():
    """测试完整的面试流程：出题 → 回答 → 判分 → 查看统计。"""
    from app.rag.retriever import get_retriever
    from app.agent.memory import SessionMemory
    from app.agent.orchestrator import run_agent

    print("=" * 60)
    print("初始化...")
    print("=" * 60)

    retriever = get_retriever()
    session = SessionMemory("test-session-001")

    # 测试 1: 出题
    print("\n" + "=" * 60)
    print("测试 1: 请求出题")
    print("=" * 60)

    r1 = await run_agent(
        "请给我出一道关于Transformer的中等难度面试题",
        session,
        retriever,
    )
    print(f"\nAgent 回复:\n{r1['response'][:500]}")
    print(f"\n工具调用: {[tc['tool_name'] for tc in r1['tool_calls']]}")

    # 测试 2: 回答问题
    print("\n" + "=" * 60)
    print("测试 2: 回答问题")
    print("=" * 60)

    answer = """
    Self-Attention通过Q、K、V三个矩阵计算注意力权重。
    公式是 Attention(Q,K,V) = softmax(QK^T / sqrt(dk)) * V。
    除以根号dk是为了防止点积值过大导致softmax梯度消失。
    Multi-Head Attention是把QKV分成多个头，各自计算后拼接，
    这样可以从不同子空间捕捉不同类型的依赖关系。
    """

    r2 = await run_agent(answer.strip(), session, retriever)
    print(f"\nAgent 回复:\n{r2['response'][:800]}")
    print(f"\n工具调用: {[tc['tool_name'] for tc in r2['tool_calls']]}")
    if r2["grading_report"]:
        print(f"\n评分报告: 总分 {r2['grading_report']['overall_score']}")

    # 测试 3: 查看统计
    print("\n" + "=" * 60)
    print("测试 3: 查看统计")
    print("=" * 60)

    stats = session.get_stats()
    print(f"总题数: {stats.total_questions}")
    print(f"平均分: {stats.average_score}")
    print(f"各话题: {[(ts.topic, ts.average_score) for ts in stats.topic_stats]}")
    print(f"薄弱点: {[(wa.topic, wa.average_score) for wa in stats.weak_areas]}")

    print("\n" + "=" * 60)
    print("测试完成！")
    print("=" * 60)


async def test_rag_only():
    """单独测试 RAG 检索，验证向量库是否正确构建。"""
    from app.rag.retriever import get_retriever

    retriever = get_retriever()

    queries = [
        "LoRA的数学原理",
        "知识蒸馏loss公式",
        "Self-Attention为什么除以根号dk",
        "RAG的基本流程",
        "DPO和RLHF的区别",
    ]

    for query in queries:
        print(f"\n{'='*50}")
        print(f"Query: {query}")
        results = retriever.search(query, top_k=2)
        for i, chunk in enumerate(results):
            print(f"  [{i+1}] 相关度={chunk.relevance_score:.3f} | {chunk.metadata.get('section', '')}")
            print(f"      {chunk.content[:100]}...")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "rag":
        asyncio.run(test_rag_only())
    else:
        asyncio.run(test_full_interview())
