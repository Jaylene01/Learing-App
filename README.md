# 初一学习 Learning App

Django 5.2，服务端模板、原生 JS、SQLite 和 WhiteNoise。第一章《完整数》开发版。没有默认账号。仅对同一服务和同一持久数据库同步，普通与加强练习各有一份进行中的草稿。

## 本机运行

Python 3.12，在仓库根目录运行。若已有 .env 请沿用，切勿覆盖密钥。

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
umask 077
test -f .env || python -c 'import secrets; print("DJANGO_SECRET_KEY="+secrets.token_hex(48))' > .env
# 在此放入授权资料，详见下一节
python manage.py migrate
python manage.py collectstatic --noinput
python manage.py test
gunicorn config.wsgi --bind 127.0.0.1:3000 --workers 2
```

访问 http://127.0.0.1:3000/ ，使用昵称注册并离线保存一次性恢复码。Windows 可用 python manage.py runserver --nostatic 127.0.0.1:3000 替代 Gunicorn。环境变量优先于 .env，文件使用不加引号的 KEY=value。密钥不得为空。更改静态资源后重新 collectstatic，替换教材后重启。

## 原站与资料边界

原站 https://j1-maths-whole-numbers.jaylenepang.chatgpt.site 第 6 版提交 b335ebe53be496f34c695ab5654abf4584692fac 只有 dist/index.html 与托管配置。未取得独立 PDF。题文、选项、标准答案、提示、讲解、6 段视频和 6 页图片及文字均来自该 HTML。提取器会校验文件 SHA-256，拒绝其他版本，且不运行原脚本。

- 私有完整包已经包含 private/chapter.json。公开仓库不分发教材。可复制该文件到相同位置，或运行 `python extract.py /path/to/dist/index.html` 从有权使用的原站源码生成。
- 无资料时可运行账号、空首页和模拟测试，教材测试会跳过。请勿将原始 HTML、教材、备份、数据库、测试账号或 .env 放进 Git。公开仓库使用模拟字段验证业务规则。
- 目前仅有一章。保留原按大题评分、子题全对才得分、百分比四舍五入。首次与最近按完整卷的交卷时间排序，同秒按入库顺序。订正保留答对项，独立记录且不另计分。每次完整批改直接展示答案和原讲解。原页为阅读模式，原站语音问答、原页直接填空和阅读/视频进度统计尚未移植。

## 存储与安全

结构见 study/models.py 与 study/migrations/0001_initial.py，执行 `python manage.py sqlmigrate study 0001` 可查看 SQL。

| 表 | 用途 |
| --- | --- |
| auth_user、django_session | Django 密码哈希与服务端会话 |
| study_recovery、study_throttle | 每人一枚随机恢复码的摘要、来源地址摘要的十分钟计数 |
| study_draft | 学生、章节、类型唯一，答案、草稿、订正来源、版本和更新时间 |
| study_submission | 新增式交卷记录，时间、分数、题文和完整批改快照，订正关联原卷，学生与旧记录标识联合去重 |
| study_backup | 学生与原始字符串摘要唯一，保留可下载原件 |

密码至少 12 位，恢复码重置后立即换发，旧会话失效。恢复码与密码均遗失时没有隐蔽重置通道。启用 CSRF、HttpOnly 会话、私有响应禁止缓存、按当前学生过滤。服务器按自身题库批改。草稿在输入停止约 450 毫秒后保存，离开和换设备前等待“已保存”。并发修改或重复提交返回 409，复制当前答案后刷新核对。没有离线队列。请在共用设备上退出账号。

开发环境不用于真实班级。单实例使用 SQLite IMMEDIATE 事务。多设备需访问同一 HTTPS 地址。正式上线需另行确认教材授权、学生隐私和留存策略、注册范围、托管地点及容量。使用持久加密卷，将 DB_PATH 指向该卷，限制文件权限，定期用 SQLite 在线 backup 接口做加密备份并演练恢复。仅将静态目录 public 暴露给 Web 服务器。设置 APP_HOST 为域名，在受信代理强制 HTTPS、HSTS 和请求体上限，拒绝直连应用端口，按真实客户端限流。当前应用按 REMOTE_ADDR 限制每十分钟 30 次认证提交，共用代理时需调整。执行 python manage.py check --deploy 复查部署设置。勿把开发预览当永久存储。

## 迁移与核对

1. 在原设备、原浏览器配置、原网址下打开原站。先记录两类交卷的次数、时间、分数及未完成情况。不要清除浏览数据、卸载或切换隐私窗口。新站登录无法跨域读取旧站。原站各版本使用 localStorage 键 math01.orbit.2，内容包含 history、draft、watch、read。
2. 检查 study/static/backup.js 内容。在原站顶层页面的开发者控制台运行该只读脚本。它只读取指定键，下载含 key、raw、sha256 的 JSON，独立抄下控制台的摘要。保留两份受保护副本。手机没有控制台时需在受信电脑上远程调试原页面，或另行授权在原站加入导出按钮。请勿将任何人的备份上传到 GitHub 或聊天。
3. 旧站没有账号标识。多人共用同一浏览器时先确认归属，混合数据不要整包导入。登录对应账号，在数据迁移选择 JSON，核对独立摘要、次数、时间、各题答案再确认。支持 2 MB 以内的原始字符串。识别马来西亚本地时间的年月日时分秒。格式异常、成绩或错题复算不符时整批拒绝，请保留原件排查。摘要用于发现意外损坏，无法证明旧站成绩真实。
4. 导入在事务内完成。完全相同的备份只处理一次，重叠历史按题型、时间、作答、订正状态和同样记录出现次数去重。已存在的非空草稿优先，冲突草稿和读页、观看信息仍保留在原件内。原站 watch/read 不会更新新站状态。
5. 下载“原始数据”后用 `sha256sum orbit-original.json` 对照最初摘要。逐次查看学习评价、订正与草稿，再从另一设备登录检查。个人记录下载包含新版记录和旧站原件，用于审计，不能直接作为旧站备份导入。任何时候均无需删除原站数据。回退时停止使用新站，保留两边副本，继续在原站操作。

## 验证

`python manage.py test` 覆盖恢复码、权限隔离、CSRF、版本冲突、复交、订正、批改、备份损坏、去重、原件回读与教材访问。浏览器测试另需 Node、Playwright 和 Chromium。安装 Node 依赖到项目外并设置 NODE_PATH，必要时设置 CHROMIUM 指向浏览器。在隔离的本机测试环境运行，切勿指向学生库。

```sh
export ENABLE_LEARNING_SYNC=0 DB_PATH="$PWD/smoke.sqlite3"
python manage.py migrate
gunicorn config.wsgi --bind 127.0.0.1:3234
# 另一个终端
node smoke.cjs
```

## 可选的 PostgreSQL 直连模式（当前预览未启用）

本应用使用 Django 登录和 Supabase PostgreSQL 存储，浏览器不持有数据库凭证。未配置 SUPABASE_DB_URL 时仍用 SQLite。配置错误时连接失败，不回退写入另一数据库。项目套餐和区域须在实际组织中核实。脚本不创建项目、变更套餐或发布站点。

1. 只使用已确认的空白开发项目，先核对 Free 套餐和数据库区域。选择 Connect → Session pooler，端口 5432。不要用 6543 事务池。连接 URI 中的密码需百分号编码。若服务器证书依赖专用根证书，将 SUPABASE_CA 环境变量设为可信 CA 文件路径，保留主机名校验。
2. 在受信终端运行 `python setup_supabase.py`，在隐藏提示中输入管理员 URI，或将其作为一次性密钥 SUPABASE_SETUP_URL 注入。不要粘贴到聊天或将 URI 放进命令行。脚本在事务里创建独立角色与同名私有 schema，已有同名对象时拒绝覆盖。生成随机密码，写入权限 0600 的 .env.supabase。数据库仅接收 SCRAM 校验信息。管理员凭证不写入应用。完成后移除一次性环境密钥。
3. 用密钥管理器将 .env.supabase 中的 SUPABASE_DB_URL 注入开发服务，先在单独进程执行 `python manage.py migrate --plan` 和 `python manage.py migrate`。不要在托管库运行 Django test。使用独立预览和虚构账号验证两设备同步、学生隔离、交卷和恢复。不要将 learning_app 加到 Data API 暴露列表。应用服务端按会话隔离用户，禁止客户端直连数据库。
4. 配置切换不会复制 SQLite 账号或旧浏览器记录。先保存原库，确认是否已有预览用户，再安排迁移核对。切换时暂停写入，保留两边快照，避免新旧数据库各自产生更新。若需回退，在保留云端新增数据后从服务环境移除 SUPABASE_DB_URL 并重启。原站浏览器数据按上面的专用导入步骤处理。

### 已由 Supabase 插件初始化的开发项目

新加坡开发项目已通过迁移 initialize_private_learning_app 创建私有表。database/initial_private_schema.sql 是该次迁移的审查副本，只含结构及迁移记录。不要在已初始化的项目重复执行。在全新开发库复现此方式时，使用单一事务执行该 SQL，随后按本节处理。不要同时执行 bootstrap.sql。

在可以连接目标数据库的受信服务器上，用 `python setup_supabase.py --initialized` 代替上文普通初始化命令。仅当角色尚未启用且结构符合预期时才创建登录凭证，拒绝覆盖已有账号。通过环境密钥加载生成的连接配置，执行 migrate 补齐 Django 内容类型和权限，再启动独立开发预览。只在完成应用层登录、跨设备续答、交卷和越权测试后切换预览数据库。

## 添加到手机桌面

在 HTTPS 登录页点「添加到手机桌面」。Android Chrome 也可从 ⋮ 菜单添加，iOS Safari 可从分享菜单添加。请使用普通浏览模式。私人预览依赖有效的访问权限及开发服务器，系统可能只提供桌面快捷方式。需要联网，断网时仅显示提示，Service Worker 不缓存作答、成绩或教材。安装不会迁移旧成绩。使用本机 3000 端口运行开发服务后，执行 `node install-test.cjs` 核对 Chromium 的安装条件及离线行为。

## 新加坡开发预览的加密同步

当前预览的 Django 进程在私人云环境运行。手机和电脑登录同一实例读取最新成绩。Django 以服务器端 SQLite 为主库，按账号、恢复码摘要、草稿、独立交卷、导入原件分别生成 AES-256-GCM 加密副本。版本与对象编号绑定到认证数据。Supabase Free 的 learning-sync-dev 函数校验网关 JWT 和 Django 的 Ed25519 签名，按固定语句存入私有 learning_app.encrypted_records。匿名和普通浏览器角色不能访问该表。没有启用 PostgreSQL 直接登录，现有直连模式的业务表不会自动填充。只允许一个应用实例作为写入源，不能用同一组配置同时运行两个独立主库。

每次保存或交卷后发送待同步记录，收据版本匹配才会清除待发标记。中断时保留本地队列。下次访问登录后的页面会重试，也可以运行 `python manage.py cloud_sync flush`。练习页面的“已保存”指预览服务器已收到，顶部提示说明是否已同步。开发阶段使用测试账号。免费额度和服务可用性受供应商政策限制。浏览器预览权限、休眠和手机桌面安装条件保持不变。

### 在单独的空开发环境复现

1. 使用空项目并确认仍是 Free。仅在新库按顺序以事务执行 database/initial_private_schema.sql 和 database/private_sync.sql。不要将 learning_app 暴露到 Data API。已有开发库无需重建。
2. 在受信服务器用独立随机数生成 32 字节 Ed25519 私钥和 32 字节 AES 密钥。将签名公钥的原始 32 字节做标准 Base64 编码，仅在部署副本中替换 supabase/functions/learning-sync-dev/index.ts 的 VERIFY_KEY_BASE64。保留平台 JWT 校验，使用函数自带的数据库连接。不要把私钥放进函数、浏览器、Git 或聊天。
3. 在项目根目录创建权限为 0600 的 .env.sync，按无引号 KEY=value 填入 SYNC_URL（函数 HTTPS 地址）、SYNC_GATEWAY（项目网关使用的 legacy anon JWT）、SYNC_SIGN（原始私钥十六进制）、SYNC_ENCRYPT（独立 AES 密钥十六进制）、SYNC_SOURCE（随机 UUID）。在 .env 设置 ENABLE_LEARNING_SYNC=1，不要设置 SUPABASE_DB_URL。安装依赖，执行 migrate、collectstatic 后启动。新环境应先确认账号库为空。启用开关不会主动导入既有学生。
4. 用独立的 DB_PATH 与随机 SYNC_TEST_SOURCE 做集成测试，避免写入真实记录集。Django test 默认不连接外部同步服务。正式使用前另行备份 .env.sync、.env 及主库到访问受限的加密存储，密钥与数据库分开保管。丢失密钥将无法恢复云端密文。代码下载包不包含这些文件。
5. 停写后用 `python manage.py cloud_sync verify` 解密并与本地逐条核对。灾难恢复时保留原库，使用相同密钥与来源 UUID，设置全新 DB_PATH 并运行 migrate，再运行 `python manage.py cloud_sync restore` 和 verify。只恢复到空库，不恢复登录会话。比对账号数、作答、交卷时间及版本后再切换。尚未收到回执的记录需从原主库恢复。原站浏览器数据仍需另行导出导入。
