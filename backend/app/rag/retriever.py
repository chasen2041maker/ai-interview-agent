"""RAG Retrieval：向量检索"""

import chromadb
from sentence_transformers import SentenceTransformer
from loguru import logger

from app.config import settings
from app.models.schemas import RetrievedChunk


class KnowledgeRetriever:
    """基于 ChromaDB 的知识库检索器。"""

    def __init__(
        self,
        chroma_client: chromadb.ClientAPI,
        embed_model: SentenceTransformer | None = None,
        collection_name: str = "nlp_knowledge",
    ):
        self.collection = chroma_client.get_collection(collection_name)
        self.embed_model = embed_model
        logger.info(
            "检索器初始化完成，collection: {}, 共 {} 条记录",
            collection_name,
            self.collection.count(),
        )

    def search(
        self,
        query: str,
        top_k: int = 5,
        topic_filter: str | None = None,
        min_relevance: float = 0.0,
    ) -> list[RetrievedChunk]:
        """向量检索，返回最相关的 top_k 个知识片段。"""
        where_filter = None
        if topic_filter:
            where_filter = {"topic": topic_filter}

        if self.embed_model:
            query_embeddings = self.embed_model.encode([query]).tolist()
            results = self.collection.query(
                query_embeddings=query_embeddings,
                n_results=top_k,
                where=where_filter,
                include=["documents", "metadatas", "distances"],
            )
        else:
            results = self.collection.query(
                query_texts=[query],
                n_results=top_k,
                where=where_filter,
                include=["documents", "metadatas", "distances"],
            )

        chunks = []
        if not results["documents"] or not results["documents"][0]:
            logger.warning("未检索到任何结果，query: {}", query)
            return chunks

        for doc, meta, dist in zip(
            results["documents"][0], results["metadatas"][0], results["distances"][0]
        ):
            relevance = 1.0 / (1.0 + dist)
            if relevance < min_relevance:
                continue

            chunks.append(
                RetrievedChunk(
                    content=doc,
                    metadata=meta,
                    relevance_score=round(relevance, 4),
                )
            )

        logger.info(
            "检索完成: query='{}', 返回 {} 个结果, top 相关度: {:.4f}",
            query[:30],
            len(chunks),
            chunks[0].relevance_score if chunks else 0,
        )
        return chunks

    def search_formatted(
        self,
        query: str,
        top_k: int = 5,
        topic_filter: str | None = None,
    ) -> str:
        """检索并格式化为可读字符串，供工具调用返回。"""
        chunks = self.search(query, top_k, topic_filter)

        if not chunks:
            return "未找到相关知识内容。"

        formatted_parts = []
        for i, chunk in enumerate(chunks, 1):
            source = chunk.metadata.get("source", "未知")
            section = chunk.metadata.get("section", "")
            formatted_parts.append(
                f"[知识片段 {i}] (来源: {source}, 章节: {section}, "
                f"相关度: {chunk.relevance_score:.2f})\n{chunk.content}"
            )

        return "\n\n---\n\n".join(formatted_parts)


def get_retriever() -> KnowledgeRetriever:
    """创建独立的检索器实例（用于测试脚本）。"""
    chroma_client = chromadb.PersistentClient(path=settings.chroma_db_path)
    embed_model = SentenceTransformer(settings.embedding_model)
    return KnowledgeRetriever(chroma_client, embed_model)


if __name__ == "__main__":
    retriever = get_retriever()

    test_queries = [
        "LoRA的数学原理是什么",
        "Self-Attention为什么除以根号dk",
        "知识蒸馏的loss怎么设计",
        "RAG的基本流程",
        "什么是DPO",
    ]

    for query in test_queries:
        print(f"\n{'='*60}")
        print(f"Query: {query}")
        print(f"{'='*60}")
        results = retriever.search(query, top_k=3)
        for i, chunk in enumerate(results, 1):
            print(f"\n[{i}] 相关度: {chunk.relevance_score:.4f}")
            print(f"    来源: {chunk.metadata.get('source', '?')}")
            print(f"    内容: {chunk.content[:200]}...")
