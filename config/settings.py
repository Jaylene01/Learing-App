import sys
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
if (BASE_DIR / ".env").exists():
    for line in (BASE_DIR / ".env").read_text().splitlines():
        if line.startswith(
            (
                "DJANGO_SECRET_KEY=",
                "ENABLE_LEARNING_SYNC=",
                "APP_HOST=",
                "DB_PATH=",
                "SUPABASE_DB_URL=",
                "SUPABASE_CA=",
            )
        ):
            name, value = line.split("=", 1)
            os.environ.setdefault(name, value)
SECRET_KEY = os.environ["DJANGO_SECRET_KEY"]
DEBUG = False
ALLOWED_HOSTS = ["localhost", "127.0.0.1"]
host = os.getenv("APP_HOST") or os.getenv("CODEX_PREVIEW_HOST")
if host:
    ALLOWED_HOSTS.append(host)
    CSRF_TRUSTED_ORIGINS = ["https://" + host]
SESSION_COOKIE_SECURE = CSRF_COOKIE_SECURE = bool(host)
SESSION_COOKIE_AGE = 86400
SESSION_EXPIRE_AT_BROWSER_CLOSE = True
SECURE_REFERRER_POLICY = "same-origin"
LOGIN_URL = "/login/"
LOGIN_REDIRECT_URL = LOGOUT_REDIRECT_URL = "/"
STATIC_ROOT = BASE_DIR / "public"
DATA_UPLOAD_MAX_MEMORY_SIZE = 5_000_000
INSTALLED_APPS = [
    "study",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "study.middleware.Private",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "study.cloud.SyncResponse",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "study.context.storage",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"


# Database
# https://docs.djangoproject.com/en/5.2/ref/settings/#databases

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": os.getenv("DB_PATH", BASE_DIR / "db.sqlite3"),
        "OPTIONS": {"transaction_mode": "IMMEDIATE", "timeout": 10},
    }
}


# Password validation
# https://docs.djangoproject.com/en/5.2/ref/settings/#auth-password-validators

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
        "OPTIONS": {"min_length": 12},
    },
    {
        "NAME": "django.contrib.auth.password_validation.CommonPasswordValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.NumericPasswordValidator",
    },
]


# Internationalization
# https://docs.djangoproject.com/en/5.2/topics/i18n/

LANGUAGE_CODE = "zh-hans"

TIME_ZONE = "Asia/Kuala_Lumpur"

USE_I18N = True

USE_TZ = True


# Static files (CSS, JavaScript, Images)
# https://docs.djangoproject.com/en/5.2/howto/static-files/

STATIC_URL = "static/"

# Default primary key field type
# https://docs.djangoproject.com/en/5.2/ref/settings/#default-auto-field

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

if "SUPABASE_DB_URL" in os.environ:
    from .database import activate, postgres

    DATABASES = {
        "default": postgres(
            os.environ["SUPABASE_DB_URL"], os.getenv("SUPABASE_CA", "system")
        )
    }
    activate()

LEARNING_SYNC = {}
sync_file = BASE_DIR / ".env.sync"
if (
    "test" not in sys.argv
    and os.getenv("ENABLE_LEARNING_SYNC") == "1"
    and "SUPABASE_DB_URL" not in os.environ
):
    LEARNING_SYNC = dict(
        line.split("=", 1) for line in sync_file.read_text().splitlines() if line
    )
    if not LEARNING_SYNC["SYNC_URL"].startswith("https://"):
        raise ValueError("同步服务必须使用 HTTPS")
    if os.environ.get("SYNC_TEST_SOURCE"):
        LEARNING_SYNC["SYNC_SOURCE"] = os.environ["SYNC_TEST_SOURCE"]
