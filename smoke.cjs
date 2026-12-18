const {chromium}=require('playwright');
const {randomBytes}=require('crypto');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
  try {
    const url='http://127.0.0.1:3234';
    const page=await browser.newPage({viewport:{width:360,height:800}});
    page.setDefaultTimeout(20000);
    page.on('pageerror',e=>console.error(e.message));
    const fit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page.url());
    await page.goto(url+'/register/');
    await fit();
    const username=randomBytes(8).toString('hex'), password=randomBytes(18).toString('hex');
    await page.fill('#id_username',username);
    for(const n of [1,2])await page.fill('#id_password'+n,password);
    await page.click('button.primary');
    await page.click('a.primary');
    await fit();
    await page.getByText('未交卷').first().click();
    await page.check('input[name=q0_0][value=A]');
    await page.waitForFunction(()=>document.querySelector('[name=revision]').value==='1');
    const desktop=await browser.newPage();
    await desktop.goto(url);
    await desktop.fill('#id_username',username);
    await desktop.fill('#id_password',password);
    await desktop.click('button.primary');
    await desktop.click('a.soft');
    assert(await desktop.isChecked('[name=q0_0][value=A]'));
    await page.evaluate(()=>{
      for(const el of document.querySelectorAll('input[required]')){
        if(el.type==='radio') el.checked=el.value==='A';
        else el.value='0';
      }
    });
    await page.click('button.primary');
    await page.waitForURL('**/report/*/');
    await fit();
    for(const mark of ['✓','✗']) assert(await page.getByText(mark,{exact:true}).count());
    await desktop.goto(url+"/practice/0/");
    await desktop.evaluate(()=>{for (const e of document.querySelectorAll("input[required]")){if(e.type==="radio")e.checked=e.value==="B";else e.value="2"}});
    await desktop.click("button.primary");
    await desktop.waitForURL("**/report/*/");
    await page.goto(url+"/records/");
    assert.equal(await page.locator("a.entry").count(),2);
    await page.locator("a.entry").first().click();
    await page.click('a[href^="/video/"]');
    await page.waitForFunction(()=>document.querySelector('video').duration>=30);
    await fit();
    console.log('Mobile, desktop sync, grading and media passed');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
