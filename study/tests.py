import json
import secrets
from unittest.mock import patch
from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client, TestCase, override_settings
from .accounts import digest
from .grading import BOOK, indices, normalize, questions, score
from .models import Submission, Draft, Backup

fixture = BOOK or dict(
    items=[
        dict(
            title="fixture",
            parts=[("test", str(i))],
            options=[],
            topic=0,
            hint="",
            explanation="",
        )
        for i in range(14)
    ],
    lessons=[],
    videos=[],
)


@override_settings(PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"])
class Tests(TestCase):
    def setUp(self):
        for module in ("grading", "legacy", "views"):
            swap = patch("study." + module + ".BOOK", fixture)
            swap.start()
            self.addCleanup(swap.stop)
        self.a = User.objects.create_user("anonA")
        self.b = User.objects.create_user("anonB")
        self.client.force_login(self.a)
        self.ans = {
            str(i): [p[1] for p in fixture["items"][i]["parts"]] for i in indices(0)
        }
        self.data = {
            f"q{i}_{j}": v for i, parts in self.ans.items() for j, v in enumerate(parts)
        }
        self.url = "/practice/0/"

    def test_complete_and_repeat(self):
        for k in (0, 1):
            values = {
                f"q{i}_{j}": p[1]
                for i in indices(k)
                for j, p in enumerate(fixture["items"][i]["parts"])
            }
            self.assertEqual(score(questions(indices(k), values)), 100)
        for rev in (0, 1):
            post = dict(self.data, revision=rev, action="submit", score=999)
            if rev:
                post["q0_0"] = "wrong"
            response = self.client.post(self.url, post)
            self.assertEqual(response.status_code, 302)
            self.assertEqual(self.client.post(self.url, post).status_code, 409)
        self.assertEqual(
            list(Submission.objects.values_list("score", flat=True)), [100, 90]
        )
        cards = self.client.get("/").context["cards"][0]
        self.assertEqual((cards["first"].score, cards["latest"].score), (100, 90))
        self.assertContains(self.client.get(response.url), "✗")
        self.assertContains(self.client.get(response.url), "✓")
        self.assertEqual(
            self.client.post(f"/retry/0/{cards['latest'].pk}/").status_code, 302
        )
        self.client.post(self.url, dict(self.data, revision=3, action="submit"))
        self.assertTrue(Submission.objects.last().retry)
        self.assertEqual(self.client.get("/").context["cards"][0]["latest"].score, 90)
        self.client.force_login(self.b)
        self.assertEqual(self.client.get(response.url).status_code, 404)
        self.assertEqual(self.client.get("/export/").json()["records"], [])

    def test_concurrent(self):
        self.client.post(self.url, dict(revision=0, q0_0="private"))
        self.assertEqual(self.client.post(self.url, dict(revision=0)).status_code, 409)
        self.assertEqual(
            self.client.post(self.url, dict(revision=1, action="submit")).status_code,
            400,
        )
        self.assertEqual(Draft.objects.get().answers["q0_0"], "private")
        self.client.force_login(self.b)
        self.assertNotContains(self.client.get(self.url), "private")
        self.assertEqual(
            Client(enforce_csrf_checks=True).post(self.url).status_code, 403
        )
        self.assertEqual(Client().get("/records/").status_code, 302)

    def envelope(self):
        row = dict(
            k=0,
            ids=indices(0),
            ans=self.ans,
            wrong=[],
            date="2026/5/2 15:45:00",
            score=100,
            retry=False,
        )
        raw = json.dumps(dict(history=[row], draft={"0": dict(ids=indices(0), ans={})}))
        return dict(key="math01.orbit.2", raw=raw, sha256=digest(raw))

    def test_transfer(self):
        data = self.envelope()
        file = SimpleUploadedFile("old.json", json.dumps(data).encode())
        self.assertContains(self.client.post("/transfer/", {"file": file}), "尚未写入")
        self.assertFalse(Backup.objects.exists())
        self.client.post(self.url, dict(revision=0, q0_0="keep"))
        for _ in range(2):
            response = self.client.post(
                "/transfer/", dict(envelope=json.dumps(data), confirm=data["sha256"])
            )
            self.assertEqual(response.status_code, 200)
        self.assertEqual(Submission.objects.count(), 1)
        self.assertEqual(Draft.objects.get().answers["q0_0"], "keep")
        url = f"/backup/{Backup.objects.get().pk}/"
        self.assertEqual(self.client.get(url).content.decode(), data["raw"])
        self.client.force_login(self.b)
        self.assertEqual(self.client.get(url).status_code, 404)

    def test_reject_tamper(self):
        data = self.envelope()
        data["raw"] = data["raw"].replace('"score": 100', '"score": 80')
        for _ in range(2):
            self.assertEqual(
                self.client.post(
                    "/transfer/",
                    dict(envelope=json.dumps(data), confirm=data["sha256"]),
                ).status_code,
                400,
            )
            data["sha256"] = digest(data["raw"])
        self.assertFalse(Backup.objects.exists())

    def test_recovery(self):
        self.client.logout()
        pw = secrets.token_hex(16)
        code = self.client.post(
            "/register/", dict(username="alias", password1=pw, password2=pw)
        ).context["code"]
        second = Client()
        new = secrets.token_hex(16)
        data = dict(code=code, new_password1=new, new_password2=new)
        self.assertContains(second.post("/recover/", data), "恢复码")
        self.assertContains(second.post("/recover/", data), "无效")
        self.assertEqual(self.client.get("/").status_code, 302)
        self.assertTrue(self.client.login(username="alias", password=new))

    def test_normalization(self):
        self.assertEqual(normalize("RM 1,234.00", 8, 0), "1234")
        self.assertEqual(normalize("（5 × 2）÷ 4", 13, 1), "(5*2)/4")

    def test_legacy_retry(self):
        data = self.envelope()
        source = json.loads(data["raw"])
        first = source["history"][0]
        first.update(wrong=[0], score=90)
        first["ans"]["0"] = ["wrong"]
        retry = dict(ids=[0], ans={"0": self.ans["0"]}, parent=0, retry=True)
        source["history"].append(
            dict(retry, k=0, wrong=[], score=None, date=first["date"])
        )
        source["draft"] = {}
        data["raw"] = json.dumps(source)
        data["sha256"] = digest(data["raw"])
        self.client.post(
            "/transfer/", dict(envelope=json.dumps(data), confirm=data["sha256"])
        )
        self.assertEqual(Submission.objects.last().parent, Submission.objects.first())

    def test_resources(self):
        if not BOOK:
            self.skipTest("授权资料未安装")
        for n in range(6):
            self.assertContains(self.client.get(f"/video/{n}/"), "video/mp4")
        for n in BOOK["pages"]:
            self.assertContains(self.client.get(f"/read/{n}/"), "image/png")
        self.assertContains(self.client.get("/practice/1/"), "q13_3")


class DatabaseConfigTests(TestCase):
    def test_preview_disclosure(self):
        from django.db import connection

        response = self.client.get("/login/")
        self.assertEqual(
            "记录保存在预览服务器" in response.content.decode(),
            connection.vendor == "sqlite",
        )

    def test_private_connection(self):
        from config.database import postgres

        cfg = postgres(
            "postgresql://learning_app.ref:example%40value@db.invalid:5432/postgres"
        )
        self.assertEqual(cfg["OPTIONS"]["sslmode"], "verify-full")
        self.assertEqual(cfg["PASSWORD"], "example@value")

    def test_bad_url_does_not_fall_back(self):
        from config.database import postgres
        from django.core.exceptions import ImproperlyConfigured

        for value in (
            "",
            "postgres://db.invalid/postgres",
            "postgres://u:x@db.invalid:6543/postgres",
            "postgres://u:x@db.invalid:5432/postgres?sslmode=disable",
        ):
            with self.assertRaises(ImproperlyConfigured):
                postgres(value)


class InstallTests(TestCase):
    def test_install_entry_and_private_offline_policy(self):
        response = self.client.get("/login/")
        self.assertContains(response, "添加到手机桌面")
        self.assertContains(response, 'crossorigin="use-credentials"')
        worker = self.client.get("/sw.js")
        self.assertEqual(worker.status_code, 200)
        self.assertEqual(worker["Content-Type"], "application/javascript")
        self.assertIn("no-store", worker["Cache-Control"])
        self.assertNotContains(worker, "caches.open")


class EncryptedSyncTests(TestCase):
    def setUp(self):
        self.cloud = override_settings(
            LEARNING_SYNC={
                "SYNC_ENCRYPT": secrets.token_hex(32),
                "SYNC_SOURCE": secrets.token_hex(16),
            }
        )
        self.cloud.enable()
        self.addCleanup(self.cloud.disable)
        self.student = User.objects.create_user("pupil")

    def test_failure_and_retry(self):
        from .cloud import try_flush
        from .models import CloudRecord

        with patch("study.cloud.exchange", side_effect=TimeoutError):
            self.assertFalse(try_flush(self.student.pk))
        entry = CloudRecord.objects.get()
        self.assertTrue(entry.pending)
        self.assertNotIn("pupil", entry.ciphertext)
        with patch(
            "study.cloud.exchange",
            return_value=[{"record": str(entry.record), "revision": entry.revision}],
        ):
            self.assertTrue(try_flush(self.student.pk))
        self.assertFalse(CloudRecord.objects.get().pending)

    def test_corruption_rejected(self):
        from .cloud import fetch
        from .models import CloudRecord
        from cryptography.exceptions import InvalidTag

        item = CloudRecord.objects.get()
        altered = dict(
            record=str(item.record),
            revision=item.revision + 1,
            ciphertext=item.ciphertext,
        )
        with patch("study.cloud.exchange", return_value=[altered]), self.assertRaises(
            InvalidTag
        ):
            list(fetch())

    def test_two_independent_submissions(self):
        from .models import CloudRecord
        from django.utils import timezone

        for value in [90, 100]:
            Submission.objects.create(
                user=self.student,
                chapter="whole-numbers",
                kind=0,
                submitted=timezone.now(),
                report=[],
                score=value,
            )
        self.assertEqual(
            CloudRecord.objects.filter(model="study.submission").count(), 2
        )

    def test_student_cannot_flush_another_queue(self):
        from .models import CloudRecord
        from .cloud import flush

        other = User.objects.create_user("other")

        def acknowledge(action, items):
            self.assertEqual(len(items), 1)
            return items

        with patch("study.cloud.exchange", side_effect=acknowledge):
            flush(self.student.pk)
        self.assertTrue(CloudRecord.objects.get(user=other).pending)
