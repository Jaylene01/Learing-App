// Never persist login pages, answers, media or grades in a service worker cache.
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.mode !== 'navigate' ||
      new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(fetch(request).catch(() => new Response(
    '<!doctype html><html lang="zh-Hans"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>初一学习</title><h2>暂时无法联网</h2>' +
    '<p>请恢复网络后刷新页面。未显示「已保存」的答案可能还没有上传。</p>' +
    '<a href="/">返回学习首页</a></html>',
    {status:503, headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}
  )));
});
