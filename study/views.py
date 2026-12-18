from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.http import Http404, JsonResponse
from django.shortcuts import render, redirect, get_object_or_404
from django.utils import timezone
from .grading import BOOK, CHAPTER, TYPES, questions, indices, flatten, score
from .models import Submission, Draft


def history(user):
    return Submission.objects.filter(user=user, chapter=CHAPTER)


@login_required
def home(request):
    cards = []
    for k, name in enumerate(TYPES):
        records = history(request.user).filter(kind=k, retry=False).defer("report")
        draft = Draft.objects.filter(user=request.user, chapter=CHAPTER, kind=k).first()
        cards.append(
            dict(
                k=k,
                name=name,
                total=len(indices(k)),
                first=records.first(),
                latest=records.last(),
                draft=draft and (draft.answers or draft.parent_id),
            )
        )
    return render(request, "home.html", dict(cards=cards, book=BOOK))


@login_required
def records(request):
    return render(
        request,
        "records.html",
        dict(records=history(request.user).defer("report").reverse()),
    )


@login_required
def report(request, pk):
    record = get_object_or_404(history(request.user), pk=pk)
    return render(
        request,
        "report.html",
        dict(
            record=record,
            kind=TYPES[record.kind],
            wrong=any(not row["ok"] for row in record.report),
        ),
    )


@login_required
def video(request, i):
    if not BOOK or i >= len(BOOK["videos"]):
        raise Http404
    lesson = BOOK["lessons"][i]
    return render(
        request,
        "video.html",
        dict(title=lesson[0], video=BOOK["videos"][i], lines=lesson[1::2]),
    )


def conflict(request):
    return render(
        request,
        "error.html",
        dict(reason="进度已在别处更新。请先复制本页作答，再重新进入练习。"),
        status=409,
    )


@login_required
@transaction.atomic
def practice(request, k, parent=None):
    if k not in (0, 1) or not BOOK:
        raise Http404
    draft, _ = Draft.objects.select_for_update().get_or_create(
        user=request.user, kind=k, chapter=CHAPTER
    )
    if parent is not None:
        source = get_object_or_404(
            history(request.user), kind=k, pk=parent, retry=False
        )
        if not any(not r["ok"] for r in source.report):
            raise Http404
        if request.method != "POST" or draft.answers or draft.parent_id:
            return render(
                request,
                "error.html",
                dict(reason="请先完成当前未交卷的练习，再订正。"),
                status=409,
            )
        draft.parent = source
        draft.revision += 1
        draft.save()
        return redirect("practice", k)
    previous = None
    ids = indices(k)
    if draft.parent_id:
        previous = flatten(draft.parent.report)
        ids = [r["i"] for r in draft.parent.report if not r["ok"]]
    rows = questions(ids, draft.answers, previous)
    if request.method == "POST":
        if str(draft.revision) != request.POST.get("revision"):
            return conflict(request)
        fields = flatten(rows)
        names = [name for name, f in fields.items() if not f["frozen"]]
        names.extend(f"work{r['i']}" for r in rows)
        answers = {name: request.POST.get(name, "") for name in names}
        if any(len(v) > 2000 or "\x00" in v for v in answers.values()):
            return JsonResponse({"error": "每格最多 2000 字"}, status=400)
        rows = questions(ids, answers, previous)
        draft.revision += 1
        if request.POST.get("action") == "submit":
            if not all(f["value"].strip() for f in flatten(rows).values()):
                return render(
                    request,
                    "error.html",
                    dict(reason="请返回填写所有答案。"),
                    status=400,
                )
            result = Submission.objects.create(
                user=request.user,
                chapter=CHAPTER,
                kind=k,
                submitted=timezone.now(),
                report=rows,
                score=None if previous else score(rows),
                retry=bool(previous),
                parent=draft.parent,
            )
            draft.answers = {}
            draft.parent = None
            draft.save()
            return redirect("report", result.pk)
        draft.answers = answers
        draft.save()
        return JsonResponse({"revision": draft.revision})
    return render(request, "practice.html", dict(rows=rows, draft=draft, kind=TYPES[k]))


@login_required
def read_page(request, i):
    if not BOOK or str(i) not in BOOK["pages"]:
        raise Http404
    image, blocks = BOOK["pages"][str(i)]
    return render(
        request,
        "read.html",
        dict(image=image, blocks=blocks, number=i, pages=list(BOOK["pages"])),
    )


def service_worker(request):
    from pathlib import Path
    from django.http import HttpResponse

    return HttpResponse(
        Path(__file__).with_name("sw.js").read_bytes(),
        content_type="application/javascript",
    )


@login_required
def sync_status(request):
    from django.conf import settings
    from .cloud import try_flush

    if not settings.LEARNING_SYNC or request.method != "POST":
        raise Http404
    return JsonResponse({"ok": try_flush(request.user.pk)})
