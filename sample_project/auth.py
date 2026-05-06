"""
sample_project/auth.py
A simple auth module for the sample demo project.
"""
import hashlib
import os
from db import get_user, save_user
from jwt_utils import generate_token, verify_token
from email_service import send_welcome_email
from models import User


class AuthManager:
    """Handles user authentication and session management."""

    def __init__(self, secret_key: str):
        self.secret_key = secret_key
        self._sessions: dict = {}

    def login(self, username: str, password: str) -> dict:
        """Authenticate a user and return a JWT token."""
        user = get_user(username)
        if not user:
            raise ValueError("User not found")
        if not self._verify_password(password, user["password_hash"]):
            raise ValueError("Invalid password")
        token = generate_token({"sub": username}, self.secret_key)
        self._sessions[username] = token
        return {"token": token, "user": username}

    def signup(self, username: str, password: str, email: str) -> dict:
        """Register a new user."""
        existing = get_user(username)
        if existing:
            raise ValueError("Username already taken")
        hashed = self._hash_password(password)
        user = User(username=username, password_hash=hashed, email=email)
        save_user(user)
        send_welcome_email(email, username)
        token = generate_token({"sub": username}, self.secret_key)
        return {"token": token, "user": username}

    def logout(self, username: str) -> bool:
        """Invalidate a user session."""
        return bool(self._sessions.pop(username, None))

    def validate_token(self, token: str) -> dict:
        """Validate a JWT token and return its payload."""
        return verify_token(token, self.secret_key)

    @staticmethod
    def _hash_password(password: str) -> str:
        salt = os.urandom(16).hex()
        return salt + ":" + hashlib.sha256((salt + password).encode()).hexdigest()

    @staticmethod
    def _verify_password(password: str, password_hash: str) -> bool:
        salt, digest = password_hash.split(":", 1)
        return digest == hashlib.sha256((salt + password).encode()).hexdigest()
