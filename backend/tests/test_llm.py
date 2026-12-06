import json
from types import SimpleNamespace

import pytest

from app import llm
from app.llm import LLMService, LLMServiceError, UnsupportedLanguageError, llm_service


DEFAULT_PAYLOAD = {
    "summary": "Les points clés de la réunion.",
    "key_points": ["Décision 1"],
    "decisions": ["Décision 2"],
    "action_items": [
        {"task": "Rédiger le compte-rendu", "owner": "Alice", "deadline": "2026-12-12"}
    ],
}


class FakeCompletions:
    def __init__(self, payload):
        self.payload = payload
        self.calls = []

    def create(self, **kwargs):
        self.calls.append(kwargs)
        return SimpleNamespace(
            choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps(self.payload)))]
        )


class FakeGroq:
    def __init__(self, payload=None):
        self.chat = SimpleNamespace(completions=FakeCompletions(payload or DEFAULT_PAYLOAD))


def make_llm_service(monkeypatch, payload=None):
    fake = FakeGroq(payload)
    monkeypatch.setattr(llm_service, "_get_client", lambda: fake)
    return fake


def test_generate_summary_returns_structured_fields(monkeypatch):
    fake = make_llm_service(monkeypatch)
    result = llm_service.generate_summary(
        transcript="Nous avons discuté de la réunion.",
        language="fr",
    )
    assert result["language"] == "fr"
    assert result["summary"] == DEFAULT_PAYLOAD["summary"]
    assert result["key_points"] == DEFAULT_PAYLOAD["key_points"]
    assert result["decisions"] == DEFAULT_PAYLOAD["decisions"]
    assert result["action_items"] == DEFAULT_PAYLOAD["action_items"]
    assert len(fake.chat.completions.calls) == 1


def test_generate_summary_uses_french_when_language_is_fr(monkeypatch):
    fake = make_llm_service(monkeypatch)
    llm_service.generate_summary(transcript="Nous avons décidé de réunion.", language="fr")
    call = fake.chat.completions.calls[0]
    system_content = call["messages"][0]["content"]
    user_content = call["messages"][1]["content"]
    assert "français" in system_content
    assert "(langue : fr)" in user_content
    assert call["model"] == "llama-3.3-70b-versatile"


def test_generate_summary_uses_english_when_language_is_en(monkeypatch):
    fake = make_llm_service(monkeypatch)
    llm_service.generate_summary(transcript="We decided to review the action items.", language="en")
    call = fake.chat.completions.calls[0]
    system_content = call["messages"][0]["content"]
    user_content = call["messages"][1]["content"]
    assert "English" in system_content
    assert "(language: en)" in user_content
    assert call["model"] == "llama-3.3-70b-versatile"


def test_generate_summary_infers_french_from_transcript(monkeypatch):
    fake = make_llm_service(monkeypatch)
    result = llm_service.generate_summary(transcript="Nous avons décidé de la réunion.")
    assert result["language"] == "fr"


def test_generate_summary_infers_english_from_transcript(monkeypatch):
    fake = make_llm_service(monkeypatch)
    result = llm_service.generate_summary(
        transcript="We decided to review the action items tomorrow.",
        language=None,
    )
    assert result["language"] == "en"


def test_generate_summary_infers_french_from_unaccented_transcript(monkeypatch):
    fake = make_llm_service(monkeypatch)
    result = llm_service.generate_summary(
        transcript="Nous avons decide de la reunion.",
        language=None,
    )
    assert result["language"] == "fr"


def test_generate_summary_rejects_unsupported_language():
    with pytest.raises(UnsupportedLanguageError):
        llm_service.generate_summary(transcript="Hello.", language="de")


def test_generate_summary_requires_api_key(monkeypatch):
    monkeypatch.setattr(llm_service, "_client", None)
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    with pytest.raises(LLMServiceError):
        llm_service.generate_summary(transcript="Hello.", language="en")


def test_summary_audio_not_found(client):
    response = client.post("/audio/9999/summary", json={"transcript": "Hello.", "language": "en"})
    assert response.status_code == 404
    assert response.json()["detail"] == "Fichier audio introuvable."


def test_summary_returns_structured_result(client, audio_id, monkeypatch):
    fake = make_llm_service(monkeypatch)
    response = client.post(
        f"/audio/{audio_id}/summary",
        json={"transcript": "Nous avons décidé de réunion.", "language": "fr"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == audio_id
    assert data["language"] == "fr"
    assert data["summary"] == DEFAULT_PAYLOAD["summary"]
    assert data["key_points"] == DEFAULT_PAYLOAD["key_points"]
    assert data["decisions"] == DEFAULT_PAYLOAD["decisions"]
    assert data["action_items"] == DEFAULT_PAYLOAD["action_items"]
    assert len(fake.chat.completions.calls) == 1


def test_summary_rejects_unsupported_language(client, audio_id):
    response = client.post(
        f"/audio/{audio_id}/summary",
        json={"transcript": "Hello.", "language": "de"},
    )
    assert response.status_code == 400
    assert response.json()["detail"] == "Langue non supportée. Seules le français (fr) et l'anglais (en) sont acceptées."


def test_summary_service_unavailable_without_api_key(client, audio_id, monkeypatch):
    monkeypatch.setattr(llm_service, "_client", None)
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    response = client.post(
        f"/audio/{audio_id}/summary",
        json={"transcript": "Hello.", "language": "en"},
    )
    assert response.status_code == 503
    assert response.json()["detail"] == "Service de résumé LLM indisponible."
