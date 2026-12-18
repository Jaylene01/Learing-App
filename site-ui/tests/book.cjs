const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
 try{
 const p=await browser.newPage({viewport:{width:360,height:780}})
 p.on('pageerror',e=>{console.error(e);process.exitCode=1})
 await p.goto('http://127.0.0.1:3297/')
 assert.equal(await p.locator('.chapter-actions').count(),14)
 await p.evaluate(()=>document.querySelector('#chapter-2 details').open=true);await p.locator('#chapter-2 .unfinished').first().click()
 await p.locator('#begin-practice').click()
 await p.locator('[data-value=D]').click()
 await p.reload()
 await p.evaluate(()=>document.querySelector('#chapter-2 details').open=true);await p.locator('#chapter-2 .unfinished').first().click()
 await p.locator('#begin-practice').click()
 assert.equal(await p.locator('[data-value][aria-pressed=true]').first().getAttribute('data-value'),'D')
 const count=await p.evaluate(()=>{
 home()
 const click=s=>document.querySelector(s).click()
 let total=0,figures=0
 for(let n=2;n<=14;n++)for(let k=0;k<2;k++){
 const card='#chapter-'+n+' .practice-actions:nth-child('+(k+1)+') '
 for(let pass=0;pass<2;pass++){
 click(card+'.practice-start')
 if(!m.innerText.includes('请在三十分钟内完成')||m.querySelector('.study-clock,textarea,[data-value]'))throw Error('gate')
 click('#begin-practice')
 while(true){
 if(document.querySelector('main textarea')){
 const t=document.querySelector('main textarea');t.value='<img> '+pass;t.dispatchEvent(new Event('input'))
 }else click('[data-value=D]')
 if(document.documentElement.scrollWidth>innerWidth)throw Error('overflow '+n)
 const next=[...m.querySelectorAll('button')].find(b=>b.innerText==='下一题')
 if(pass===0)figures+=m.querySelectorAll("figure svg").length
 if(!next)break
 next.click()
 }
 click('#math-submit')
 if(pass===0)total+=m.querySelectorAll('article').length
 while(m.querySelector('[data-check]'))click('[data-check]')
 if(m.querySelector('img'))throw Error('escaped text')
 home()
 }
 for(let i=0;i<2;i++){
 document.querySelectorAll(card+'.score-link')[i].click()
 if(!m.innerText.includes('<img> '+i))throw Error('history '+n)
 home()
 }
 }
 if(figures!==7)throw Error("figure count "+figures)
 return total
 })
 assert.equal(count,182);console.log(count)
 }finally{await browser.close()}
})()
