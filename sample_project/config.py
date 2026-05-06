"""sample_project/config.py - App configuration."""
import os

SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-key")
DB_PATH    = os.getenv("DB_PATH", "app.db")
EMAIL_HOST = os.getenv("EMAIL_HOST", "smtp.example.com")
EMAIL_PORT = int(os.getenv("EMAIL_PORT", "587"))
EMAIL_USER = os.getenv("EMAIL_USER", "noreply@example.com")
DEBUG      = os.getenv("DEBUG", "false").lower() == "true"
