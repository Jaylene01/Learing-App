"""Read-only source backups, regrading and transactional import."""

import json
import re
from datetime import datetime
from django.contrib.auth.models import User
from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.http import HttpResponse, JsonResponse
from django.shortcuts import get_object_or_404, render
from django.utils import timezone
from django.views.decorators.debug import sensitive_post_parameters

from .accounts import digest
from .grading import BOOK, CHAPTER, indices, questions, score
from .models import Backup, Draft, Submission


def require(valid):
    if not valid:
        raise ValueError


def unpack(entry, k, complete, prior):
    ids = entry["ids"]
    retry = entry.get("retry", False)
    require(type(k) is int and k in (0, 1) and type(retry) is bool)
    require(isinstance(ids, list) and ids and all(type(i) is int for i in ids))
    parent = None
    if retry:
        n = entry["parent"]
        require(type(n) is int and 0 <= n < len(prior))
        parent = prior[n]
        require(
            parent.kind == k
            and not parent.retry
            and ids == [r["i"] for r in parent.report if not r["ok"]]
        )
    else:
        require(ids == indices(k))
    answers = {}
    for i in ids:
        values = entry["ans"].get(str(i), [])
        size = len(BOOK["items"][i]["parts"])
        require(isinstance(values, list) and len(values) <= size)
        for j in range(size):
            value = values[j] if j < len(values) else None
            if value is None and not complete:
                value = ""
            require(
                isinstance(value, str)
                and len(value) <= 2000
                and (not complete or value.strip())
            )
            answers[f"q{i}_{j}"] = value
        work = entry.get(f"work{i}", "")
        require(isinstance(work, str) and len(work) <= 2000)
        answers[f"work{i}"] = work
    return answers, parent


def parse(raw, user):
    source = json.loads(raw)
    require(isinstance(source["history"], list) and isinstance(source["draft"], dict))
    records = []
    occurrences = {}
    for x in source["history"]:
        k = x["k"]
        answers, parent = unpack(x, k, True, records)
        rows = questions(x["ids"], answers)
        require(x["wrong"] == [r["i"] for r in rows if not r["ok"]])
        require(x["score"] == (None if parent else score(rows)))
        stamp = re.sub(r"[年月.-]", "/", x["date"]).replace("日", "").replace(",", "")
        submitted = timezone.make_aware(datetime.strptime(stamp, "%Y/%m/%d %H:%M:%S"))
        identity = json.dumps([k, stamp, answers, bool(parent)], sort_keys=True)
        count = occurrences.get(identity, 0)
        occurrences[identity] = count + 1
        records.append(
            Submission(
                user=user,
                chapter=CHAPTER,
                kind=k,
                submitted=submitted,
                score=x["score"],
                report=rows,
                retry=bool(parent),
                parent=parent,
                legacy_id=digest(identity + str(count)),
            )
        )
    drafts = []
    for key, x in source["draft"].items():
        require(key in ("0", "1"))
        drafts.append((int(key), *unpack(x, int(key), False, records)))
    return records, drafts


@login_required
@sensitive_post_parameters()
def transfer(request):
    ctx = {"backups": Backup.objects.filter(user=request.user).defer("raw")}
    if request.method == "POST":
        try:
            require(BOOK)
            if "file" in request.FILES:
                upload = request.FILES["file"]
                require(upload.size <= 2_000_000)
                envelope = json.load(upload)
            else:
                envelope = json.loads(request.POST["envelope"])
            raw = envelope["raw"]
            checksum = digest(raw)
            require(
                len(raw.encode()) <= 2_000_000
                and envelope["key"] == "math01.orbit.2"
                and checksum == envelope["sha256"]
            )
            records, drafts = parse(raw, request.user)
        except (
            KeyError,
            ValueError,
            TypeError,
            AttributeError,
            IndexError,
            OverflowError,
            RecursionError,
        ):
            return render(
                request,
                "error.html",
                dict(
                    reason="备份格式、时间、题号、校验值或成绩复核不符。未导入，请保留原件。"
                ),
                status=400,
            )
        if request.POST.get("confirm") != checksum:
            ctx.update(
                envelope=json.dumps(envelope, ensure_ascii=False),
                checksum=checksum,
                records=records,
                drafts=len(drafts),
            )
        else:
            with transaction.atomic():
                User.objects.select_for_update().get(pk=request.user.pk)
                backup, new = Backup.objects.get_or_create(
                    user=request.user, digest=checksum, defaults={"raw": raw}
                )
                added = restored = 0
                if new:
                    for record in records:
                        old = Submission.objects.filter(
                            user=request.user, legacy_id=record.legacy_id
                        ).first()
                        if old:
                            record.pk = old.pk
                        else:
                            record.save()
                            added += 1
                    for k, answers, parent in drafts:
                        draft, _ = Draft.objects.select_for_update().get_or_create(
                            user=request.user, chapter=CHAPTER, kind=k
                        )
                        if not draft.answers and not draft.parent_id:
                            draft.answers = answers
                            draft.parent = parent
                            draft.revision += 1
                            draft.save()
                            restored += 1
                ctx.update(done=True, added=added, restored=restored, checksum=checksum)
    return render(request, "transfer.html", ctx)


@login_required
def download(request, pk):
    backup = get_object_or_404(Backup, user=request.user, pk=pk)
    return HttpResponse(
        backup.raw,
        content_type="application/json",
        headers={"Content-Disposition": "attachment; filename=orbit-original.json"},
    )


@login_required
def export(request):
    return JsonResponse(
        dict(
            version=1,
            records=list(Submission.objects.filter(user=request.user).values()),
            drafts=list(Draft.objects.filter(user=request.user).values()),
            backups=list(Backup.objects.filter(user=request.user).values()),
        ),
        headers={"Content-Disposition": "attachment; filename=learning-private.json"},
    )
