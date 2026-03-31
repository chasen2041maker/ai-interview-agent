# NLP Quiz Agent

> 智能面试出题 → 语音/文字回答 → 多维度 AI 评分 → 自适应复习

一个**手写 Agent Loop**（无 LangChain/CrewAI）的 AI 面试 Agent，集成 RAG 知识检索、Tool Use、多轮记忆与自适应出题。

## 核心功能

- **智能出题** — 基于 RAG 检索 NLP/AI 知识库，生成覆盖 12 大专题的面试题
- **语音输入** — Web Speech API 实现中文语音转文字，模拟真实面试场景
- **6 维评分** — 核心概念理解 / 技术细节准确性 / 逻辑表达 / 深度拓展 / 实际应用 / 面试技巧
- **自适应复习** — 追踪薄弱领域，每 3-5 题自动针对性出题
- **实时反馈** — 雷达图 + 进度条可视化评分报告
- **流式输出** — SSE 逐 token 推送，减少等待感

## 技术架构

```
┌──────────────────────────────────────────┐
│            Next.js Frontend               │
│   Chat UI  │  Voice (Web Speech)  │ 报告  │
└──────────────┬───────────────────────────┘
               │  HTTP / SSE
┌──────────────▼───────────────────────────┐
│            FastAPI Backend                │
│                                           │
│   ┌───────────────────────────────────┐  │
│   │       Agent Orchestrator           │  │
│   │    Claude API + Tool Use Loop      │  │
│   │                                    │  │
│   │  Memory        5 Tools:            │  │
│   │  - 对话历史     search_kb          │  │
│   │  - 薄弱点       generate_question  │  │
│   │  - 统计         grade_answer       │  │
│   │                  get_stats          │  │
│   │                  get_weak_areas     │  │
│   └────────────────┬──────────────────┘  │
│                    │                      │
│   ┌────────────────▼──────────────────┐  │
│   │          RAG Layer                 │  │
│   │  ChromaDB + sentence-transformers  │  │
│   │  12 个 NLP/AI 知识文档 → 向量库   │  │
│   └────────────────────────────────────┘  │
└───────────────────────────────────────────┘
```

## 技术选型

| 组件 | 技术 | 说明 |
|------|------|------|
| LLM | Claude API (Anthropic SDK) | 直接调用，不封装 |
| Agent | 手写 agent loop（无框架） | 完全掌控工具调用循环 |
| 向量库 | ChromaDB | 轻量嵌入式，本地持久化 |
| Embedding | paraphrase-multilingual-MiniLM-L12-v2 | 中文支持好，CPU 可跑 |
| 后端 | FastAPI + Uvicorn | async 原生 |
| 前端 | Next.js + TailwindCSS + Recharts | |
| 语音 | Web Speech API | 浏览器原生，零后端成本 |

## 项目结构

```
nlp-quiz-agent/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI 入口 + lifespan
│   │   ├── config.py            # Pydantic Settings 配置
│   │   ├── api/
│   │   │   ├── routes.py        # REST + SSE 流式端点
│   │   │   └── websocket.py     # WebSocket（预留）
│   │   ├── agent/
│   │   │   ├── orchestrator.py  # Agent 主循环（核心）
│   │   │   ├── tools.py         # 5 个 Tool 定义 + 执行
│   │   │   ├── memory.py        # 会话记忆 + 统计分析
│   │   │   └── prompts.py       # 系统提示词模板
│   │   ├── rag/
│   │   │   ├── indexer.py       # 文档 → 分块 → 向量化 → ChromaDB
│   │   │   ├── retriever.py     # 向量检索
│   │   │   └── knowledge_base/  # 12 个 NLP/AI 知识文档
│   │   └── models/
│   │       └── schemas.py       # Pydantic 数据模型
│   ├── tests/
│   │   └── test_agent.py        # 端到端测试
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── app/                     # Next.js App Router
│   ├── components/              # Chat / Report / Sidebar 组件
│   ├── hooks/                   # use-chat / use-voice / use-session
│   └── lib/                     # API 封装 + 类型定义
├── .gitignore
└── README.md
```

## 快速开始

### 后端

```bash
cd backend

# 安装依赖
pip install -r requirements.txt

# 配置环境变量
cp .env.example .env
# 编辑 .env，填入 ANTHROPIC_API_KEY

# 构建知识库向量索引
python -m app.rag.indexer

# 启动服务
uvicorn app.main:app --reload --port 8000
```

### 前端

```bash
cd frontend

npm install
npm run dev
# 访问 http://localhost:3000
```

### 测试

```bash
cd backend

# 测试 RAG 检索（不需要 API Key）
python -m tests.test_agent rag

# 测试完整 Agent 流程（需要 API Key）
python -m tests.test_agent

# API 测试
curl -X POST http://localhost:8000/api/session/new
curl -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"session_id":"<your-session-id>", "message":"出一道关于Transformer的面试题"}'
```

## Agent 设计

### Tool Use 循环

```
用户消息 → Claude API (带 5 个 tools)
                    │
            ┌───────┴────────┐
       stop=tool_use     stop=end_turn
            │                │
     执行 tool           返回文本给用户
     结果追加到 messages
     → 再次调用 Claude
     （循环直到 end_turn）
```

LLM 不直接执行函数，而是输出结构化 JSON 描述想调用什么工具，由外部系统执行后将结果返回。

### 6 维评分体系

| 维度 | 权重 | 评估内容 |
|------|------|---------|
| 核心概念理解 | 30% | 基本概念是否正确 |
| 技术细节准确性 | 25% | 公式、数值是否准确 |
| 逻辑表达清晰度 | 15% | 回答结构是否清晰 |
| 深度与拓展 | 15% | 是否深入分析 |
| 实际应用联系 | 10% | 是否联系项目经验 |
| 面试表达技巧 | 5% | 答案组织是否适合面试 |

### 知识库覆盖

12 个专题文档覆盖 NLP/AI 面试核心知识：

1. Transformer 与 Attention 机制
2. BERT 预训练与微调
3. GPT 与 Decoder-only 架构
4. LoRA 与参数高效微调
5. 知识蒸馏与模型量化
6. RAG 检索增强生成
7. Agent 与 Function Calling
8. 训练优化技术
9. SFT、RLHF 与 DPO 对齐
10. 传统机器学习算法
11. NLP 核心任务
12. 数学基础

## API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/session/new` | 创建新面试会话 |
| POST | `/api/chat` | 发送消息（同步） |
| POST | `/api/chat/stream` | 发送消息（SSE 流式） |
| GET | `/api/session/{id}/report` | 获取评分报告 |
| GET | `/api/session/{id}/stats` | 获取会话统计 |
| GET | `/api/topics` | 获取可用话题列表 |
| POST | `/api/session/{id}/settings` | 更新会话设置 |

## License

MIT
