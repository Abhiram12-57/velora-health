"""ABDM HTTP Client."""
import logging
from typing import Any, Dict, Optional
import httpx

from app.services.abdm.auth import abdm_auth_service
from app.services.abdm.config import ABDMConfig
from app.services.abdm.exceptions import (
    ABDMClientError,
    ABDMGatewayError,
    ABDMNotConfiguredError,
)

logger = logging.getLogger(__name__)


class ABDMClient:
    """Base client for interacting with ABDM Sandbox/Production Gateway."""

    def __init__(self, timeout: float = 15.0):
        self.timeout = timeout

    def request(
        self,
        method: str,
        path: str,
        json_data: Optional[Dict[str, Any]] = None,
        params: Optional[Dict[str, Any]] = None,
        base_url: Optional[str] = None,
    ) -> Dict[str, Any]:
        if not ABDMConfig.is_configured():
            raise ABDMNotConfiguredError("ABDM integration is disabled or credentials are missing.")

        url = f"{base_url.rstrip('/') if base_url else ABDMConfig.get_gateway_url()}/{path.lstrip('/')}"
        headers = abdm_auth_service.get_standard_headers()

        try:
            with httpx.Client(timeout=self.timeout) as client:
                response = client.request(
                    method=method,
                    url=url,
                    headers=headers,
                    json=json_data,
                    params=params,
                )

            if response.status_code >= 500:
                logger.error("abdm_gateway_error", extra={"url": url, "status_code": response.status_code})
                raise ABDMGatewayError(f"ABDM Gateway returned server error ({response.status_code})")

            if response.status_code >= 400:
                detail = response.text
                try:
                    err_json = response.json()
                    detail = err_json.get("error", {}).get("message", detail)
                except Exception:
                    pass
                logger.warning("abdm_client_error", extra={"url": url, "status_code": response.status_code})
                raise ABDMClientError(f"ABDM request failed: {detail}", status_code=response.status_code)

            if response.content:
                return response.json()
            return {}

        except httpx.RequestError as exc:
            logger.error("abdm_network_exception", extra={"url": url, "error": str(exc)})
            raise ABDMGatewayError(f"Network error communicating with ABDM Gateway: {exc}")


abdm_client = ABDMClient()
