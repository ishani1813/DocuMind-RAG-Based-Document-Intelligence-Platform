"""
RAG Service — the heart of DocuMind.

Responsibilities:
  1. Ingest PDF → split into chunks → embed → store in ChromaDB
  2. Retrieve relevant chunks for a query
  3. Run LangChain RAG chain to produce cited answers
"""

import uuid
from typing import List, Optional
import structlog

from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_openai import ChatOpenAI, OpenAIEmbeddings
from langchain.chains import ConversationalRetrievalChain
from langchain.prompts import ChatPromptTemplate, SystemMessagePromptTemplate, HumanMessagePromptTemplate
from langchain.schema import HumanMessage, AIMessage
from langchain_community.vectorstores import Chroma
import chromadb

from app.core.config import settings
from app.core.vector_store import get_chroma_client

logger = structlog.get_logger()

# ── RAG Prompt Template ───────────────────────────────────────

SYSTEM_PROMPT = """You are DocuMind, an intelligent document assistant. You answer questions based strictly on the provided document context.

Rules:
1. Answer ONLY from the provided context. Do not use outside knowledge.
2. If the context does not contain the answer, say: "I couldn't find that information in the uploaded documents."
3. Always be precise and cite sources by referencing the document name and page number.
4. Format your answer clearly, using bullet points or numbered lists when appropriate.
5. If multiple documents are relevant, synthesize information across them.

Context from documents:
{context}

Conversation history is provided to maintain coherent multi-turn dialogue.
"""


