from contextlib import asynccontextmanager
from pathlib import Path
from uuid import uuid4

from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from sqlalchemy.orm import Session

from . import db
from .db import Audio, get_db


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
