import hashlib
import secrets
from datetime import timedelta

from django.contrib.auth import login
from django.contrib.auth.forms import (
    AuthenticationForm,
    UserCreationForm,
    SetPasswordForm,
)
from django.db import transaction, IntegrityError
from django.shortcuts import render, redirect
from django.utils import timezone
from django.views.decorators.debug import sensitive_post_parameters
from .models import Recovery, Throttle


def digest(s):
    return hashlib.sha256(s.encode()).hexdigest()


@transaction.atomic
def limited(request):
    now = timezone.now()
    Throttle.objects.filter(expires__lte=now).delete()
    key = digest(request.META["REMOTE_ADDR"])
    bucket, _ = Throttle.objects.select_for_update().get_or_create(
        bucket=key, defaults={"expires": now + timedelta(minutes=10)}
    )
    bucket.count += 1
    bucket.save()
    return bucket.count > 30


@sensitive_post_parameters()
def account(request, mode):
    posted = request.method == "POST"
    if posted and limited(request):
        return render(
            request,
            "error.html",
            {"reason": "操作太频繁，请十分钟后再试。"},
            status=429,
        )
    data = request.POST if posted else None
    if mode == "login":
        form = AuthenticationForm(request, data=data)
        if form.is_valid():
            login(request, form.get_user())
            return redirect("/")
    elif mode == "register":
        form = UserCreationForm(data)
        if form.is_valid():
            try:
                with transaction.atomic():
                    user = form.save()
                    code = secrets.token_urlsafe(24)
                    Recovery.objects.create(user=user, digest=digest(code))
            except IntegrityError:
                form.add_error("username", "请换一个用户名")
            else:
                login(request, user)
                return render(request, "code.html", {"code": code})
    else:
        form = SetPasswordForm(None, data)
        if posted:
            with transaction.atomic():
                recovery = (
                    Recovery.objects.select_for_update()
                    .select_related("user")
                    .filter(digest=digest(data.get("code", "").strip()))
                    .first()
                )
                if recovery:
                    form.user = recovery.user
                    if form.is_valid():
                        user = form.save()
                        code = secrets.token_urlsafe(24)
                        recovery.digest = digest(code)
                        recovery.save()
                        login(request, user)
                        return render(request, "code.html", {"code": code})
                else:
                    form.add_error(None, "恢复码无效或已使用")
    return render(request, "account.html", dict(mode=mode, form=form))
