from pathlib import Path

from app import llm
from app.llm import LLMServiceError, llm_service
from app.main import app  # noqa: F401
from app.report import ReportService

FAKE_AUDIO_PATH = Path("/tmp/test.mp3")


def _install_fake_llm(monkeypatch, exc=None):
    def fake_generate_summary(transcript, language=None):
        if exc is not None:
            raise exc
        return {
            "language": language,
            "summary": f"Résumé généré ({language}).",
            "key_points": ["Un point clé."],
            "decisions": ["Une décision."],
            "action_items": [
                {"task": "Rédiger le compte-rendu", "owner": "Alice", "deadline": "2026-12-12"}
            ],
        }

    monkeypatch.setattr(llm_service, "generate_summary", fake_generate_summary)


def _touch_fake_audio():
    FAKE_AUDIO_PATH.parent.mkdir(parents=True, exist_ok=True)
    FAKE_AUDIO_PATH.write_bytes(b"fake-audio-content")


def _cleanup_fake_audio():
    FAKE_AUDIO_PATH.unlink(missing_ok=True)


def test_generate_report_pdf_returns_pdf_bytes():
    pdf_bytes = ReportService().generate_report_pdf(
        title="Comité de direction",
        date=None,
        transcript="Bonjour à tous.",
        french_summary=None,
        english_summary=None,
    )
    assert isinstance(pdf_bytes, bytes)
    assert pdf_bytes.startswith(b"%PDF")


def test_generate_report_pdf_formats_date():
    assert ReportService._format_date(None) == ""
    from datetime import datetime

    assert ReportService._format_date(datetime(2026, 12, 5, 18, 30)) == "5 décembre 2026"


def test_export_pdf_returns_pdf_for_existing_audio(client, audio_id, monkeypatch):
    _touch_fake_audio()
    try:
        _install_fake_llm(monkeypatch)
        response = client.post(
            f"/audio/{audio_id}/export-pdf",
            json={"transcript": "Bonjour tout le monde.", "language": "fr"},
        )
    finally:
        _cleanup_fake_audio()

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("application/pdf")
    assert response.content.startswith(b"%PDF")
    assert "attachment" in response.headers["content-disposition"]


def test_export_pdf_audio_not_found(client):
    response = client.post("/audio/9999/export-pdf", json={"transcript": "Bonjour."})
    assert response.status_code == 404
    assert response.json()["detail"] == "Fichier audio introuvable."


def test_export_pdf_service_unavailable(client, audio_id, monkeypatch):
    _touch_fake_audio()
    try:
        _install_fake_llm(monkeypatch, exc=LLMServiceError("GROQ_API_KEY is not configured."))
        response = client.post(
            f"/audio/{audio_id}/export-pdf",
            json={"transcript": "Bonjour."},
        )
    finally:
        _cleanup_fake_audio()

    assert response.status_code == 503
    assert response.json()["detail"] == "Service de résumé LLM indisponible."


def test_export_pdf_requires_transcript(client, audio_id):
    response = client.post(f"/audio/{audio_id}/export-pdf", json={"transcript": ""})
    assert response.status_code == 422
