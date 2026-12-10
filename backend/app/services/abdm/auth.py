"""ABDM Gateway v3 Authentication and Session Manager."""
import logging
import time
import uuid
from datetime import datetime, timezone
from typing import Dict, Optional
import httpx

from app.services.abdm.config import ABDMConfig
from app.services.abdm.exceptions import (
    ABDMAuthenticationError,
    ABDMNotConfiguredError,
)

logger = logging.getLogger(__name__)


class ABDMAuthService:
    """Manages ABDM Gateway v3 sessions and secure header generation."""

    def __init__(self):
        self._cached_token: Optional[str] = None
        self._token_expires_at: float = 0.0

    def get_standard_headers(self) -> Dict[str, str]:
        """Generate mandatory ABDM Gateway request headers."""
        headers = {
            "Content-Type": "application/json",
            "X-CM-ID": ABDMConfig.get_cm_id(),
            "REQUEST-ID": str(uuid.uuid4()),
            "TIMESTAMP": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%fZ"),
        }
        token = self.get_session_token()
        if token:
            headers["Authorization"] = f"Bearer {token}"
        return headers

    def get_session_token(self) -> Optional[str]:
        """Fetch or return cached bearer token from ABDM v3 session endpoint."""
        if not ABDMConfig.is_configured():
            return None

        # Return cached token if valid for at least 60 more seconds
        now = time.time()
        if self._cached_token and now < (self._token_expires_at - 60):
            return self._cached_token

        return self._fetch_new_session_token()

    def _fetch_new_session_token(self) -> str:
        """Call POST /api/hiecm/gateway/v3/sessions to obtain session token."""
        client_id = ABDMConfig.get_client_id()
        client_secret = ABDMConfig.get_client_secret()

        if not client_id or not client_secret:
            raise ABDMNotConfiguredError("ABDM Client ID and Client Secret are required.")

        session_url = ABDMConfig.get_gateway_url("/api/hiecm/gateway/v3/sessions")
        payload = {
            "clientId": client_id,
            "clientSecret": client_secret,
            "grantType": "client_credentials",
        }

        try:
            logger.info("requesting_abdm_gateway_session", extra={"gateway_url": session_url})
            with httpx.Client(timeout=10.0) as client:
                response = client.post(session_url, json=payload)

            if response.status_code != 200:
                logger.error(
                    "abdm_session_request_failed",
                    extra={"status_code": response.status_code, "response": response.text[:200]},
                )
                raise ABDMAuthenticationError(
                    f"ABDM Gateway rejected authentication with status {response.status_code}"
                )

            data = response.json()
            access_token = data.get("accessToken")
            expires_in = int(data.get("expiresIn", 1800))

            if not access_token:
                raise ABDMAuthenticationError("Session response missing accessToken")

            self._cached_token = access_token
            self._token_expires_at = time.time() + expires_in
            logger.info("abdm_gateway_session_acquired", extra={"expires_in_seconds": expires_in})
            return access_token

        except httpx.RequestError as exc:
            logger.error("abdm_session_network_error", extra={"error": str(exc)})
            raise ABDMAuthenticationError(f"Could not reach ABDM Gateway at {session_url}: {exc}")


# Global singleton instance
abdm_auth_service = ABDMAuthService()
