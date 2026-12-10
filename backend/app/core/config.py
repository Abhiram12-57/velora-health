from functools import lru_cache
from typing import List, Optional

from dotenv import load_dotenv
import os


load_dotenv()


class Settings:
    app_name: str = "Velora Health API"
    app_version: str = "1.0.0"
    database_url: str
    secret_key: str
    algorithm: str
    access_token_expire_minutes: int
    refresh_token_expire_days: int
    jwt_refresh_secret: str
    jwt_refresh_algorithm: str
    cors_origins: List[str]
    ai_provider: str
    openai_api_key: Optional[str]
    openai_model: str
    gemini_api_key: Optional[str]
    gemini_model: str
    cloudflare_account_id: Optional[str]
    cloudflare_api_token: Optional[str]
    cloudflare_ai_model: str
    log_level: str
    rate_limit: str
    abdm_enabled: bool
    abdm_mode: str
    abdm_base_url: str
    abdm_client_id: Optional[str]
    abdm_client_secret: Optional[str]
    abdm_cm_id: str
    abdm_hfr_base_url: str
    abdm_hpr_base_url: str
    abdm_uhi_base_url: str
    smtp_host: Optional[str]
    smtp_port: int
    smtp_username: Optional[str]
    smtp_password: Optional[str]
    smtp_from_email: str
    smtp_from_name: str
    smtp_use_tls: bool
    mail_provider: str
    brevo_api_key: Optional[str]
    frontend_base_url: str
    password_reset_expiry_minutes: int

    def __init__(self) -> None:
        self.database_url = self._get_required("DATABASE_URL")
        self.secret_key = self._get_required("SECRET_KEY")
        self.algorithm = os.getenv("ALGORITHM", "HS256")
        self.access_token_expire_minutes = int(
            os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "15")
        )
        self.refresh_token_expire_days = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "14"))
        self.jwt_refresh_secret = os.getenv("JWT_REFRESH_SECRET", self.secret_key)
        self.jwt_refresh_algorithm = os.getenv("JWT_REFRESH_ALGORITHM", self.algorithm)
        self.cors_origins = self._get_list(
            "CORS_ORIGINS",
            [
                "http://localhost:3000",
                "http://127.0.0.1:3000",
                "http://localhost:3001",
                "http://127.0.0.1:3001",
            ],
        )
        self.ai_provider = os.getenv("AI_PROVIDER", "auto")
        self.openai_api_key = os.getenv("OPENAI_API_KEY")
        self.openai_model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
        self.gemini_api_key = os.getenv("GEMINI_API_KEY")
        self.gemini_model = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")
        self.cloudflare_account_id = os.getenv("CLOUDFLARE_ACCOUNT_ID")
        self.cloudflare_api_token = os.getenv("CLOUDFLARE_API_TOKEN")
        self.cloudflare_ai_model = os.getenv(
            "CLOUDFLARE_AI_MODEL", "@cf/google/gemma-4-26b-a4b-it"
        )
        self.log_level = os.getenv("LOG_LEVEL", "INFO")
        self.rate_limit = os.getenv("RATE_LIMIT", "120/minute")
        self.abdm_enabled = os.getenv("ABDM_ENABLED", "false").lower() in ("true", "1", "yes")
        self.abdm_mode = os.getenv("ABDM_MODE", "sandbox").lower()
        self.abdm_base_url = os.getenv("ABDM_BASE_URL", "https://dev.abdm.gov.in").rstrip("/")
        self.abdm_client_id = os.getenv("ABDM_CLIENT_ID")
        self.abdm_client_secret = os.getenv("ABDM_CLIENT_SECRET")
        self.abdm_cm_id = os.getenv("ABDM_CM_ID", "sbx")
        self.abdm_hfr_base_url = os.getenv("ABDM_HFR_BASE_URL", "https://hspsbx.abdm.gov.in").rstrip("/")
        self.abdm_hpr_base_url = os.getenv("ABDM_HPR_BASE_URL", "https://hpridsbx.abdm.gov.in").rstrip("/")
        self.abdm_uhi_base_url = os.getenv("ABDM_UHI_BASE_URL", "https://uhi-dev.abdm.gov.in").rstrip("/")
        self.smtp_host = os.getenv("SMTP_HOST")
        self.smtp_port = int(os.getenv("SMTP_PORT", "587"))
        self.smtp_username = os.getenv("SMTP_USERNAME")
        self.smtp_password = os.getenv("SMTP_PASSWORD")
        self.smtp_from_email = os.getenv("SMTP_FROM_EMAIL", "teamvelorahealth@gmail.com")
        self.smtp_from_name = os.getenv("SMTP_FROM_NAME", "Velora Health")
        self.smtp_use_tls = os.getenv("SMTP_USE_TLS", "true").lower() in ("true", "1", "yes")
        self.mail_provider = os.getenv("MAIL_PROVIDER", "smtp").lower()
        self.brevo_api_key = os.getenv("BREVO_API_KEY")
        self.frontend_base_url = os.getenv(
            "FRONTEND_URL",
            os.getenv("FRONTEND_BASE_URL", "http://localhost:3000"),
        ).rstrip("/")
        self.password_reset_expiry_minutes = int(
            os.getenv("PASSWORD_RESET_EXPIRY_MINUTES", "15")
        )
        if not 1 <= self.password_reset_expiry_minutes <= 60:
            raise ValueError("PASSWORD_RESET_EXPIRY_MINUTES must be between 1 and 60")


    @staticmethod
    def _get_required(key: str) -> str:
        value = os.getenv(key)
        if not value:
            raise RuntimeError(f"{key} environment variable is required")
        return value

    @staticmethod
    def _get_list(key: str, default: List[str]) -> List[str]:
        value = os.getenv(key)
        if not value:
            return default
        return [item.strip() for item in value.split(",") if item.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
