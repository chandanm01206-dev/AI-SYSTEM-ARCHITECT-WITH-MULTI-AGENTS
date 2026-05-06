"""sample_project/jwt_utils.py - JWT helpers."""
import json, base64, hmac, hashlib, time


def generate_token(payload: dict, secret: str, expires_in: int = 3600) -> str:
    payload = {**payload, "exp": int(time.time()) + expires_in}
    header = base64.urlsafe_b64encode(b'{"alg":"HS256","typ":"JWT"}').decode().rstrip("=")
    body   = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip("=")
    sig    = hmac.new(secret.encode(), f"{header}.{body}".encode(), hashlib.sha256).hexdigest()
    return f"{header}.{body}.{sig}"


def verify_token(token: str, secret: str) -> dict:
    parts = token.split(".")
    if len(parts) != 3:
        raise ValueError("Invalid token format")
    header, body, sig = parts
    expected = hmac.new(secret.encode(), f"{header}.{body}".encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected):
        raise ValueError("Invalid signature")
    payload = json.loads(base64.urlsafe_b64decode(body + "=="))
    if payload.get("exp", 0) < time.time():
        raise ValueError("Token expired")
    return payload
