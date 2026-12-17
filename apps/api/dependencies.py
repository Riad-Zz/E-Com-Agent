import hmac
import os

from fastapi import Header, HTTPException, status


def get_dev_admin_key() -> str:
    """Return the configured development admin API key."""
    return os.getenv("ADMIN_API_KEY", "").strip() or "dev-admin"


def require_admin_dev_access(
    x_admin_key: str | None = Header(default=None, alias="X-Admin-Key"),
) -> None:
    """Temporary development-only guard for catalog mutation endpoints.

    This prevents accidental unauthenticated writes until full session/JWT
    authentication is migrated from the frontend mock auth layer.
    """
    expected = get_dev_admin_key()
    if not x_admin_key or not hmac.compare_digest(x_admin_key.strip(), expected):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access header is missing or invalid.",
        )

