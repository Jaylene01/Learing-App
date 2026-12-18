const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
 try{
 const p=await b.newPage({viewport:{width:360,height:780}})
 p.on('pageerror',e=>{throw e})
 await p.addInitScript(()=>{
   let time=0
   performance.now=()=>time
   window.forward=ms=>{time+=ms;document.dispatchEvent(new Event('visibilitychange'))}
   localStorage.setItem('math.muted','1')
   window.notes=0
   window.spoken=[];speechSynthesis.speak=u=>{spoken.push(u.text);u.onstart();u.onend()}
   window.buzz=[];navigator.vibrate=pattern=>{buzz.push(pattern);return true}
   const start=OscillatorNode.prototype.start
   OscillatorNode.prototype.start=function(...args){window.notes++;return start.apply(this,args)}
 })
 await p.goto('http://127.0.0.1:3297/')
 const labels=await p.locator('.practice-start span').allTextContents()
 assert.equal(labels.length,28)
 labels.forEach((label,i)=>assert.equal(label,i%2?'4 题 · 30 分钟 →':'10 题 · 30 分钟 →'))
 await p.evaluate(()=>document.querySelector('#chapter-2 details').open=true);await p.locator('#chapter-2 .practice-start').first().click()
 assert.deepEqual(await p.evaluate(()=>spoken),['请在三十分钟内完成。'])
 const advance=ms=>p.evaluate(ms=>forward(ms),ms)
 const read=()=>p.locator('.study-clock').innerText()
 await advance(60000)
 assert.equal(await p.locator('.study-clock').count(),0)
 assert.equal(await p.evaluate(()=>localStorage.getItem('math02.orbit.2')),null)
 await p.getByRole('button',{name:'开始作答'}).click()
 await advance(1500000)
 assert.match(await read(),/剩余/)
 assert.equal(await p.evaluate(()=>notes),1)
 await p.locator('[data-value=D]').click()
 await p.locator('header b').click()
 await advance(500000)
 await p.evaluate(()=>document.querySelector('#chapter-2 details').open=true);await p.locator('#chapter-2 .unfinished').first().click()
 await advance(60000)
 await p.getByRole('button',{name:'继续作答'}).click()
 assert.match(await read(),/25:00/)
 await advance(300001)
 assert.match(await read(),/可以继续/)
 assert.equal(await p.evaluate(()=>notes),3)
 assert.deepEqual(await p.evaluate(()=>buzz),[180,[180,140,180]])
 await p.reload()
 await p.evaluate(()=>document.querySelector('#chapter-2 details').open=true);await p.locator('#chapter-2 .unfinished').first().click()
 await advance(60000)
 await p.getByRole('button',{name:'继续作答'}).click()
 assert.match(await read(),/30:00/)
 assert.equal(await p.evaluate(()=>notes),0)
 assert.equal(await p.locator('.study-clock [aria-pressed]').count(),0)
 await p.evaluate(()=>MathBook.start(2,1))
 await advance(1200000)
 assert.equal(await p.evaluate(()=>notes),0)
 assert.match(await read(),/剩余 10:00/)
 await advance(300000)
 assert.equal(await p.evaluate(()=>notes),1)
 await advance(300000)
 assert.match(await read(),/可以继续/)
 assert.equal(await p.evaluate(()=>notes),3)
 await p.evaluate(()=>{home();quiz(0);document.getElementById('begin-practice').click();forward(12300);for(const i of run.ids)run.ans[i]=keys[i].slice();grade()})
 assert.equal(await p.evaluate(()=>S.history[0].elapsed),12300)
 const checks=await p.evaluate(()=>{
   const text=(n,k,i)=>{MathBook.start(n,k,i-1);return m.innerText}
   return [text(4,0,9),text(4,1,1),text(4,1,2),text(13,0,5),text(13,0,10),text(2,0,3),text(10,0,7)]
 })
 for(const [i,part] of ['(2/3 − 1/4)','(2 + 3)/(3 + 4)','1/(9 × 10)','3x + 2y','RM1 240','2^3 × 3^2','(2x − 1)/3'].entries())assert(checks[i].includes(part),checks[i])
 console.log('Timer, bell counts despite legacy mute, pause, reload, grade duration and typesetting passed')
 }finally{await b.close()}
})()
