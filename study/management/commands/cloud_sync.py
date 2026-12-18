import json
from django.conf import settings
from django.core import serializers
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from study.cloud import flush, fetch
from study.models import User, CloudRecord, Draft, Submission, Recovery, Backup


class Command(BaseCommand):
    help = "重试未完成的同步，检查云端回读或恢复到空的独立开发库"

    def add_arguments(self, parser):
        parser.add_argument("action", choices=("flush", "verify", "restore"))

    def handle(self, action, **options):
        if not settings.LEARNING_SYNC:
            raise CommandError("同步未启用")
        if action == "flush":
            flush()
            return
        rows = list(fetch())
        if action == "verify":
            local = {
                str(r.record): (r.revision, r.ciphertext)
                for r in CloudRecord.objects.all()
            }
            remote = {
                i["record"]: (int(i["revision"]), i["ciphertext"]) for _, i in rows
            }
            if local != remote:
                raise CommandError("云端与本机副本不一致")
            self.stdout.write(f"已解密核对 {len(rows)} 条记录")
            return
        models = [User, Recovery, Submission, Draft, Backup]
        order = [m._meta.label_lower for m in models]
        with transaction.atomic():
            if any(m.objects.exists() for m in models + [CloudRecord]):
                raise CommandError("恢复需要新的空库")
            if not rows:
                raise CommandError("没有可恢复的记录")
            for obj, info in sorted(
                rows, key=lambda row: (order.index(row[0]["model"]), row[0]["pk"])
            ):
                item = next(serializers.deserialize("json", json.dumps([obj])))
                item.save()
                model = item.object
                CloudRecord.objects.create(
                    record=info["record"],
                    revision=int(info["revision"]),
                    model=obj["model"],
                    object_id=model.pk,
                    user_id=model.pk if isinstance(model, User) else model.user_id,
                    pending=False,
                    ciphertext=info["ciphertext"],
                )
        self.stdout.write(f"已恢复 {len(rows)} 条记录")
