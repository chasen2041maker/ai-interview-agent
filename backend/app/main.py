"""FastAPI 应用入口"""

from contextlib import asynccontextmanager
import chromadb
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sentence_transformers import SentenceTransformer
from loguru import logger
from app.config import settings
from app.api.routes import router as api_router
from app.agent.memory import SessionStore
from app.rag.retriever import KnowledgeRetriever
from app.rag.indexer import build_index


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup / Shutdown lifecycle."""
    logger.info("正在启动服务...")

    # 构建/加载向量索引
    logger.info("初始化向量库...")
    build_index(force_rebuild=False)

    # 初始化 ChromaDB 客户端 + Embedding 模型
    chroma_client = chromadb.PersistentClient(path=settings.chroma_db_path)
    logger.info("加载 Embedding 模型: {} ...", settings.embedding_model)
    embed_model = SentenceTransformer(settings.embedding_model)

    # 创建检索器和会话存储，挂载到 app.state
    app.state.retriever = KnowledgeRetriever(chroma_client, embed_model)
    app.state.session_store = SessionStore()

    logger.info("服务启动完成！")
    yield
    logger.info("服务已关闭")


app = FastAPI(
    title="NLP Quiz Agent",
    description="NLP/AI 面试出题 Agent",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:3001", "http://127.0.0.1:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api")


@app.get("/")
async def health_check():
    return {
        "status": "running",
        "service": "NLP Quiz Agent",
        "model": settings.claude_model,
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=True,
    )
