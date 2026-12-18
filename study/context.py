from django.conf import settings
from django.db import connection
from .models import CloudRecord


def storage(request):
    enabled = bool(settings.LEARNING_SYNC)
    pending = (
        enabled
        and request.user.is_authenticated
        and CloudRecord.objects.filter(user=request.user, pending=True).exists()
    )
    return {
        "preview_storage": connection.vendor == "sqlite" and not enabled,
        "sync_enabled": enabled,
        "sync_pending": pending,
    }
