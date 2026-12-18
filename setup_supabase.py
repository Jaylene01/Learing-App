"""Provision an empty development schema with an application-only login."""

import argparse
import os
import secrets
from getpass import getpass
from pathlib import Path

import psycopg
from psycopg import sql
from config.database import postgres


def provision(connection, password, *, initialized=False):
    with connection.transaction():
        if initialized:
            row = connection.execute("""
                SELECT NOT rolcanlogin AND NOT rolsuper AND NOT rolcreaterole
                       AND NOT rolcreatedb AND NOT rolbypassrls
                       AND NOT EXISTS (SELECT FROM pg_auth_members WHERE member=r.oid)
                       AND (SELECT count(*) FROM pg_tables WHERE schemaname='learning_app'
                            AND tableowner='learning_app' AND tablename NOT IN ('encrypted_records','study_cloudrecord'))=14
                       AND (SELECT count(*) FROM learning_app.django_migrations
                            WHERE app='study' AND name='0001_initial')=1
                FROM pg_roles r WHERE rolname='learning_app'
            """).fetchone()
            if not row or not row[0]:
                raise RuntimeError("数据库结构或角色状态不符，拒绝修改已有账号")
        else:
            connection.execute(Path("bootstrap.sql").read_text())
        # Only the SCRAM verifier goes to the server.
        verifier = connection.pgconn.encrypt_password(
            password.encode(), b"learning_app", b"scram-sha-256"
        )
        connection.execute(
            sql.SQL("ALTER ROLE learning_app LOGIN PASSWORD {}").format(
                sql.Literal(verifier.decode())
            )
        )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--initialized",
        action="store_true",
        help="只启用已预建的私有 schema 中尚未登录的角色",
    )
    args = parser.parse_args()
    target = Path(".env.supabase")
    if target.exists():
        raise SystemExit("已存在 .env.supabase，停止以保护已有配置")
    url = os.getenv("SUPABASE_SETUP_URL") or getpass(
        "开发项目的管理员 Session pooler URI（隐藏输入） "
    )
    config = postgres(url, os.getenv("SUPABASE_CA", "system"))
    account = config["USER"].split(".", 1)
    if account[0] != "postgres":
        raise SystemExit("仅接受开发项目 postgres 管理连接")
    host = config["HOST"]
    if not (host.endswith(".pooler.supabase.com") or host.endswith(".supabase.co")):
        raise SystemExit("请核对 Supabase 主机名")
    login = "learning_app" + ("." + account[1] if len(account) > 1 else "")
    password = secrets.token_urlsafe(36)
    with psycopg.connect(
        host=host,
        port=5432,
        user=config["USER"],
        password=config["PASSWORD"],
        dbname="postgres",
        autocommit=True,
        **config["OPTIONS"],
    ) as conn:
        with conn.transaction():
            provision(conn, password, initialized=args.initialized)
            with os.fdopen(
                os.open(target, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w"
            ) as file:
                file.write(
                    f"SUPABASE_DB_URL=postgresql://{login}:{password}@{host}:5432/postgres\n"
                )
    print("已生成 .env.supabase，尚未切换数据库。请通过密钥管理器加载后执行迁移。")


if __name__ == "__main__":
    main()
