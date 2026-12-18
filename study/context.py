from django.db import connection


def storage(request):
    return {"preview_storage": connection.vendor == "sqlite"}
