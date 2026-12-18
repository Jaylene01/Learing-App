const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium'});
 try{
 const p=await b.newPage({viewport:{width:360,height:780}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4000);
 await p.goto('http://127.0.0.1:3297/');
 const box=k=>p.locator('.practice-actions').nth(k);
 const back=()=>p.locator('header b').click();
 const click=async(k,sel)=>{
 await box(k).locator(sel).first().click()
 if(sel!=='.score-link'){
 assert.equal(await p.locator('.study-clock').count(),0)
 await p.locator('#begin-practice').click()
 }
 };
 const state=()=>p.evaluate(()=>[kind,idx,run.retry]);
 const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await fit();assert.equal(await p.locator('.chapter-actions').first().locator('.unfinished').count(),2);
 await click(0,'.practice-start');assert.deepEqual(await state(),[0,0,false]);
 await p.evaluate(()=>{storeAnswer(0,0,'A');show(2)});await p.reload();
 await click(0,'.unfinished');assert.deepEqual(await state(),[0,2,false]);
 await back();await click(1,'.unfinished');assert.deepEqual(await state(),[1,10,false]);
 await back();await click(1,'.practice-start');assert.deepEqual(await state(),[1,10,false]);
 const gradeMock=async bad=>p.evaluate(bad=>{for(const i of run.ids)run.ans[i]=keys[i].slice();if(bad)run.ans[run.ids[0]][0]='X';grade()},bad);
 await gradeMock(false);await back();await click(0,'.practice-start');await gradeMock(true);await back();
 await click(0,'.unfinished');assert.deepEqual(await state(),[0,0,true]);
 await p.evaluate(()=>storeAnswer(0,0,'C'));await back();await click(0,'.practice-start');assert.deepEqual(await state(),[0,0,false]);
 await p.evaluate(()=>show(4));await back();await p.reload();await box(0).getByText(/错题订正/).click();await p.locator("#begin-practice").click();
 assert.equal(await p.evaluate(()=>run.ans[0][0]),'C');await gradeMock(false);
 await back();await click(0,'.unfinished');assert.deepEqual(await state(),[0,4,false]);await gradeMock(false);await back();await fit();
 await click(0,'.score-link');assert.equal(await p.evaluate(()=>record.score),90);
 await back();await box(0).locator('.score-link small').last().click();assert.equal(await p.evaluate(()=>record===S.history[3]),true);
 await back();await click(1,'.score-link');assert.equal(await p.evaluate(()=>record===S.history[0]),true);
 await back();await p.locator('.chapter-actions').first().getByText('学习评价').click();assert(await p.getByText('交卷记录').isVisible());
 assert.equal(await p.evaluate(()=>S.history.length),4);
 await back();await p.setViewportSize({width:768,height:1024});await fit();assert.deepEqual(errors,[]);
 console.log('Phone and tablet actions, resume, separate corrections, first/latest, dates and history passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
