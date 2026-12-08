"""Verrouillage temporaire après échecs de connexion répétés (cahier §4)."""
from __future__ import annotations

from django.core.cache import cache

MAX_FAILURES = 5
LOCK_SECONDS = 900


def _key(username: str) -> str:
    return f"lockout:{username.lower()}"


def _state(username: str) -> dict:
    return cache.get(_key(username)) or {"failures": 0, "locked": False}


def is_locked(username: str) -> bool:
    return bool(_state(username).get("locked"))


def register_failure(username: str) -> None:
    state = _state(username)
    state["failures"] = state.get("failures", 0) + 1
    if state["failures"] >= MAX_FAILURES:
        state["locked"] = True
    cache.set(_key(username), state, LOCK_SECONDS)


def reset(username: str) -> None:
    cache.delete(_key(username))
