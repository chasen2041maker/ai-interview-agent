# Agent 与 Function Calling

## 核心概念

**LLM Agent** = LLM + 记忆 + 工具 + 规划。LLM 作为"大脑"，通过调用外部工具完成单靠语言模型无法完成的任务。Agent 的四个核心组件：规划（将任务分解为子步骤）、记忆（短期对话上下文 + 长期向量库）、工具使用（调用 API、搜索、代码执行）、反思（检查结果，自我纠错）。

**Function Calling**: LLM 不是真的"调用函数"，而是输出结构化的 JSON 描述想要调用什么工具，由外部系统执行。

## 关键流程

### ReAct 框架

```
循环:
  1. Thought: 分析当前状态，思考下一步
  2. Action: 调用一个工具
  3. Observation: 获取工具返回结果
  4. 重复直到得到最终答案
```

### Function Calling 工作流

```
1. 系统给 LLM 一个工具列表（名称、参数 schema、描述）
2. LLM 根据用户问题判断是否需要调用工具
3. 如需要，LLM 输出: {"function": "search", "arguments": {"query": "xxx"}}
4. 外部系统解析 JSON，执行函数，把结果返回给 LLM
5. LLM 根据结果生成最终回答
```

## 面试高频问题与标准答案

### Q1: 什么是 LLM Agent？

**标准答案**: Agent = LLM + 记忆 + 工具 + 规划。LLM 作为"大脑"，通过调用外部工具来完成单靠语言模型无法完成的任务。四个核心组件：规划（Planning，将复杂任务分解为子步骤）、记忆（Memory，短期对话上下文 + 长期向量数据库检索）、工具使用（Tool Use，调用 API、搜索、代码执行等）、反思（Reflection，检查结果，自我纠错）。

**关键点**:
- 四个核心组件
- LLM 是"大脑"
- 工具扩展 LLM 能力边界

**评分要点**: 能说出四个组件得 70 分，能举具体例子说明每个组件得 90 分。

### Q2: ReAct 框架是什么？

**标准答案**: ReAct = Reasoning + Acting。核心是交替进行"思考"和"行动"。示例：用户问"2024 年诺贝尔物理学奖得主是谁？"→ Thought: 需要搜索最新信息 → Action: search("2024 Nobel Physics Prize") → Observation: 得到结果 → Answer: 回答。优势：思考过程可解释，能处理需要多步推理+信息检索的复杂任务。

**关键点**:
- Reasoning + Acting 交替
- Thought → Action → Observation 循环
- 可解释性强

### Q3: Function Calling 怎么实现的？

**标准答案**: LLM 不是真的调用函数，而是输出结构化 JSON 描述想调用什么工具。流程：系统给 LLM 工具列表（名称、参数 schema、描述）→ LLM 判断是否需要调用 → 输出 JSON → 外部系统执行 → 结果返回 LLM → LLM 生成最终回答。训练方式：在 SFT 阶段加入大量 tool-calling 样本。

**关键点**:
- LLM 输出 JSON 描述，不直接调用
- 外部系统执行
- SFT 训练 tool-calling 能力

### Q4: 多 Agent 协作有哪些方案？

**标准答案**:
1. **串行流水线**: Agent A 输出 → Agent B 输入（如检索→总结→校验）
2. **并行分工**: 多个 Agent 同时处理不同子任务，最后汇总
3. **辩论/讨论**: 多个 Agent 各自给答案，互相评判，达成共识
4. **层级结构**: "管理者" Agent 分配任务给"工人" Agent

代表框架：AutoGen（微软）、CrewAI、LangGraph

**关键点**:
- 四种协作模式
- 适用不同场景
- 代表框架

## 常见误区

1. 误以为 LLM 可以直接执行函数（LLM 只负责决策和生成调用参数）
2. 混淆 Agent 和 Chain（Chain 是固定流程，Agent 是动态决策）
3. 忽略 Agent 的记忆管理（长对话需要压缩历史或使用摘要）

## 与其他话题的关联

- RAG（Agent 常用的工具之一）
- LLM 基础（Agent 的核心组件）
- SFT/RLHF（训练 Function Calling 能力）
