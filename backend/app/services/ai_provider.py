import json
from abc import ABC, abstractmethod
from typing import Dict, Optional
from urllib import request

from fastapi import HTTPException, status

from app.core.config import settings
from app.schemas.ai_assistant import DISCLAIMER


class AIProvider(ABC):
    name: str
    model: str

    @abstractmethod
    def generate(self, prompt: str) -> str:
        raise NotImplementedError


class OpenAIProvider(AIProvider):
    name = "openai"

    def __init__(self, api_key: str, model: str) -> None:
        self.api_key = api_key
        self.model = model

    def generate(self, prompt: str) -> str:
        body = json.dumps(
            {
                "model": self.model,
                "messages": [
                    {
                        "role": "system",
                        "content": (
                            "You are Velora Health's AI health assistant. "
                            "Use plain language. Never diagnose diseases. "
                            "Never replace a doctor. Always include the safety disclaimer."
                        ),
                    },
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0.2,
            }
        ).encode("utf-8")
        response = self._post_json(
            "https://api.openai.com/v1/chat/completions",
            body,
            {
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json",
            },
        )
        return response["choices"][0]["message"]["content"]

    @staticmethod
    def _post_json(url: str, body: bytes, headers: Dict[str, str]) -> Dict:
        req = request.Request(url, data=body, headers=headers, method="POST")
        with request.urlopen(req, timeout=30) as res:
            return json.loads(res.read().decode("utf-8"))


class GeminiProvider(AIProvider):
    name = "gemini"

    def __init__(self, api_key: str, model: str) -> None:
        self.api_key = api_key
        self.model = model

    def generate(self, prompt: str) -> str:
        body = json.dumps(
            {
                "contents": [
                    {
                        "parts": [
                            {
                                "text": (
                                    "You are Velora Health's AI health assistant. "
                                    "Use plain language. Never diagnose diseases. "
                                    "Never replace a doctor. Always include the safety disclaimer.\n\n"
                                    f"{prompt}"
                                )
                            }
                        ]
                    }
                ],
                "generationConfig": {"temperature": 0.2},
            }
        ).encode("utf-8")
        url = (
            "https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.model}:generateContent?key={self.api_key}"
        )
        response = self._post_json(url, body, {"Content-Type": "application/json"})
        return response["candidates"][0]["content"]["parts"][0]["text"]

    @staticmethod
    def _post_json(url: str, body: bytes, headers: Dict[str, str]) -> Dict:
        req = request.Request(url, data=body, headers=headers, method="POST")
        with request.urlopen(req, timeout=30) as res:
            return json.loads(res.read().decode("utf-8"))


def get_ai_provider() -> AIProvider:
    provider = settings.ai_provider.lower()

    if provider == "openai":
        if settings.openai_api_key:
            return OpenAIProvider(settings.openai_api_key, settings.openai_model)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI provider not configured",
        )

    if provider == "gemini":
        if settings.gemini_api_key:
            return GeminiProvider(settings.gemini_api_key, settings.gemini_model)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI provider not configured",
        )

    if provider == "local":
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI provider not configured",
        )

    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail="Unsupported AI provider configured",
    )


def ensure_disclaimer(text: str) -> str:
    if "consult" in text.lower() and "healthcare professional" in text.lower():
        return text
    return f"{text}\n\n{DISCLAIMER}"
