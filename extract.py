"""Extract only learning assets from the verified original, without running JS."""

import ast
import hashlib
import json
import re
import sys
from pathlib import Path

source = Path(sys.argv[1]).read_bytes()
if (
    hashlib.sha256(source).hexdigest()
    != "351c9dad22b22a35bd061dc7a952063f995592bf3fd4504f4ecde145869b5954"
):
    sys.exit("需要原站第 6 版 dist/index.html，请核对来源")
lines = source.decode().split("\n")
questions, explanations, pages, lessons, videos = json.loads(lines[11].split("=", 1)[1])
answers = ast.literal_eval(lines[141].split("=", 1)[1].split(".map")[0])
labels = ast.literal_eval(lines[142].split("=", 1)[1])
choices = ast.literal_eval(re.search(r"i===10\?(.+):null", lines[145])[1])
hints = json.loads(lines[144].split("=", 1)[1])
topics = ast.literal_eval(lines[12].split("=", 1)[1].split(",key")[0])
items = []
for i, text in enumerate(questions):
    keys = answers[i].split("|")
    names = labels.get(i, list("abc") if len(keys) > 1 else ["答案"])
    options = text.split("\n")[1].split("　") if i < 4 else choices if i == 10 else []
    items.append(
        dict(
            title=text.split("\n")[0] if i < 4 else text,
            options=options,
            parts=list(zip(names, keys)),
            explanation=explanations[i],
            hint=hints[i],
            topic=topics[i],
        )
    )
out = Path("private")
out.mkdir(exist_ok=True, mode=0o700)
(out / "chapter.json").write_text(
    json.dumps(
        dict(items=items, lessons=lessons, videos=videos, pages=pages),
        ensure_ascii=False,
    )
)
