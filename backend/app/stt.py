import threading
from pathlib import Path
from typing import Optional

import av
from faster_whisper import WhisperModel

ALLOWED_LANGUAGES = ("fr", "en")
DEFAULT_MODEL_SIZE = "small"

_default_av_open = av.open


def _av_open(file, *args, **kwargs):
    kwargs.pop("metadata_errors", None)
    return _default_av_open(file, *args, **kwargs)


av.open = _av_open


class UnsupportedLanguageError(ValueError):
    """Raised when the requested language is not supported."""


class STTService:
    def __init__(self) -> None:
        self._model: Optional[WhisperModel] = None
        self._lock = threading.Lock()

    def _get_model(self) -> WhisperModel:
        if self._model is None:
            with self._lock:
                if self._model is None:
                    self._model = WhisperModel(
                        DEFAULT_MODEL_SIZE,
                        device="cpu",
                        compute_type="int8",
                    )
        return self._model

    def transcribe(self, audio_path: Path, language: Optional[str] = None) -> dict:
        model = self._get_model()

        transcribe_options = {"task": "transcribe"}
        if language is not None:
            normalized_language = language.strip().lower()
            if normalized_language not in ALLOWED_LANGUAGES:
                raise UnsupportedLanguageError(normalized_language)
            transcribe_options["language"] = normalized_language

        segments, info = model.transcribe(str(audio_path), **transcribe_options)

        segment_list = list(segments)
        transcript = " ".join(
            segment.text.strip()
            for segment in segment_list
            if segment.text and segment.text.strip()
        )

        return {
            "language": info.language,
            "language_probability": info.language_probability,
            "duration": info.duration,
            "transcript": transcript,
            "segments": [
                {
                    "start": segment.start,
                    "end": segment.end,
                    "text": segment.text.strip(),
                }
                for segment in segment_list
            ],
        }


stt_service = STTService()
