import logging
import json
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Dict
from urllib import error, request

from app.core.config import settings

logger = logging.getLogger(__name__)

SUPPORT_EMAIL = "teamvelorahealth@gmail.com"


def is_smtp_configured() -> bool:
    return bool(
        settings.smtp_host
        and settings.smtp_username
        and settings.smtp_password
        and settings.smtp_from_email
    )


def send_password_reset_email(to_email: str, reset_token: str) -> Dict[str, object]:
    """Sends a professional password reset email using configured SMTP service.

    If SMTP credentials are not configured, logs clear setup instructions
    and does NOT fabricate successful delivery.
    """
    reset_url = f"{settings.frontend_base_url}/reset-password?token={reset_token}"

    if settings.mail_provider == "brevo" and not settings.brevo_api_key:
        logger.warning("Password reset email is not configured: missing Brevo API key")
        return {
            "sent": False,
            "configured": False,
            "reason": "Email service not configured.",
        }

    if settings.mail_provider != "brevo" and not is_smtp_configured():
        logger.warning(
            "Email service not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USERNAME, and SMTP_PASSWORD "
            "in backend/.env to enable live email delivery."
        )
        return {
            "sent": False,
            "configured": False,
            "reason": "Email service not configured.",
        }

    # Build multipart HTML & plain text email
    msg = MIMEMultipart("alternative")
    msg["Subject"] = "Reset your Velora Health password"
    msg["From"] = f"{settings.smtp_from_name} <{settings.smtp_from_email}>"
    msg["To"] = to_email
    msg["Reply-To"] = SUPPORT_EMAIL

    plain_text = (
        f"Hello,\n\n"
        f"You recently requested to reset the password for your Velora Health account.\n\n"
        f"Please click or paste the following secure link into your browser to reset your password:\n"
        f"{reset_url}\n\n"
        f"This link will expire in {settings.password_reset_expiry_minutes} minutes.\n\n"
        f"Security Notice: If you did not request this password reset, please ignore this message. "
        f"Your account remains secure. For assistance, contact {SUPPORT_EMAIL}.\n\n"
        f"— The Velora Health Team\n"
    )

    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Reset your Velora Health password</title>
      <style>
        body {{
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          background-color: #F7FBFA;
          margin: 0;
          padding: 0;
          color: #1F2937;
        }}
        .container {{
          max-width: 560px;
          margin: 32px auto;
          background: #ffffff;
          border-radius: 16px;
          border: 1px solid #E5E7EB;
          overflow: hidden;
          box-shadow: 0 4px 12px rgba(15, 157, 138, 0.06);
        }}
        .header {{
          background: linear-gradient(135deg, #12304A 0%, #0F9D8A 100%);
          padding: 32px 24px;
          text-align: center;
        }}
        .header h1 {{
          color: #ffffff;
          margin: 0;
          font-size: 24px;
          font-weight: 700;
          letter-spacing: -0.5px;
        }}
        .header p {{
          color: #E6FFFA;
          margin: 6px 0 0;
          font-size: 13px;
        }}
        .content {{
          padding: 32px 28px;
          line-height: 1.6;
        }}
        .button-wrap {{
          text-align: center;
          margin: 32px 0;
        }}
        .button {{
          background-color: #0F9D8A;
          color: #ffffff !important;
          text-decoration: none;
          padding: 14px 32px;
          border-radius: 10px;
          font-weight: 600;
          font-size: 15px;
          display: inline-block;
          box-shadow: 0 2px 6px rgba(15, 157, 138, 0.25);
        }}
        .notice {{
          background: #F0FDF4;
          border-left: 4px solid #0F9D8A;
          padding: 12px 16px;
          font-size: 12px;
          color: #166534;
          border-radius: 4px;
          margin-top: 24px;
        }}
        .footer {{
          border-top: 1px solid #F3F4F6;
          padding: 20px 28px;
          font-size: 12px;
          color: #6B7280;
          text-align: center;
          background: #FAFAFA;
        }}
        .footer a {{
          color: #0F9D8A;
          text-decoration: none;
        }}
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Velora Health</h1>
          <p>Secure Medical Intelligence & ABDM-Ready Health Records</p>
        </div>
        <div class="content">
          <p>Hello,</p>
          <p>We received a request to reset your password for your <strong>Velora Health</strong> account.</p>
          <div class="button-wrap">
            <a href="{reset_url}" class="button" target="_blank">Reset Password</a>
          </div>
          <p style="font-size: 13px; color: #4B5563;">
            This secure password reset link will expire in <strong>{settings.password_reset_expiry_minutes} minutes</strong>.
          </p>
          <div class="notice">
            <strong>Security Notice:</strong> If you did not make this request, you can safely ignore this email.
            Your password will remain unchanged, and your account is secure.
          </div>
        </div>
        <div class="footer">
          <p>Need assistance? Contact our official support team at <a href="mailto:{SUPPORT_EMAIL}">{SUPPORT_EMAIL}</a>.</p>
          <p>&copy; {settings.app_name}. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
    """

    if settings.mail_provider == "brevo":
        payload = json.dumps(
            {
                "sender": {"name": settings.smtp_from_name, "email": settings.smtp_from_email},
                "to": [{"email": to_email}],
                "replyTo": {"email": SUPPORT_EMAIL},
                "subject": "Reset your Velora Health password",
                "textContent": plain_text,
                "htmlContent": html_content,
            }
        ).encode("utf-8")
        req = request.Request(
            "https://api.brevo.com/v3/smtp/email",
            data=payload,
            headers={
                "api-key": settings.brevo_api_key or "",
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            method="POST",
        )
        try:
            with request.urlopen(req, timeout=15) as response:
                if response.status not in (200, 201, 202):
                    raise RuntimeError("Brevo rejected the email request")
            logger.info("Password reset email accepted by Brevo")
            return {"sent": True, "configured": True}
        except error.HTTPError as exc:
            logger.warning("Brevo rejected password reset email with status %s", exc.code)
        except Exception as exc:
            logger.warning("Brevo password reset email failed (%s)", type(exc).__name__)
        return {"sent": False, "configured": True, "error": "Email delivery failed."}

    msg.attach(MIMEText(plain_text, "plain"))
    msg.attach(MIMEText(html_content, "html"))

    try:
        if settings.smtp_port == 465:
            server = smtplib.SMTP_SSL(settings.smtp_host, settings.smtp_port, timeout=15)
        else:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15)
            if settings.smtp_use_tls:
                server.ehlo()
                server.starttls()
                server.ehlo()

        if settings.smtp_username and settings.smtp_password:
            # Google displays App Passwords in groups; SMTP expects the raw 16 characters.
            smtp_password = "".join(settings.smtp_password.split())
            server.login(settings.smtp_username.strip(), smtp_password)

        server.sendmail(settings.smtp_from_email, [to_email], msg.as_string())
        try:
            server.quit()
        except Exception:
            server.close()

        logger.info("Password reset email sent")
        return {"sent": True, "configured": True}
    except Exception:
        logger.exception("Failed to send password reset email")
        return {
            "sent": False,
            "configured": True,
            "error": "Email delivery failed.",
        }
