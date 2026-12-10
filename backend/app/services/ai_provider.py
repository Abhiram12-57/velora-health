import json
import logging
from abc import ABC, abstractmethod
from typing import Dict, List, Optional
from urllib import error, request

from app.core.config import settings
from app.schemas.ai_assistant import SAFETY_NOTICE, DISCLAIMER

logger = logging.getLogger(__name__)


class AIProviderError(RuntimeError):
    """Safe, sanitized AI provider exception that never leaks credentials."""

    def __init__(self, message: str, provider: str = "unknown", status_code: int = 500) -> None:
        super().__init__(message)
        self.message = message
        self.provider = provider
        self.status_code = status_code


def _is_valid_api_key(key: Optional[str]) -> bool:
    if not key or not isinstance(key, str):
        return False
    k = key.strip()
    normalized = k.lower()
    if len(k) < 20:
        return False
    if any(marker in normalized for marker in ("...", "your_", "your-", "placeholder", "replace-me", "<your")):
        return False
    return True


HOSPITAL_CONTEXT_GUIDELINES = (
    "Do not invent or assert a hospital, clinician, accreditation, specialty, rating, or availability. "
    "Only discuss specific providers when the user asks and a configured, current directory supplies the details; "
    "otherwise suggest asking their care team or using the provider directory."
)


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
                            "You are Velora Health's intelligent AI medical assistant. "
                            "Use plain, compassionate, and precise language. Never diagnose diseases with absolute certainty. "
                            "Explain possible common causes, highlight emergency warning signs requiring immediate attention, "
                            "and suggest appropriate specialist evaluations.\n\n"
                            f"{HOSPITAL_CONTEXT_GUIDELINES}"
                        ),
                    },
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0.2,
                "max_tokens": 700,
            }
        ).encode("utf-8")

        try:
            response = self._post_json(
                "https://api.openai.com/v1/chat/completions",
                body,
                {
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json",
                },
            )
            content = response.get("choices", [{}])[0].get("message", {}).get("content")
            if not isinstance(content, str) or not content.strip():
                raise AIProviderError(
                    "The AI provider returned an empty response. Please try again.",
                    provider="openai",
                    status_code=502,
                )
            return content.strip()
        except AIProviderError:
            raise
        except error.HTTPError as e:
            if e.code in (401, 403):
                logger.warning("OpenAI authentication failed with status %s", e.code)
                raise AIProviderError("OpenAI authentication failed: Invalid or expired API credentials.", provider="openai", status_code=e.code) from e
            if e.code == 429:
                logger.warning("OpenAI rate limit / quota exceeded: %s", e.code)
                raise AIProviderError("OpenAI rate limit or quota exceeded.", provider="openai", status_code=429) from e
            logger.warning("OpenAI API HTTPError %s", e.code)
            raise AIProviderError(f"OpenAI service returned error code {e.code}.", provider="openai", status_code=e.code) from e
        except Exception as e:
            logger.warning("OpenAI request failed (%s)", type(e).__name__)
            raise AIProviderError("OpenAI service connection failed.", provider="openai", status_code=503) from e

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
                                    "You are Velora Health's intelligent AI medical assistant. "
                                    "Use plain, empathetic, and clinical language. Never diagnose with certainty. "
                                    "Explain possible common causes, mention emergency warning signs, "
                                    "suggest supportive steps, and recommend top accredited hospitals and specialists when relevant.\n\n"
                                    f"{HOSPITAL_CONTEXT_GUIDELINES}\n\n"
                                    f"User Request / Question:\n{prompt}"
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
        try:
            response = self._post_json(url, body, {"Content-Type": "application/json"})
            content = response.get("candidates", [{}])[0].get("content", {}).get("parts", [{}])[0].get("text")
            if not isinstance(content, str) or not content.strip():
                raise AIProviderError(
                    "The AI provider returned an empty response. Please try again.",
                    provider="gemini",
                    status_code=502,
                )
            return content.strip()
        except AIProviderError:
            raise
        except error.HTTPError as e:
            if e.code in (400, 401, 403):
                logger.warning("Gemini authentication failed with status %s", e.code)
                raise AIProviderError("Gemini authentication failed: Invalid or expired API credentials.", provider="gemini", status_code=e.code) from e
            if e.code == 429:
                logger.warning("Gemini rate limit exceeded: %s", e.code)
                raise AIProviderError("Gemini rate limit exceeded.", provider="gemini", status_code=429) from e
            logger.warning("Gemini API HTTPError %s", e.code)
            raise AIProviderError(f"Gemini service returned error code {e.code}.", provider="gemini", status_code=e.code) from e
        except Exception as e:
            # Gemini's API key is part of the request URL; never log exception text.
            logger.warning("Gemini request failed (%s)", type(e).__name__)
            raise AIProviderError("Gemini service connection failed.", provider="gemini", status_code=503) from e

    @staticmethod
    def _post_json(url: str, body: bytes, headers: Dict[str, str]) -> Dict:
        req = request.Request(url, data=body, headers=headers, method="POST")
        with request.urlopen(req, timeout=30) as res:
            return json.loads(res.read().decode("utf-8"))


