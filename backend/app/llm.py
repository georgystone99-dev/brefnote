import json
import os
import threading
from typing import Optional

from groq import Groq

ALLOWED_LANGUAGES = ("fr", "en")
DEFAULT_MODEL = "llama-3.3-70b-versatile"

_SYSTEM_PROMPTS = {
    "fr": (
        "Tu es l'assistant IA de Brefnote. Tu analyses des conversations orales "
        "et produis des comptes-rendus structurés. Le résumé doit être rédigé en français."
    ),
    "en": (
        "You are the AI assistant of Brefnote. You analyze oral conversations "
        "and produce structured meeting notes. The summary must be written in English."
    ),
}

_USER_PROMPT_SUFFIX = {
    "fr": (
        "Réponds UNIQUEMENT avec un JSON valide contenant les clés "
        "'summary', 'key_points', 'decisions' et 'action_items'.\n"
        'Exemple de structure :\n'
        '{{"summary": "...", "key_points": ["..."], "decisions": ["..."], '
        '"action_items": [{{"task": "...", "owner": "...", "deadline": "..."}}]}}'
    ),
    "en": (
        "Respond ONLY with a valid JSON object containing the keys "
        "'summary', 'key_points', 'decisions' and 'action_items'.\n"
        'Example structure:\n'
        '{{"summary": "...", "key_points": ["..."], "decisions": ["..."], '
        '"action_items": [{{"task": "...", "owner": "...", "deadline": "..."}}]}}'
    ),
}

_FRENCH_MARKERS = ("être", "décision", "réunion", "notre", "très", "nous", "déjà", "accord", "heure")
_ENGLISH_MARKERS = ("meeting", "decision", "action", "schedule", "report", "minutes", "the", "will", "please")


class LLMServiceError(RuntimeError):
    """Raised when the LLM service cannot generate a summary."""


class UnsupportedLanguageError(ValueError):
    """Raised when the requested language is not supported."""


class LLMService:
    def __init__(self) -> None:
        self._client: Optional[Groq] = None
        self._lock = threading.Lock()

    def _get_client(self) -> Groq:
        if self._client is None:
            api_key = os.environ.get("GROQ_API_KEY")
            if not api_key:
                raise LLMServiceError("GROQ_API_KEY is not configured.")
            with self._lock:
                if self._client is None:
                    self._client = Groq(api_key=api_key)
        return self._client

    @staticmethod
    def _resolve_language(transcript: str, language: Optional[str]) -> str:
        normalized = (language or "").strip().lower()
        if normalized:
            if normalized not in ALLOWED_LANGUAGES:
                raise UnsupportedLanguageError(normalized)
            return normalized
        sample = transcript.lower()
        if any(marker in sample for marker in _FRENCH_MARKERS):
            return "fr"
        if any(marker in sample for marker in _ENGLISH_MARKERS):
            return "en"
        return "en"

    def generate_summary(self, transcript: str, language: Optional[str] = None) -> dict:
        target_language = self._resolve_language(transcript, language)

        client = self._get_client()
        if target_language == "fr":
            user_content = (
                f"Transcript de la conversation (langue : {target_language}) :\n{transcript}\n\n"
                f"{_USER_PROMPT_SUFFIX[target_language]}"
            )
        else:
            user_content = (
                f"Transcript of the conversation (language: {target_language}) :\n{transcript}\n\n"
                f"{_USER_PROMPT_SUFFIX[target_language]}"
            )
        completion = client.chat.completions.create(
            model=DEFAULT_MODEL,
            messages=[
                {"role": "system", "content": _SYSTEM_PROMPTS[target_language]},
                {"role": "user", "content": user_content},
            ],
            response_format={"type": "json_object"},
        )

        content = completion.choices[0].message.content or "{}"
        data = json.loads(content)
        return {
            "language": target_language,
            "summary": data.get("summary") or "",
            "key_points": data.get("key_points") or [],
            "decisions": data.get("decisions") or [],
            "action_items": data.get("action_items") or [],
        }


llm_service = LLMService()
