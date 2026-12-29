from typing import Optional
from app.core.config import get_settings

_client = None


def get_supabase_client() -> Optional[object]:
    """Return initialized Supabase client if credentials are configured, else None."""
    global _client
    settings = get_settings()
    if not settings.supabase_configured:
        return None
    if _client is None:
        try:
            from supabase import create_client

            _client = create_client(settings.supabase_url, settings.supabase_service_role_key)
        except Exception:
            return None
    return _client