class RAGService:
    def __init__(self):
        self.embeddings = OpenAIEmbeddings(
            model=settings.OPENAI_EMBEDDING_MODEL,
            openai_api_key=settings.OPENAI_API_KEY,
        )
        self.llm = ChatOpenAI(
            model=settings.OPENAI_MODEL,
            openai_api_key=settings.OPENAI_API_KEY,
            temperature=0.1,
            max_tokens=2000,
        )
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=settings.CHUNK_SIZE,
            chunk_overlap=settings.CHUNK_OVERLAP,
            separators=["\n\n", "\n", ". ", "! ", "? ", " ", ""],
        )

    def _get_vectorstore(self, collection_name: str = None) -> Chroma:
        """Get a LangChain Chroma wrapper around the HTTP client."""
        client = get_chroma_client()
        return Chroma(
            client=client,
            collection_name=collection_name or settings.CHROMA_COLLECTION_NAME,
            embedding_function=self.embeddings,
        )

    # ── Ingestion ─────────────────────────────────────────────

    async def ingest_document(
        self,
        document_id: str,
        text_content: str,
        document_title: str,
        owner_id: str,
        workspace_id: Optional[str] = None,
        page_map: Optional[dict] = None,  # {chunk_index: page_number}
    ) -> int:
        """
        Split document text into chunks, embed, and store in ChromaDB.
        Returns the number of chunks stored.
        """
        logger.info("Ingesting document", document_id=document_id, title=document_title)

        # Split into chunks
        chunks = self.text_splitter.split_text(text_content)
        logger.info("Split document", chunks=len(chunks), document_id=document_id)

        # Build metadata for each chunk
        metadatas = []
        ids = []
        for i, chunk in enumerate(chunks):
            page_num = (page_map or {}).get(i, 1)
            metadatas.append({
                "document_id": document_id,
                "document_title": document_title,
                "owner_id": owner_id,
                "workspace_id": workspace_id or "",
                "page_number": page_num,
                "chunk_index": i,
            })
            ids.append(f"{document_id}_{i}")

        # Store in ChromaDB
        vectorstore = self._get_vectorstore()
        vectorstore.add_texts(texts=chunks, metadatas=metadatas, ids=ids)

        logger.info("Document ingested", document_id=document_id, chunks=len(chunks))
        return len(chunks)

    async def delete_document_vectors(self, document_id: str):
        """Remove all vectors for a document from ChromaDB."""
        client = get_chroma_client()
        collection = client.get_collection(settings.CHROMA_COLLECTION_NAME)
        collection.delete(where={"document_id": document_id})
        logger.info("Deleted vectors", document_id=document_id)

    # ── Retrieval ─────────────────────────────────────────────

    async def semantic_search(
        self,
        query: str,
        owner_id: str,
        document_ids: Optional[List[str]] = None,
        workspace_id: Optional[str] = None,
        top_k: int = 5,
    ) -> List[dict]:
        """
        Perform semantic similarity search.
        Returns list of {chunk_text, document_id, document_title, page_number, score}.
        """
        vectorstore = self._get_vectorstore()

        # Build ChromaDB filter
        where_filter = {"owner_id": owner_id}
        if document_ids:
            where_filter = {"$and": [{"owner_id": owner_id}, {"document_id": {"$in": document_ids}}]}
        elif workspace_id:
            where_filter = {"$and": [{"owner_id": owner_id}, {"workspace_id": workspace_id}]}

        try:
            results = vectorstore.similarity_search_with_score(
                query=query,
                k=top_k,
                filter=where_filter,
            )
        except Exception as e:
            logger.warning("Search filter failed, falling back to unfiltered", error=str(e))
            results = vectorstore.similarity_search_with_score(query=query, k=top_k)

        output = []
        for doc, score in results:
            output.append({
                "chunk_text": doc.page_content,
                "document_id": doc.metadata.get("document_id", ""),
                "document_title": doc.metadata.get("document_title", "Unknown"),
                "page_number": doc.metadata.get("page_number", 1),
                "relevance_score": round(1 - float(score), 4),  # cosine → similarity
            })

        return output

    # ── RAG Chain ─────────────────────────────────────────────

    async def chat_with_documents(
        self,
        query: str,
        owner_id: str,
        conversation_history: List[dict],
        document_ids: Optional[List[str]] = None,
        workspace_id: Optional[str] = None,
    ) -> dict:
        """
        Run a full RAG chain:
          1. Retrieve relevant chunks
          2. Build context
          3. Call GPT-4 with system prompt + history + context
          4. Return answer + source citations
        """
        # Step 1: Retrieve relevant context
        retrieved = await self.semantic_search(
            query=query,
            owner_id=owner_id,
            document_ids=document_ids,
            workspace_id=workspace_id,
            top_k=settings.TOP_K_RESULTS,
        )

        if not retrieved:
            return {
                "answer": "I couldn't find any relevant information in the uploaded documents. Please upload documents first or try a different question.",
                "sources": [],
            }

        # Step 2: Format context with citations
        context_parts = []
        for i, chunk in enumerate(retrieved):
            context_parts.append(
                f"[Source {i+1}: {chunk['document_title']}, Page {chunk['page_number']}]\n{chunk['chunk_text']}"
            )
        context = "\n\n---\n\n".join(context_parts)

        # Step 3: Build message history
        messages = [{"role": "system", "content": SYSTEM_PROMPT.format(context=context)}]
        for msg in conversation_history[-10:]:  # Last 10 turns for context window
            messages.append({"role": msg["role"], "content": msg["content"]})
        messages.append({"role": "user", "content": query})

        # Step 4: Call LLM
        from openai import AsyncOpenAI
        client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        response = await client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=messages,
            temperature=0.1,
            max_tokens=2000,
        )

        answer = response.choices[0].message.content

        # Step 5: Build source citations
        sources = [
            {
                "document_id": chunk["document_id"],
                "document_title": chunk["document_title"],
                "page_number": chunk["page_number"],
                "chunk_text": chunk["chunk_text"][:300] + "..." if len(chunk["chunk_text"]) > 300 else chunk["chunk_text"],
                "relevance_score": chunk["relevance_score"],
            }
            for chunk in retrieved
        ]

        return {"answer": answer, "sources": sources}


# Singleton instance
rag_service = RAGService()
