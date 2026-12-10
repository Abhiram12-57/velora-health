# Security baseline

This document is deployment guidance, not a substitute for a security or compliance review.

## Credential rotation required

A previously published Git revision contained a non-empty SMTP password in the backend example configuration. Treat that credential as compromised: revoke it with the mail provider, issue a replacement, and store the replacement only in the local untracked `backend/.env` or a deployment secret manager. The current example intentionally leaves `SMTP_PASSWORD` blank. Removing a value from the latest file does not remove it from Git history; coordinate a history rewrite with the repository owner after revoking the credential.

## Required production controls

- Terminate and enforce HTTPS at the edge; redirect HTTP to HTTPS.
- Set a restrictive Content Security Policy and tune it for approved third-party assets only.
- Enable HSTS after verifying HTTPS across every subdomain.
- Mark authentication cookies `Secure`, `HttpOnly`, and `SameSite=Lax` or `Strict` where flows allow it.
- Restrict CORS origins to the deployed frontend origins; never use wildcard origins with credentials.
- Apply rate limits at the reverse proxy/API gateway for authentication and expensive endpoints.
- Keep secrets out of repositories, images, logs, and browser-visible environment variables.

## Planned controls

- Add Helmet-equivalent response headers at the backend or proxy layer.
- Add CSRF protection for cookie-authenticated state-changing requests.
- Add request IDs at the edge and propagate them through logs and error reports.
- Add Sentry-compatible error tracking with PHI/PII scrubbing before enabling it.
- Review dependency, container, access-control, audit, backup, and incident-response practices before launch.
