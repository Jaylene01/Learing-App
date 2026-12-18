# 数学学习页面

此目录保存正式站的界面更新和测试。根目录是另一套 Django 开发版。此版本在本机浏览器保存练习记录。

准备授权的 Sites 第 12 版源文件（提交 9f84aa614d01b937e58fa73f79608cce2f0ebff7）。在该版本的独立工作目录中执行以下命令。UI 指向本目录绝对路径。原始教材、图标和学生资料不放入公开仓库。

```sh
git apply --unidiff-zero "$UI/ui.patch"
cp "$UI"/dist/* dist/
cp -R "$UI"/tests/. tests/
npm install --no-save playwright
bash tests/run.sh
python3 -m http.server 3297 --bind 127.0.0.1 --directory dist
```

测试需要 Python、Node.js 和 /usr/bin/chromium。练习入口为 http://127.0.0.1:3297/ 。

分节按知识点选取整章原题。编号 1–10 对应普通练习，11–14 对应加强练习的第 1–4 题。部分题目跨节。分节有独立记录，选择题自动批改，其余题目对照原书自评。

database/practice_catalog.sql 在私有库保存目录、题号及计时设置，供后续服务端接入。此步骤不迁移学生答案。
