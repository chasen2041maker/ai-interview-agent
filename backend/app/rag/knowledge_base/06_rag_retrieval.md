# RAG 检索增强生成

## 核心概念

RAG（Retrieval-Augmented Generation）通过从外部知识库检索相关信息，增强大模型的回答准确性。解决三个核心问题：LLM 知识有截止日期、LLM 会幻觉（hallucination）、企业私有知识无法通过预训练获取。

## 关键流程

### RAG 三阶段 Pipeline

```
1. 索引阶段（离线）: 文档 → 分块(chunking) → Embedding → 存入向量数据库
2. 检索阶段（在线）: Query → Embedding → 向量相似度搜索 → Top-K 文档
3. 生成阶段（在线）: Query + 检索文档 → 拼接为 Prompt → LLM 生成答案
```

## 面试高频问题与标准答案

### Q1: RAG 的基本流程？

**标准答案**: 分三个阶段。索引阶段：将文档分块，用 Embedding 模型转为向量，存入向量数据库（如 FAISS、Milvus、ChromaDB）。检索阶段：将用户 Query 同样 Embedding 后，在向量库中做相似度搜索，返回 Top-K 相关文档。生成阶段：将 Query 和检索到的文档拼接为 Prompt，送入 LLM 生成最终答案。

**关键点**:
- 三阶段：索引、检索、生成
- Embedding 是连接文档和查询的桥梁
- 向量相似度搜索（余弦相似度或 L2 距离）

**评分要点**: 能说出三阶段得 60 分，能说清每个阶段的具体操作得 85 分。

### Q2: RAG 的关键挑战有哪些？

**标准答案**:
1. **分块策略**: 块太大→噪声多，包含不相关内容；块太小→信息不完整，丢失上下文
2. **检索质量**: Query 和 document 的语义 gap，可能检索到表面相似但语义不相关的内容
3. **Lost in the middle**: LLM 对长 context 中间位置的信息关注度低
4. 解决方案：Reranker 重排序、HyDE（假设性文档嵌入）、Query 改写

**关键点**:
- 分块粒度权衡
- 语义 gap 问题
- Lost in the middle 现象
- Reranker、HyDE 等解决方案

### Q3: 幻觉（Hallucination）怎么缓解？

**标准答案**: RAG 提供事实依据（最直接）、CoT 让模型展示推理过程（可验证）、RLHF 对齐（训练模型说"不知道"）、置信度校准（输出不确定性估计）。RAG 是目前最实用的方案，因为它不需要重新训练模型。

**关键点**:
- RAG 提供外部事实
- CoT 可验证推理
- RLHF 训练诚实性
- 无需重新训练模型

### Q4: 向量数据库有哪些选择？

**标准答案**:
- **FAISS**（Meta）: 高性能，但需要手动管理持久化，适合大规模检索
- **Milvus**: 分布式向量数据库，支持混合检索，适合生产环境
- **ChromaDB**: 轻量级，pip install 即用，适合原型开发
- **Weaviate**: 支持多模态，GraphQL 接口

**关键点**:
- 不同场景选择不同数据库
- 考虑因素：规模、部署复杂度、功能需求

## 常见误区

1. 误以为 RAG 可以完全消除幻觉（只能减少，检索到的内容本身也可能有错）
2. 忽略 Embedding 模型的选择对检索质量的重要影响
3. 分块时不考虑语义完整性（在句子中间切断）

## 与其他话题的关联

- Agent/Function Calling（RAG 是 Agent 的一个工具）
- Transformer/Attention（LLM 和 Embedding 模型的基础）
- 训练优化（Embedding 模型的微调）
