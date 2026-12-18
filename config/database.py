"""Django backend for a private Supabase schema via direct or session connections."""

from urllib.parse import unquote, urlsplit
from django.core.exceptions import ImproperlyConfigured
from django.db.backends.signals import connection_created


def postgres(url, root_cert="system"):
    try:
        parsed = urlsplit(url)
        if (
            parsed.scheme not in ("postgres", "postgresql")
            or not parsed.hostname
            or not parsed.username
            or not parsed.password
            or parsed.port not in (None, 5432)
            or parsed.path != "/postgres"
            or parsed.fragment
            or parsed.query not in ("", "sslmode=require", "sslmode=verify-full")
        ):
            raise ValueError
    except ValueError:
        raise ImproperlyConfigured(
            "请检查 Supabase Session pooler 连接配置，使用 5432 端口"
        ) from None
    return {
        "ENGINE": "django.db.backends.postgresql",
        "HOST": parsed.hostname,
        "PORT": 5432,
        "NAME": "postgres",
        "USER": unquote(parsed.username),
        "PASSWORD": unquote(parsed.password),
        "CONN_MAX_AGE": 60,
        "CONN_HEALTH_CHECKS": True,
        "OPTIONS": {
            "sslmode": "verify-full",
            "sslrootcert": root_cert,
            "connect_timeout": 10,
        },
    }


def private_schema(sender, connection, **kwargs):
    if connection.vendor != "postgresql" or connection.alias != "default":
        return
    with connection.cursor() as cursor:
        cursor.execute("SET search_path TO learning_app")
        cursor.execute("SELECT current_schema()")
        if cursor.fetchone()[0] != "learning_app":
            raise ImproperlyConfigured(
                "缺少独立 learning_app schema 或权限不足，已停止连接"
            )


def activate():
    connection_created.connect(private_schema, dispatch_uid="learning_private_schema")
