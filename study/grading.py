import json
import re
import unicodedata
from django.conf import settings

CHAPTER = "whole-numbers"
TYPES = ["普通练习", "加强练习"]
path = settings.BASE_DIR / "private/chapter.json"
BOOK = json.loads(path.read_text()) if path.exists() else None


def normalize(value, i, j):
    value = unicodedata.normalize("NFKC", value)
    value = re.sub(r"[\s,、]", "", value).translate(
        str.maketrans("×x÷−貳萬", "**/-贰万")
    )
    if i == 12 and j % 2:
        return "律".join(sorted(re.sub("乘法|加法|和|与", "", value).split("律")))
    if i == 4 and not j:
        return re.sub(r"^(马币|RM)|(令吉|元|圆)?[整正]?$", "", value, flags=re.I)
    if i == 9:
        return re.sub("辆(巴士)?$", "", value)
    if i in (8, 11):
        value = re.sub("^RM|令吉$", "", value, flags=re.I)
        return re.sub(r"\.00?$", "", value)
    return value


def indices(k):
    return list(range(10, 14) if k else range(10))


def questions(ids, answers, previous=None):
    rows = []
    for i in ids:
        item = BOOK["items"][i]
        fields = []
        for j, (label, key) in enumerate(item["parts"]):
            name = f"q{i}_{j}"
            value = answers.get(name, "")
            frozen = previous and previous[name]["ok"]
            if frozen:
                value = previous[name]["value"]
            fields.append(
                dict(
                    name=name,
                    label=label,
                    key=key,
                    value=value,
                    frozen=bool(frozen),
                    ok=normalize(value, i, j) == normalize(key, i, j),
                    choices=item["options"] if j == 0 else [],
                )
            )
        rows.append(
            dict(
                **item,
                i=i,
                number=i + 1,
                fields=fields,
                ok=all(f["ok"] for f in fields),
                work=answers.get(f"work{i}", ""),
            )
        )
    return rows


def score(rows):
    return (200 * sum(r["ok"] for r in rows) + len(rows)) // (2 * len(rows))


def flatten(rows):
    return {f["name"]: f for row in rows for f in row["fields"]}
