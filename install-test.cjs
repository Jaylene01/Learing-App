const {chromium} = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launchPersistentContext('', {viewport:{width:360,height:780},isMobile:true,executablePath:process.env.CHROMIUM || '/usr/bin/chromium'});
  try {
    const page = await browser.newPage();
    const client = await page.context().newCDPSession(page);
    await client.send('Page.enable');
    page.setDefaultTimeout(7000);
    await page.goto('http://127.0.0.1:3000/login/');
    await page.waitForSelector('#install-app');
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
    await page.reload();
    await page.waitForFunction(()=>navigator.serviceWorker.controller !== null);
    const manifest = await client.send('Page.getAppManifest');
    assert.deepEqual(manifest.errors, []);
    assert.equal(JSON.parse(manifest.data).display,'standalone');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    const {installabilityErrors} = await client.send('Page.getInstallabilityErrors');
    assert.deepEqual(installabilityErrors, []);
    await page.context().setOffline(true);
    await page.goto('http://127.0.0.1:3000/records/');
    assert(await page.getByText('暂时无法联网').isVisible());
    assert.deepEqual(await page.evaluate(()=>caches.keys()), []);
    console.log('Manifest, installability, mobile layout, offline fallback passed');
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
