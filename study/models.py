import uuid
from django.contrib.auth.models import User
from django.db import models


class Recovery(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    digest = models.CharField(max_length=64, unique=True)


class Throttle(models.Model):
    bucket = models.CharField(max_length=64, primary_key=True)
    count = models.PositiveIntegerField(default=0)
    expires = models.DateTimeField()


class Owned(models.Model):
    user = models.ForeignKey(User, on_delete=models.PROTECT)
    chapter = models.CharField(max_length=48)
    kind = models.PositiveSmallIntegerField()

    class Meta:
        abstract = True


class Draft(Owned):
    parent = models.ForeignKey("Submission", null=True, on_delete=models.PROTECT)
    answers = models.JSONField(default=dict)
    revision = models.PositiveIntegerField(default=0)
    updated = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "chapter", "kind"], name="one_draft"
            )
        ]


class Submission(Owned):
    submitted = models.DateTimeField()
    score = models.PositiveSmallIntegerField(null=True)
    report = models.JSONField()
    legacy_id = models.CharField(max_length=64, null=True)
    retry = models.BooleanField(default=False)
    parent = models.ForeignKey("self", null=True, on_delete=models.PROTECT)

    class Meta:
        ordering = ["submitted", "id"]
        constraints = [
            models.UniqueConstraint(fields=["user", "legacy_id"], name="one_import")
        ]


class Backup(models.Model):
    user = models.ForeignKey(User, on_delete=models.PROTECT)
    digest = models.CharField(max_length=64)
    raw = models.TextField()
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "digest"], name="one_backup")
        ]


class CloudRecord(models.Model):
    record = models.UUIDField(default=uuid.uuid4, unique=True)
    user = models.ForeignKey(User, on_delete=models.PROTECT)
    model = models.CharField(max_length=64)
    object_id = models.BigIntegerField()
    revision = models.PositiveBigIntegerField(default=0)
    ciphertext = models.TextField()
    pending = models.BooleanField(default=True, db_index=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["model", "object_id"], name="one_cloud_record"
            )
        ]
