"""Cookie httpOnly du jeton de renouvellement (cahier §4)."""
from __future__ import annotations

from django.conf import settings
from rest_framework_simplejwt.settings import api_settings

REFRESH_COOKIE = "mvugira_refresh"
COOKIE_PATH = "/api/auth/"


def set_refresh_cookie(response, token: str) -> None:
    """Pose le cookie de renouvellement : httpOnly, SameSite=Strict, Secure hors dev."""
    max_age = int(api_settings.REFRESH_TOKEN_LIFETIME.total_seconds())
    response.set_cookie(
        REFRESH_COOKIE,
        token,
        max_age=max_age,
        httponly=True,
        secure=not settings.DEBUG,
        samesite="Strict",
        path=COOKIE_PATH,
    )


def clear_refresh_cookie(response) -> None:
    response.delete_cookie(REFRESH_COOKIE, path=COOKIE_PATH)
