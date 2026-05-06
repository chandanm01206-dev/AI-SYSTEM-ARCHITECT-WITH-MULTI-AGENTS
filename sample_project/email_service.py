"""sample_project/email_service.py - Email sending."""
import smtplib
from config import EMAIL_HOST, EMAIL_PORT, EMAIL_USER


def send_welcome_email(to: str, username: str) -> bool:
    msg = f"Subject: Welcome {username}!\n\nThanks for joining!"
    try:
        with smtplib.SMTP(EMAIL_HOST, EMAIL_PORT) as server:
            server.sendmail(EMAIL_USER, to, msg)
        return True
    except Exception:
        return False


def send_password_reset(to: str, reset_link: str) -> bool:
    msg = f"Subject: Password Reset\n\nClick here: {reset_link}"
    try:
        with smtplib.SMTP(EMAIL_HOST, EMAIL_PORT) as server:
            server.sendmail(EMAIL_USER, to, msg)
        return True
    except Exception:
        return False
