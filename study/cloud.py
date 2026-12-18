"""Authenticated, encrypted replication for a single Django development instance."""

import base64
import json
import os
import time
import uuid
import zlib
from urllib.request import Request, build_opener, HTTPRedirectHandler

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from django.conf import settings
from django.core import serializers
from django.db import transaction

from .models import CloudRecord


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def exchange(action, **data):
    cfg = settings.LEARNING_SYNC
    message = dict(
        audience="learning-sync-dev-v1",
        time=int(time.time()),
        action=action,
        source=cfg["SYNC_SOURCE"],
        **data,
    )
    body = json.dumps(message, separators=(",", ":")).encode()
    key = Ed25519PrivateKey.from_private_bytes(bytes.fromhex(cfg["SYNC_SIGN"]))
    headers = {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + cfg["SYNC_GATEWAY"],
        "X-Learning-Signature": base64.b64encode(key.sign(body)).decode(),
    }
    request = Request(cfg["SYNC_URL"], data=body, headers=headers)
    with build_opener(NoRedirect).open(request, timeout=12) as response:
        return json.load(response)["items"]


def cipher(record, revision):
    cfg = settings.LEARNING_SYNC
    aad = f"{cfg['SYNC_SOURCE']}/{record}/{revision}".encode()
    return AESGCM(bytes.fromhex(cfg["SYNC_ENCRYPT"])), aad


@transaction.atomic
def enqueue(sender, instance, raw=False, **kwargs):
    if raw or not settings.LEARNING_SYNC:
        return
    user_id = (
        instance.pk if sender._meta.label_lower == "auth.user" else instance.user_id
    )
    obj, _ = CloudRecord.objects.select_for_update().get_or_create(
        model=sender._meta.label_lower,
        object_id=instance.pk,
        defaults={"user_id": user_id},
    )
    obj.revision += 1
    payload = serializers.serialize("json", [instance]).encode()
    box, aad = cipher(obj.record, obj.revision)
    nonce = os.urandom(12)
    obj.ciphertext = base64.b64encode(
        nonce + box.encrypt(nonce, zlib.compress(payload), aad)
    ).decode()
    obj.pending = True
    obj.save()


def flush(user_id=None):
    records = CloudRecord.objects.filter(pending=True).order_by("id")
    if user_id is not None:
        records = records.filter(user_id=user_id)
    while True:
        items = []
        size = 0
        for obj in records[:40]:
            if items and size + len(obj.ciphertext) > 6000000:
                break
            items.append(
                dict(
                    record=str(obj.record),
                    revision=obj.revision,
                    ciphertext=obj.ciphertext,
                )
            )
            size += len(obj.ciphertext)
        if not items:
            return
        ack = exchange("push", items=items)
        if [(i["record"], int(i["revision"])) for i in ack] != [
            (i["record"], i["revision"]) for i in items
        ]:
            raise ValueError("云端回执不符")
        with transaction.atomic():
            for i in items:
                CloudRecord.objects.filter(
                    record=i["record"], revision=i["revision"]
                ).update(pending=False)


def fetch():
    cursor = str(uuid.UUID(int=0))
    while True:
        items = exchange("pull", cursor=cursor)
        if not items:
            return
        for i in items:
            record = str(uuid.UUID(i["record"]))
            if record <= cursor:
                raise ValueError("云端记录顺序错误")
            revision = int(i["revision"])
            box, aad = cipher(record, revision)
            data = base64.b64decode(i["ciphertext"], validate=True)
            payload = zlib.decompress(box.decrypt(data[:12], data[12:], aad))
            yield json.loads(payload)[0], i
            cursor = record


def try_flush(user_id):
    try:
        flush(user_id)
        return True
    except Exception:
        # An interrupted transfer remains in the durable queue. Do not log credentials.
        return False


class SyncResponse:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if (
            settings.LEARNING_SYNC
            and request.path != "/sync/"
            and request.user.is_authenticated
            and response.status_code < 400
            and request.method == "POST"
        ):
            saved = try_flush(request.user.pk)
            response["X-Study-Sync"] = "ok" if saved else "pending"
        return response
