"""ABDM Service configuration helper."""
from typing import Optional
from app.core.config import settings


class ABDMConfig:
    @classmethod
    def is_enabled(cls) -> bool:
        return bool(settings.abdm_enabled)

    @classmethod
    def get_mode(cls) -> str:
        return settings.abdm_mode.lower()

    @classmethod
    def is_sandbox(cls) -> bool:
        return cls.get_mode() == "sandbox"

    @classmethod
    def is_configured(cls) -> bool:
        return bool(
            settings.abdm_enabled
            and settings.abdm_client_id
            and settings.abdm_client_secret
        )

    @classmethod
    def get_gateway_url(cls, path: str = "") -> str:
        base = settings.abdm_base_url.rstrip("/")
        if path:
            return f"{base}/{path.lstrip('/')}"
        return base

    @classmethod
    def get_cm_id(cls) -> str:
        return settings.abdm_cm_id

    @classmethod
    def get_client_id(cls) -> Optional[str]:
        return settings.abdm_client_id

    @classmethod
    def get_client_secret(cls) -> Optional[str]:
        return settings.abdm_client_secret

    @classmethod
    def get_hfr_base_url(cls) -> str:
        return settings.abdm_hfr_base_url.rstrip("/")

    @classmethod
    def get_hpr_base_url(cls) -> str:
        return settings.abdm_hpr_base_url.rstrip("/")

    @classmethod
    def get_uhi_base_url(cls) -> str:
        return settings.abdm_uhi_base_url.rstrip("/")
