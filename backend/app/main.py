from contextlib import asynccontextmanager
from pathlib import Path
from typing import Optional
from uuid import uuid4

from fastapi import Depends, FastAPI, File, HTTPException, Query, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from . import db, llm
from .db import Audio, get_db
from .llm import LLMService, LLMServiceError, llm_service
from .report import report_service
from .stt import STTService, UnsupportedLanguageError, stt_service


UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads"

ALLOWED_EXTENSIONS = {".mp3", ".wav", ".mp4", ".m4a", ".mov", ".ogg", ".webm", ".flac"}


@asynccontextmanager
async def lifespan(app: FastAPI):
    db.init_db()
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    yield


app = FastAPI(
    title="Brefnote",
    version="0.1.0",
    lifespan=lifespan,
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/audio/upload")
async def upload_audio(
    file: UploadFile = File(...),
    session: Session = Depends(get_db),
):
    extension = Path(file.filename or "").suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Format audio non supporté.")

    content = await file.read()
    filename = f"{uuid4().hex}{extension}"
    destination = UPLOAD_DIR / filename
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(content)

    audio = Audio(
        filename=filename,
        original_name=file.filename,
        content_type=file.content_type or "audio/mpeg",
        size=len(content),
        storage_path=str(destination),
    )
    session.add(audio)
    session.commit()
    session.refresh(audio)

    return {
        "id": audio.id,
        "filename": audio.filename,
        "original_name": audio.original_name,
        "content_type": audio.content_type,
        "size": audio.size,
        "created_at": audio.created_at,
    }


@app.get("/audios")
def list_audios(session: Session = Depends(get_db)):
    audios = session.query(Audio).order_by(Audio.created_at.desc(), Audio.id.desc()).all()
    return [
        {
            "id": a.id,
            "filename": a.filename,
            "original_name": a.original_name,
            "content_type": a.content_type,
            "size": a.size,
            "language": a.language,
            "created_at": a.created_at,
        }
        for a in audios
    ]


@app.post("/audio/{audio_id}/transcribe")
def transcribe_audio(
    audio_id: int,
    language: Optional[str] = Query(
        None,
        description="Langue forcée. 'fr' ou 'en'. Si omis, détection automatique.",
    ),
    session: Session = Depends(get_db),
):
    audio = session.get(Audio, audio_id)
    if not audio:
        raise HTTPException(status_code=404, detail="Fichier audio introuvable.")

    audio_path = Path(audio.storage_path)
    if not audio_path.exists():
        raise HTTPException(status_code=404, detail="Fichier audio introuvable.")

    try:
        result = stt_service.transcribe(audio_path, language=language)
    except UnsupportedLanguageError:
        raise HTTPException(
            status_code=400,
            detail="Langue non supportée. Seules le français (fr) et l'anglais (en) sont acceptées.",
        )

    audio.language = result["language"]
    session.commit()

    return {
        "id": audio.id,
        "filename": audio.filename,
        "language": result["language"],
        "language_probability": result["language_probability"],
        "duration": result["duration"],
        "transcript": result["transcript"],
        "segments": result["segments"],
    }


class SummaryRequest(BaseModel):
    transcript: str = Field(..., min_length=1)
    language: Optional[str] = Field(
        None,
        description="Langue de la transcription. 'fr' ou 'en'. Si omis, détection automatique.",
    )


class ExportReportRequest(BaseModel):
    transcript: str = Field(..., min_length=1)
    language: Optional[str] = Field(
        None,
        description="Langue de la transcription. 'fr' ou 'en'. Si omis, détection automatique.",
    )


@app.post("/audio/{audio_id}/export-pdf")
def export_report(
    audio_id: int,
    export_report_request: ExportReportRequest,
    session: Session = Depends(get_db),
) -> Response:
    audio = session.get(Audio, audio_id)
    if not audio:
        raise HTTPException(status_code=404, detail="Fichier audio introuvable.")

    audio_path = Path(audio.storage_path)
    if not audio_path.exists():
        raise HTTPException(status_code=404, detail="Fichier audio introuvable.")

    try:
        french_summary = llm_service.generate_summary(
            transcript=export_report_request.transcript,
            language="fr",
        )
        english_summary = llm_service.generate_summary(
            transcript=export_report_request.transcript,
            language="en",
        )
    except LLMServiceError:
        raise HTTPException(status_code=503, detail="Service de résumé LLM indisponible.")

    pdf_bytes = report_service.generate_report_pdf(
        title=audio.original_name,
        date=audio.created_at,
        transcript=export_report_request.transcript,
        french_summary=french_summary,
        english_summary=english_summary,
    )

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="compte_rendu_{audio_id}.pdf"'},
    )


@app.post("/audio/{audio_id}/summary")
def generate_summary(
    audio_id: int,
    summary_request: SummaryRequest,
    session: Session = Depends(get_db),
):
    audio = session.get(Audio, audio_id)
    if not audio:
        raise HTTPException(status_code=404, detail="Fichier audio introuvable.")

    try:
        result = llm_service.generate_summary(
            transcript=summary_request.transcript,
            language=summary_request.language,
        )
    except llm.UnsupportedLanguageError:
        raise HTTPException(
            status_code=400,
            detail="Langue non supportée. Seules le français (fr) et l'anglais (en) sont acceptées.",
        )
    except LLMServiceError:
        raise HTTPException(status_code=503, detail="Service de résumé LLM indisponible.")

    return {
        "id": audio.id,
        "audio_id": audio.id,
        "filename": audio.filename,
        "language": result["language"],
        "summary": result["summary"],
        "key_points": result["key_points"],
        "decisions": result["decisions"],
        "action_items": result["action_items"],
    }