class CloudflareWorkersAIProvider(AIProvider):
    """Use Cloudflare's Workers AI free allocation through its HTTPS API."""

    name = "cloudflare"

    def __init__(self, account_id: str, api_token: str, model: str) -> None:
        self.account_id = account_id
        self.api_token = api_token
        self.model = model

    def generate(self, prompt: str) -> str:
        # Keep prompts bounded so one unusually large record cannot consume the
        # free daily inference allowance in a single request.
        prompt = prompt[:24000]
        body = json.dumps(
            {
                "messages": [
                    {
                        "role": "system",
                        "content": (
                            "You are Velora Health's educational wellness assistant. "
                            "Use clear, compassionate language. Do not diagnose, prescribe, "
                            "or claim certainty. Encourage a qualified clinician for decisions; "
                            "identify urgent warning signs and emergency care when appropriate. "
                            "Do not invent hospitals, clinicians, ratings, or availability."
                        ),
                    },
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0.2,
                "max_tokens": 256,
            }
        ).encode("utf-8")
        url = (
            "https://api.cloudflare.com/client/v4/accounts/"
            f"{self.account_id}/ai/run/{self.model}"
        )
        req = request.Request(
            url,
            data=body,
            headers={
                "Authorization": f"Bearer {self.api_token}",
                "Content-Type": "application/json",
            },
            method="POST",
        )
        try:
            with request.urlopen(req, timeout=45) as response:
                payload = json.loads(response.read().decode("utf-8"))
            content = payload.get("result", {}).get("response")
            if payload.get("success") is False or not isinstance(content, str) or not content.strip():
                raise AIProviderError(
                    "Cloudflare AI returned an empty response. Please try again.",
                    provider="cloudflare",
                    status_code=502,
                )
            return content.strip()
        except AIProviderError:
            raise
        except error.HTTPError as exc:
            if exc.code == 429:
                raise AIProviderError(
                    "The free AI usage limit was reached. Please try again tomorrow.",
                    provider="cloudflare",
                    status_code=429,
                ) from exc
            if exc.code in (401, 403):
                raise AIProviderError(
                    "Cloudflare AI is not authorized. Check its account ID and API token.",
                    provider="cloudflare",
                    status_code=exc.code,
                ) from exc
            logger.warning("Cloudflare AI returned HTTP status %s", exc.code)
            raise AIProviderError(
                "Cloudflare AI is temporarily unavailable.",
                provider="cloudflare",
                status_code=503,
            ) from exc
        except Exception as exc:
            logger.warning("Cloudflare AI request failed (%s)", type(exc).__name__)
            raise AIProviderError(
                "Cloudflare AI is temporarily unavailable.",
                provider="cloudflare",
                status_code=503,
            ) from exc


def get_ai_provider() -> AIProvider:
    provider = (settings.ai_provider or "auto").lower()

    if provider == "gemini":
        if _is_valid_api_key(settings.gemini_api_key):
            return GeminiProvider(settings.gemini_api_key.strip(), settings.gemini_model)
        raise AIProviderError("Gemini is selected, but GEMINI_API_KEY is missing or invalid.", provider="none", status_code=503)

    if provider == "openai":
        if _is_valid_api_key(settings.openai_api_key):
            return OpenAIProvider(settings.openai_api_key.strip(), settings.openai_model)
        raise AIProviderError("OpenAI is selected, but OPENAI_API_KEY is missing or invalid. Set it in backend/.env and restart the API.", provider="none", status_code=503)

    if provider == "cloudflare":
        if settings.cloudflare_account_id and settings.cloudflare_api_token:
            return CloudflareWorkersAIProvider(
                settings.cloudflare_account_id.strip(),
                settings.cloudflare_api_token.strip(),
                settings.cloudflare_ai_model.strip(),
            )
        raise AIProviderError(
            "Cloudflare Workers AI is selected, but its account ID or API token is missing.",
            provider="none",
            status_code=503,
        )

    # Auto mode: Prefer OpenAI, then Gemini.
    if _is_valid_api_key(settings.openai_api_key):
        return OpenAIProvider(settings.openai_api_key.strip(), settings.openai_model)
    if _is_valid_api_key(settings.gemini_api_key):
        return GeminiProvider(settings.gemini_api_key.strip(), settings.gemini_model)

    raise AIProviderError("No valid external AI API key is configured. Add OPENAI_API_KEY to backend/.env and restart the API.", provider="none", status_code=503)


def ensure_disclaimer(text: str) -> str:
    if "consult" in text.lower() and "healthcare professional" in text.lower():
        return text
    return f"{text}\n\n{SAFETY_NOTICE}"
