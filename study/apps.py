from django.apps import AppConfig


class StudyConfig(AppConfig):
    name = "study"

    def ready(self):
        from django.db.models.signals import post_save
        from .cloud import enqueue
        from .models import User, Draft, Submission, Recovery, Backup

        for model in (User, Draft, Submission, Recovery, Backup):
            post_save.connect(
                enqueue, sender=model, dispatch_uid="sync." + model._meta.label_lower
            )
