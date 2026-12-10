"""ABDM specific exceptions."""


class ABDMException(Exception):
    """Base exception for all ABDM related errors."""

    def __init__(self, message: str, status_code: int = 400, error_code: str = "ABDM_ERROR"):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.error_code = error_code


class ABDMNotConfiguredError(ABDMException):
    """Raised when ABDM credentials or endpoints are missing or ABDM is disabled."""

    def __init__(self, message: str = "ABDM integration is not configured or disabled."):
        super().__init__(message, status_code=503, error_code="ABDM_NOT_CONFIGURED")


class ABDMAuthenticationError(ABDMException):
    """Raised when ABDM gateway authentication or session token generation fails."""

    def __init__(self, message: str = "Failed to authenticate with ABDM Gateway."):
        super().__init__(message, status_code=401, error_code="ABDM_AUTH_FAILED")


class ABDMClientError(ABDMException):
    """Raised when an ABDM request fails due to invalid parameters or client errors."""

    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message, status_code=status_code, error_code="ABDM_CLIENT_ERROR")


class ABDMGatewayError(ABDMException):
    """Raised when the ABDM remote gateway returns a 5xx error or is unreachable."""

    def __init__(self, message: str = "ABDM Gateway is unreachable or returned an error."):
        super().__init__(message, status_code=502, error_code="ABDM_GATEWAY_ERROR")


class ConsentRequiredError(ABDMException):
    """Raised when an action requires active patient consent that was not granted."""

    def __init__(self, message: str = "Valid patient consent is required to access external health records."):
        super().__init__(message, status_code=403, error_code="CONSENT_REQUIRED")
