"""Vector store initialization — supports ChromaDB (default) or Pinecone."""

import structlog
import chromadb
from chromadb.config import Settings as ChromaSettings

from app.core.config import settings

logger = structlog.get_logger()

_chroma_client = None
_collection = None


async def init_vector_store():
    global _chroma_client, _collection
    if settings.USE_PINECONE:
        logger.info("Using Pinecone as vector store")
        # Pinecone is initialized lazily in services/rag_service.py
        return

    logger.info("Connecting to ChromaDB", host=settings.CHROMA_HOST, port=settings.CHROMA_PORT)
    _chroma_client = chromadb.HttpClient(
        host=settings.CHROMA_HOST,
        port=settings.CHROMA_PORT,
        settings=ChromaSettings(anonymized_telemetry=False),
    )
    _collection = _chroma_client.get_or_create_collection(
        name=settings.CHROMA_COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"},
    )
    logger.info("ChromaDB collection ready", collection=settings.CHROMA_COLLECTION_NAME)


def get_chroma_client() -> chromadb.HttpClient:
    if _chroma_client is None:
        raise RuntimeError("ChromaDB not initialized. Call init_vector_store() first.")
    return _chroma_client


def get_chroma_collection():
    if _collection is None:
        raise RuntimeError("ChromaDB collection not initialized.")
    return _collection
