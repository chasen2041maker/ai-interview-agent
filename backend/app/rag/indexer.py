"""RAG Indexing：文档加载 → 分块 → 向量化 → 存入 ChromaDB"""

import os
import re
from pathlib import Path

import chromadb
from sentence_transformers import SentenceTransformer
from loguru import logger

from app.config import settings


KNOWLEDGE_BASE_DIR = Path(__file__).parent / "knowledge_base"


def load_documents(kb_dir: Path) -> list[dict]:
    """加载知识库目录下所有 .md 文件。"""
    documents = []
    for md_file in sorted(kb_dir.glob("*.md")):
        with open(md_file, "r", encoding="utf-8") as f:
            content = f.read()
            documents.append({"filename": md_file.name, "content": content})
        logger.info("加载文件：{}", md_file.name)
    logger.info("共加载文档{}个", len(documents))
    return documents


def split_by_sections(content: str, filename: str) -> list[dict]:
    """按 ## 标题将文档分割为语义完整的 chunks。"""
    chunks = []
    lines = content.strip().split("\n")
    doc_title = lines[0].lstrip("# ").strip() if lines else filename
    topic = re.sub(r"^\d+_", "", filename.replace(".md", ""))
    sections = re.split(r"\n(?=## |### Q)", content)

    for section in sections:
        section = section.strip()
        if not section or len(section) < 50:
            continue

        first_line = section.split("\n")[0].strip()
        section_title = first_line.lstrip("#").strip()

        has_formula = "```" in section and any(
            sym in section for sym in ["=", "×", "Σ", "∂", "log", "softmax"]
        )

        chunks.append(
            {
                "content": section,
                "metadata": {
                    "source": filename,
                    "topic": topic,
                    "doc_title": doc_title,
                    "section": section_title,
                    "has_formula": has_formula,
                },
            }
        )
    return chunks


def build_index(force_rebuild: bool = False):
    """构建向量索引：加载文档 → 分块 → Embedding → 存入 ChromaDB。"""
    db_path = settings.chroma_db_path
    chroma_client = chromadb.PersistentClient(path=db_path)

    existing = [c.name for c in chroma_client.list_collections()]
    if "nlp_knowledge" in existing:
        if not force_rebuild:
            logger.info("向量库已存在于 {}，跳过构建（使用 --force 强制重建）", db_path)
            return chroma_client
        logger.warning("强制重建，删除已有 collection")
        chroma_client.delete_collection("nlp_knowledge")

    logger.info("加载 Embedding 模型: {} ...", settings.embedding_model)
    embed_model = SentenceTransformer(settings.embedding_model)
    logger.info("Embedding 模型加载完成")

    documents = load_documents(KNOWLEDGE_BASE_DIR)
    all_chunks = []
    for doc in documents:
        chunks = split_by_sections(doc["content"], doc["filename"])
        all_chunks.extend(chunks)
    logger.info("共分割为 {} 个 chunks", len(all_chunks))

    texts = [chunk["content"] for chunk in all_chunks]
    logger.info("正在生成向量（共 {} 个 chunks）...", len(texts))
    embeddings = embed_model.encode(texts, show_progress_bar=True, batch_size=32)
    logger.info("向量生成完成，维度: {}", embeddings.shape[1])

    collection = chroma_client.create_collection(
        name="nlp_knowledge", metadata={"description": "NLP/AI 面试知识库"}
    )

    ids = [f"chunk_{i:04d}" for i in range(len(all_chunks))]
    metadatas = [chunk["metadata"] for chunk in all_chunks]

    collection.add(
        ids=ids, documents=texts, embeddings=embeddings.tolist(), metadatas=metadatas
    )

    logger.info("向量库构建完成！共 {} 个 chunks，保存于 {}", len(all_chunks), db_path)
    return chroma_client


if __name__ == "__main__":
    import sys

    force = "--force" in sys.argv
    build_index(force_rebuild=force)
