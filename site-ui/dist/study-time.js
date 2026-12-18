// Only count foreground practice time. Do not require a notification permission.
const StudyTime=(()=>{
  const minutes=()=>30
  let active, audio
  function unlock(){
    try{
      if(window.AudioContext){
        audio??=new AudioContext()
        if(audio.state==='suspended'||audio.state==='interrupted')audio.resume().catch(()=>{})
      }
    }catch{}
  }
  function ring(count){
    try{navigator.vibrate?.(count===1?180:[180,140,180])}catch{}
    if(audio?.state!=='running')return
    for(let i=0;i<count;i++){
      const note=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime+i*.38
      note.frequency.value=i?880:660
      gain.gain.setValueAtTime(0,t)
      gain.gain.linearRampToValueAtTime(.1,t+.02)
      gain.gain.exponentialRampToValueAtTime(.0001,t+.31)
      note.connect(gain).connect(audio.destination)
      note.start(t);note.stop(t+.32)
    }
  }
  const clock=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')
  const summary=x=>Number.isFinite(x.elapsed)?' · 用时 '+clock(x.elapsed):''
  function tick(){
    if(!active||active.paused)return
    const a=active, now=performance.now(), d=a.draft
    if(a.last!==null)d.elapsed+=Math.max(0,now-a.last)
    a.last=document.hidden?null:now
    const left=a.limit-d.elapsed
    const stage=left<=0?2:left<=300000?1:0
    a.time.textContent='已用 '+clock(d.elapsed)+'　剩余 '+clock(Math.ceil(Math.max(0,left)/1000)*1000)
    a.bar.classList.toggle('urgent',stage>0)
    if(stage!==a.stage){
      a.stage=stage
      a.status.textContent=['','剩余时间不超过 5 分钟','建议时间已到，可以继续作答'][stage]
      if(stage>(d.bellStage||0)){
        d.bellStage=stage
        ring(stage)
        a.persist()
      }
    }
  }
  function end(){
    if(!active)return
    tick()
    const a=active
    active=null
    a.persist()
    a.cover.close()
    a.bar.remove()
  }
  function begin(draft,k,persist){
    end()
    unlock()
    draft.elapsed??=0
    if(draft.limitMinutes!==30){draft.bellStage=0;draft.limitMinutes=30}
    const bar=document.createElement('div')
    bar.className='study-clock'
    bar.innerHTML='<span role="timer"></span><strong role="status"></strong>'
    const [time,status]=bar.children
    document.getElementById('m').prepend(bar)
    const pause=document.createElement('button')
    pause.textContent='暂停'
    pause.id='pause-practice'
    bar.insertBefore(pause,status)
    const cover=document.createElement('dialog')
    cover.className='break-screen'
    cover.innerHTML='<h2>练习已暂停</h2><p></p><button class="primary">继续作答</button>'
    bar.append(cover)
    const session=active={draft,bar,time,status,persist,limit:minutes(k)*60000,last:null,cover}
    pause.onclick=()=>{
      tick()
      session.paused=true
      session.last=null
      stop()
      const ok=persist()
      cover.querySelector('p').textContent=time.textContent+(ok?' · 进度已保存':' · 暂未保存，请勿关闭')
      cover.showModal()
    }
    cover.oncancel=e=>e.preventDefault()
    cover.querySelector('button').onclick=()=>{
      cover.close()
      session.paused=false
      tick()
    }
    tick()
  }
  setInterval(tick,500)
  document.addEventListener('click',()=>{if(active)unlock()},{capture:true})
  document.addEventListener('visibilitychange',()=>{tick();if(document.hidden)active?.persist()})
  window.addEventListener('pagehide',()=>{tick();if(active){active.last=null;active.persist()}})
  window.addEventListener('pageshow',tick)
  function ready(title,k,count,draft,proceed,back=home){
    end()
    const message='请在三十分钟内完成。'
    const resume=draft&&('elapsed' in draft||Object.keys(draft.answers||draft.ans||{}).length)
    page('<section class="math-sheet"><small>'+esc(title)+'</small><h2>'+types[k]+(draft?.retry?' · 错题订正':'')+' · '+count+' 题</h2>'+
      '<h3>'+message+'</h3><p>按下按钮后开始计时。剩余 5 分钟响一声，时间到响两声。超时仍可继续作答。</p>'+
      (resume?'<p>进度已保留 · 已用 '+clock(draft.elapsed||0)+'</p>':'')+
      '<button class="primary" id="begin-practice">'+(resume?'继续作答':'开始作答')+'</button><button id="read-rule">↻ 重播说明</button></section>')
    nav.innerHTML='<button id="return-book">← 数学目录</button>'
    document.getElementById('return-book').onclick=back
    document.getElementById('read-rule').onclick=()=>say(message)
    document.getElementById('begin-practice').onclick=()=>{unlock();proceed()}
    say(message)
  }
  return {begin,end,summary,minutes,ready}
})()
