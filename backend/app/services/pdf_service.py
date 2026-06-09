"""
PDF Processing Service

Extracts text from PDF files with page-level tracking,
then hands off to the RAG service for embedding.
"""

import io
import asyncio
from typing import Tuple, Dict
import structlog
import pypdf
import pdfplumber

logger = structlog.get_logger()


class PDFService:
    async def extract_text(self, file_bytes: bytes) -> Tuple[str, int, Dict[int, int]]:
        """
        Extract full text from PDF bytes.

        Returns:
            full_text: Complete document text
            page_count: Total pages
            chunk_page_map: Approximate mapping from chunk index to page number
                           (populated after chunking in rag_service)
        """
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self._extract_sync, file_bytes)

    def _extract_sync(self, file_bytes: bytes) -> Tuple[str, int, Dict]:
        """Synchronous PDF extraction — runs in thread pool."""
        pages_text = []

        try:
            # Try pdfplumber first (better table/layout handling)
            with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
                page_count = len(pdf.pages)
                for page_num, page in enumerate(pdf.pages, 1):
                    text = page.extract_text() or ""
                    pages_text.append((page_num, text.strip()))
        except Exception as e:
            logger.warning("pdfplumber failed, falling back to pypdf", error=str(e))
            reader = pypdf.PdfReader(io.BytesIO(file_bytes))
            page_count = len(reader.pages)
            for page_num, page in enumerate(reader.pages, 1):
                text = page.extract_text() or ""
                pages_text.append((page_num, text.strip()))

        # Build full text with page markers for chunk-to-page mapping
        full_text_parts = []
        for page_num, text in pages_text:
            if text:
                full_text_parts.append(f"[PAGE {page_num}]\n{text}")

        full_text = "\n\n".join(full_text_parts)

        logger.info("PDF extracted", pages=page_count, chars=len(full_text))
        return full_text, page_count, {}

    def build_chunk_page_map(self, full_text: str, chunk_size: int = 1000) -> Dict[int, int]:
        """
        Build approximate chunk-to-page mapping by scanning [PAGE N] markers.
        """
        page_map = {}
        lines = full_text.split("\n")
        current_page = 1
        char_count = 0
        chunk_index = 0

        for line in lines:
            if line.startswith("[PAGE "):
                try:
                    current_page = int(line.replace("[PAGE ", "").replace("]", ""))
                except ValueError:
                    pass
                continue

            char_count += len(line) + 1
            if char_count >= chunk_size:
                page_map[chunk_index] = current_page
                chunk_index += 1
                char_count = 0

        # Fill remaining chunks
        page_map[chunk_index] = current_page
        return page_map


pdf_service = PDFService()
