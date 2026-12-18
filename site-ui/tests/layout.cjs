const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
 try{
 for(const [width,height] of [[360,760],[768,1024],[1366,850]]){
 const p=await browser.newPage({viewport:{width,height},isMobile:width<900})
 p.setDefaultTimeout(5000)
 p.on('pageerror',e=>{throw e})
 await p.addInitScript(()=>{
   let now=0;performance.now=()=>now
   window.advance=ms=>{now+=ms;document.dispatchEvent(new Event('visibilitychange'))}
 })
 await p.goto('http://127.0.0.1:3297/')
 const shot=async name=>{
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   if(process.env.SHOTS)await p.screenshot({path:'/tmp/'+name+width+'.png'})
 }
 await shot('home')
 assert.equal(await p.locator('.chapter-actions>details').count(),14)
 const chapters=await p.evaluate(()=>Array.from(document.querySelectorAll('.topic b'),b=>b.textContent))
 assert(!chapters.some(x=>x.includes('相关练习')),chapters.join(','))
 const ch=p.locator('#chapter-1')
 await ch.locator('.topics summary').click()
 await ch.locator('.topic button').first().click()
 await p.locator('#begin-practice').click()
 await p.locator('[data-value=A]').click()
 await p.evaluate(()=>advance(5000))
 await p.locator('#pause-practice').click()
 await p.evaluate(()=>advance(400000))
 await shot('pause')
 await p.locator('.break-screen button').click()
 assert.match(await p.locator('[role=timer]').textContent(),/0:05/)
 await p.evaluate(()=>advance(1495000))
 assert(await p.locator('.urgent').isVisible())
 assert.equal(await p.locator('#progressBar').evaluate(e=>e.value),1)
 await p.evaluate(()=>scrollTo(0,0))
 await shot('practice')
 await p.locator('header b').click()
 assert(await p.evaluate(()=>JSON.parse(localStorage['math101.orbit.2']).draft[0].answers[1]==='A'&&!localStorage['math01.orbit.2']))
 await ch.locator('.practice-start').first().click()
 await p.locator('#begin-practice').click()
 await p.locator('.choices button').first().click()
 assert.equal(await p.locator('#progressBar').evaluate(e=>e.value),1)
 await p.evaluate(()=>home())
 console.log(width,chapters.length,'topics, manual pause and separate chapter progress passed')
 if(width===360){
 const data=await p.evaluate(()=>{
   const actions=Array.from(document.querySelectorAll('.topic button')).map(b=>b.getAttribute('onclick')).filter(x=>x.includes('preparePaper'))
   for(const action of actions){
     const [n,k]=action.match(/\d+/g).map(Number)
     MathBook.preparePaper(n,k)
     if(!m.innerText.includes('三十分钟'))throw Error(action)
     document.getElementById('begin-practice').click()
     if(!m.querySelector('.choices,textarea'))throw Error(action)
   }
   return actions.length
 })
 console.log('Section practice entries',data)
 }
 await p.close()
 }
 }finally{await browser.close()}
})()
