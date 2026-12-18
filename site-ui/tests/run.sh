set -eu
python -m http.server 3297 --bind 127.0.0.1 --directory dist > install-site.log 2>&1 &
pid=$!
trap 'kill "$pid"' EXIT
sleep 0.6
node tests/first.cjs
node tests/timer.cjs
node tests/book.cjs
node tests/layout.cjs
node tests/install.cjs
