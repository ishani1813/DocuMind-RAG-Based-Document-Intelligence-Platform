"""Documents API — upload, list, status, delete."""

import asyncio
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.document import Document, DocumentStatus
from app.schemas.documents import DocumentResponse, DocumentStatusResponse
from app.services.pdf_service import pdf_service
from app.services.rag_service import rag_service
from app.services.s3_service import s3_service
from app.core.config import settings

router = APIRouter()


async def process_document_background(
    document_id: str,
    file_bytes: bytes,
    original_filename: str,
    owner_id: str,
    workspace_id: Optional[str],
    db_session_factory,
):
    """Background task: extract text, embed, store in ChromaDB, upload to S3."""
    async with db_session_factory() as db:
        try:
            # Update status to PROCESSING
            result = await db.execute(select(Document).where(Document.id == document_id))
            doc = result.scalar_one_or_none()
            if not doc:
                return
            doc.status = DocumentStatus.PROCESSING
            await db.commit()

            # Upload to S3
            s3_result = await s3_service.upload_pdf(file_bytes, original_filename, owner_id)
            if s3_result:
                doc.s3_key, doc.s3_url = s3_result

            # Extract text from PDF
            full_text, page_count, _ = await pdf_service.extract_text(file_bytes)
            page_map = pdf_service.build_chunk_page_map(full_text, settings.CHUNK_SIZE)

            doc.page_count = page_count

            # Embed and store in ChromaDB
            chunk_count = await rag_service.ingest_document(
                document_id=document_id,
                text_content=full_text,
                document_title=doc.title,
                owner_id=owner_id,
                workspace_id=workspace_id,
                page_map=page_map,
            )

            doc.chunk_count = chunk_count
            doc.status = DocumentStatus.READY
            await db.commit()

        except Exception as e:
            async with db_session_factory() as err_db:
                result = await err_db.execute(select(Document).where(Document.id == document_id))
                doc = result.scalar_one_or_none()
                if doc:
                    doc.status = DocumentStatus.FAILED
                    doc.error_message = str(e)[:500]
                    await err_db.commit()


@router.post("/upload", response_model=DocumentResponse, status_code=201)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    title: Optional[str] = Form(None),
    workspace_id: Optional[str] = Form(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Validate file type
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")

    # Read file bytes
    file_bytes = await file.read()
    file_size = len(file_bytes)

    # Check file size
    max_bytes = settings.MAX_FILE_SIZE_MB * 1024 * 1024
    if file_size > max_bytes:
        raise HTTPException(status_code=400, detail=f"File exceeds {settings.MAX_FILE_SIZE_MB}MB limit")

    # Create document record
    doc_title = title or file.filename.replace(".pdf", "").replace("_", " ").title()
    document = Document(
        title=doc_title,
        filename=file.filename,
        file_size=file_size,
        owner_id=current_user.id,
        workspace_id=workspace_id,
        status=DocumentStatus.PENDING,
    )
    db.add(document)
    await db.flush()

    # Queue background processing
    from app.core.database import AsyncSessionLocal
    background_tasks.add_task(
        process_document_background,
        document.id,
        file_bytes,
        file.filename,
        current_user.id,
        workspace_id,
        AsyncSessionLocal,
    )

    return document


@router.get("/", response_model=List[DocumentResponse])
async def list_documents(
    workspace_id: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Document).where(Document.owner_id == current_user.id)
    if workspace_id:
        query = query.where(Document.workspace_id == workspace_id)
    query = query.order_by(Document.created_at.desc())

    result = await db.execute(query)
    return result.scalars().all()


@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(
    document_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Document).where(Document.id == document_id, Document.owner_id == current_user.id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc


@router.get("/{document_id}/status", response_model=DocumentStatusResponse)
async def get_document_status(
    document_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Document).where(Document.id == document_id, Document.owner_id == current_user.id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc


@router.delete("/{document_id}", status_code=204)
async def delete_document(
    document_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Document).where(Document.id == document_id, Document.owner_id == current_user.id)
    )
    doc = result.scalar_one_or_none()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    # Delete from ChromaDB
    await rag_service.delete_document_vectors(document_id)

    # Delete from S3
    if doc.s3_key:
        await s3_service.delete_file(doc.s3_key)

    await db.delete(doc)
