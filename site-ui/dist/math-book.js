// Use the embedded textbook only. Keep printed question numbers.
const MathBook = (() => {
  const chapters = (from,to) => corpus.slice(from,to).join('\n').split(/^第\d+章[^\n]*\n/m)
  const sets = [chapters(5,51),chapters(71,77)]
  const solutions = [chapters(51,71),chapters(77,90)]
  // Labels follow the relationships and coordinates stated in the book's solutions.
  function diagram(code){
    const label=(x,y,s)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle">'+s+'</text>'
    const line=d=>'<path d="'+d+'" fill="none" stroke="currentColor" stroke-width="2"/>'
    let body='',desc=''
    if(['12.4','12.9','12.10','12.14'].includes(code)){
      desc='截线 c 与 a、b 相交。上下交点的角分别按左上、右上、左下、右下排序。'
      body=line('M26 60H286 M26 160H286 M93 8L225 228')+label(294,55,'a')+label(294,155,'b')+label(236,221,'c')
      for(let i=0;i<8;i++)body+=label(124+60*(i>>2)+(i%2?25:-25),(i<4?60:160)+(i%4<2?-9:23),i+1)
    }else if(code==='12.8'){
      desc='AB 水平，OE 垂直向上，OC 在 OE 与 OB 之间。'
      body=line('M24 120H296 M160 120V20 M99 210L221 30 M146 120V106H160 M160 75A45 45 0 0 1 185 83')+
        label(20,112,'A')+label(296,112,'B')+label(146,141,'O')+label(148,25,'E')+label(234,32,'C')+label(88,223,'D')+label(181,60,'34°')
    }else if(code==='12.11'){
      desc='AB 与 CD 平行，A、C 分别向右下和右上连接 E。'
      body=line('M44 32H296 M98 190H296 M44 32L188 133L135 190')+
        label(42,24,'A')+label(290,24,'B')+label(135,212,'C')+label(290,212,'D')+label(204,139,'E')+label(117,59,'35°')+label(193,177,'47°')
    }else if(code==='14.5'){
      desc='平面直角坐标系，每格一单位。'
      for(let i=20;i<=220;i+=20)body+='<path stroke="#c5d3e2" d="M60 '+i+'h200 M'+(i+40)+' 20v200"/>'
      body+=line('M54 120H270l-7 -4m7 4l-7 4 M160 224V10l-4 7m4 -7l4 7')+label(282,124,'x')+label(176,17,'y')+label(148,137,'O')
      for(const i of [-4,-2,2,4])body+=label(160+i*20,138,i)+label(144,125-i*20,i)
      for(const [s,x,y] of [['P',4,1],['Q',-3,2],['R',-2,-4],['S',0,-3]]){
        const cx=160+x*20, cy=120-y*20
        body+='<circle fill="#b5253a" cx="'+cx+'" cy="'+cy+'" r="4"/>'+label(cx+12,cy-5,s)
      }
    }else return ''
    return '<figure style="margin:0"><svg style="display:block;width:100%;max-width:380px;font-size:16px;fill:currentColor" viewBox="0 0 320 240" role="img" aria-label="'+desc+'">'+body+'</svg><figcaption>依据原书解答重绘'+(code==='14.5'?'':' · 示意图不按比例')+'</figcaption></figure>'
  }
  function question(code,q){
    if(code==='4.9')return '化简繁分数：\n(2/3 − 1/4) ÷ (1 1/6 + 1/2)'
    if(code==='4.11')return q.replace('2 + 3\n3 + 4','(2 + 3)/(3 + 4)')
    if(code==='4.12')return q.replace(/1\n(\d × \d+)/g,'1/($1)')
    if(code==='14.5')return q.split('\nx\n')[0]+'\n（每一格 = 1 单位）'
    if(code.startsWith('12.'))return q.replace(/\na\nb\nc\n1\n2\n3\n4\n5\n6\n7\n8\n/,'\n').split('\nA\nB\n')[0]
    return q
  }
  function format(n,s,id) {
    if(n===4)s=s.replace('7 − 2 + 4\n9','(7 − 2 + 4)/9').replace(')2 =',')² =')
    if(n===8&&[2,3,11,13,14].includes(id))s=s.replace(/\b2([0-9])\b/g,'2^$1')
    if(n===13)s=s.replace(/RM1\n240/g,'RM1 240')
    if(n===5)s=s.replace('27\n16 个','27。\n16 个').replace('3 × 25\n40 × 25','(3 × 25)/(40 × 25)')
    if(n===8&&id!==1)s=s.replace(/\b(132|310|262|10)8\b/g,'$1₈')
    if(n===10)s=s.replace(/(\d+ [−+] \d)\n([2345])(?=\s|$)/g,'($1)/$2')
    if(n===2) s=s.replace(/(?<=[=×→.] )([235])([23])(?= ×| =|[，。　\n]|$)/g,'$1^$2')
    if(n===3) s=s.replace(/([)\]])([23])/g,'$1^$2').replace(/− 32 =/g,'− 3^2 =').replace(/−32/g,'−3^2').replace(/^32 = 9/gm,'3^2 = 9')
    if(n===8) s=s.replace(/\b([01]+)2\b/g,'$1₂').replace(/\b6258\b/g,'625₈').replace(/2n − 1/g,'2^n − 1')
    if(n>=9) s=s.replace(/([ax])2\b/g,'$1²')
    if(n===5) s=s.replace(/× 10(−?\d)\b/g,'× 10^$1')
    if([4,5,7].includes(n)||n===10&&[7,8,10,11].includes(id)||n===11&&[5,10].includes(id)||n===13&&id===8) s=s.replace(/([2]?x [−+] \d)\n(\d)/g,'($1)/$2').replace(/([xy]|\d+)\n(\d+)(?![\d.xyt(])/g,'$1/$2').replace(/\)2 ×/g,')² ×')
    return s.trim()
  }
  const book = new Map()
  function items(text,count) {
    const parts=text.split(/^(\d+)\.\s+/m)
    if(parts.length!==count*2+1) throw Error('题数不符')
    return Array.from({length:count},(_,i)=>{
      if(+parts[2*i+1]!==i+1) throw Error('题号不符')
      return parts[2*i+2].trim()
    })
  }
  for(const match of corpus[2].matchAll(/^第(\d+)章\s+([^\n]+)\n(\d+)/gm)) {
    const n=+match[1]
    if(n<2||n>14||+match[3]>=51) continue
    const chapter={title:'第'+n+'章　'+match[2],page:+match[3],papers:[]}
    for(const k of [0,1]){
      const count=k?4:10
      const questions=items(sets[k][n].split('三、练习').at(-1),count)
      const answers=items(solutions[k][n],count)
      const paper={rows:[]}
      questions.forEach((q,i)=>{
        const id=i+1, a=answers[i], short=a.split('答：').at(-1).trim()
        const code=n+'.'+(id+k*10)
        const choice=!k&&id<=4
        if(choice&&!/^[A-D]/.test(short)) throw Error('选项未核实')
        paper.rows.push({id,q:format(n,question(code,q),id+k*10),figure:diagram(code),a:format(n,a,id+k*10),key:choice?short[0]:format(n,short,id+k*10),choice})
      })
      chapter.papers.push(paper)
    }
    book.set(n,chapter)
  }
  // Printed numbers 1–10 are ordinary exercises, 11–14 mean extended 1–4.
  // These topic groupings are editorial. Never write them into chapter history.
  const groups=[
    [],[[1,2,5],[3,6,8,11,14],[4,7,13],[9,10,12]],
    [[6,13],[5,8],[1,5,6,13],[3,7],[8,11,14],[4,8,10,14],[10,11,14],[2,9,12]],
    [[1,2,4,5,10,14],[4,6,9,10,13],[3,7,11],[8,12]],
    [[1,5],[4,5],[2,3],[6,11,12],[7,11],[8,11],[9],[10,13,14]],
    [[1,7],[5,6,9,12],[4,8,11],[2,3,8,13],[10,13,14]],
    [[1,5,7,12],[4,6,12,13],[9,12,14],[2,3,8,10,11,14]],
    [[1,2,3,5,6],[4,7,8,9,10,11,12,13,14]],
    [[2,3,5,6],[2,3,5,6,10,11,12,13],[4,7,8,14],[1,9,10,13,14]],
    [[1,9,10,11,14],[3,8,9,13],[2,5],[6,7],[6,7,12,13],[4,10,14]],
    [[1,2,3,4,5,6,7,8,11],[9,10,12,13,14]],
    [[1,2,3,5,6,7,11,14],[8,9,13],[4,10,12]],
    [[1],[1],[2,5,13],[2,3,5,6,12],[4,8,11],[7,8],[9,11,14],[4,10,14]],
    [[1,2,3,4],[5,7,8],[6,7,11],[9,10,12,13,14]],
    [[1,2,5,6,10,11],[3,7,11],[4,8,12,13,14],[9,12,14]]
  ]
  const chapterList=Array.from(book)
  const sections=new Map()
  for(let n=1;n<=14;n++){
    const titles=sets[0][n].split('三、练习')[0].split('\n')
    const papers=n===1?[0,1].map(k=>({rows:full(k).map((i,j)=>({
      id:j+1,q:Q[i],a:A[i],choice:i<4,figure:'',key:i<4?A[i].split('答：').at(-1).trim()[0]:A[i].split('答：').at(-1).trim()
    }))})):book.get(n).papers
    sections.set(n,groups[n].map((refs,j)=>{
      const id=n*100+j+1, prefix=n+'.'+(j+1)+' '
      const title=titles.find(t=>t.startsWith(prefix))||prefix+'相关练习'
      book.set(id,{title,parent:n,papers:papers.map((p,k)=>({rows:p.rows.filter(r=>refs.includes(r.id+k*10))}))})
      return id
    }))
  }
  function topicsFor(n){
    return '<details class="topics"><summary>分节练习 · '+sections.get(n).length+' 节</summary><small>按知识点选取本章相关原题，部分题目跨节。分节记录单独保存。</small>'+
      sections.get(n).map(id=>{
        const s=read(id), ch=book.get(id)
        return '<div class="topic"><b>'+esc(ch.title)+'</b><div>'+ch.papers.map((p,k)=>p.rows.length?
          button((s.draft[k]?'继续 · ':'')+types[k]+' '+p.rows.length+' 题','preparePaper('+id+','+k+')'):'').join('')+
          (s.history.length?button('记录 '+s.history.length,'history('+id+')'):'')+'</div></div>'
      }).join('')+'</details>'
  }
  let selected=1
  function fold(){
    document.querySelectorAll('.chapter-actions').forEach((card,i)=>{
      const n=i+1
      const title=card.querySelector('.row b')
      const details=document.createElement('details')
      details.open=n===selected
      details.innerHTML='<summary>'+esc(title.textContent)+'</summary>'
      title.remove()
      details.append(...card.children)
      details.insertAdjacentHTML('beforeend',topicsFor(n))
      card.append(details)
      details.addEventListener('toggle',()=>{if(details.open&&details.isConnected)selected=n})
    })
  }
  function progress(done,total){
    return '<div class="meter"><span id="done-count">已答 '+done+' 题 · 剩余 '+(total-done)+' 题</span><progress aria-label="答题进度" id="progressBar" max="'+total+'" value="'+done+'"></progress></div>'
  }
  function update(done,total){
    document.getElementById('done-count').textContent='已答 '+done+' 题 · 剩余 '+(total-done)+' 题'
    document.getElementById('progressBar').value=done
  }
  function questionBody(row,value){
    if(!row.choice)return '<p>'+esc(row.q)+'</p>'+row.figure
    const parts=row.q.split(/(?:^|\s+)[ABCD]\.\s*/u)
    const split=parts.length===5
    return '<p>'+esc(split?parts[0]:row.q)+'</p>'+row.figure+'<div class="choices">'+[...'ABCD'].map((v,i)=>
      '<button data-value="'+v+'" aria-pressed="'+(v===value)+'"><b>'+v+'</b>'+esc(split?parts[i+1]:v)+'</button>').join('')+'</div>'
  }
  const storage=n=>'math'+String(n).padStart(2,'0')+'.orbit.2'
  function read(n){
    let raw
    try{raw=localStorage.getItem(storage(n))}catch{return {draft:{},history:[]}}
    return raw?JSON.parse(raw):{draft:{},history:[]}
  }
  function write(n,state){
    try{
      const version=state.version||0
      if((read(n).version||0)!==version){alert('另一页面已更新进度，请返回目录重新打开。');return false}
      localStorage.setItem(storage(n),JSON.stringify({...state,version:version+1}))
      state.version=version+1
      return true
    }
    catch{alert('保存失败，请留在此页并检查浏览器储存空间。');return false}
  }
  const button=(text,action,css)=>btn(text,'MathBook.'+action,css)
  function cards(){
    return Array.from(chapterList,([n,ch])=>{
      const state=read(n)
      return '<article id="chapter-'+n+'" class="chapter-actions"><div class="row"><b>'+esc(ch.title)+'</b>'+
        button('学习评价','history('+n+')')+'</div><div class="chapter-pair">'+types.map((t,k)=>{
          const d=state.draft[k], p=ch.papers[k]
          const ids=state.history.map((x,i)=>x.k===k&&!x.retry?i:-1).filter(i=>i>=0)
          const open='preparePaper('+n+','+k+')'
          function link(label,i){
            const x=state.history[i]
            return button('<span>'+label+'</span><strong>'+score(x)+'</strong><small>'+esc(x.date)+StudyTime.summary(x)+'</small>','review('+n+','+i+')','score-link')
          }
          return '<div class="practice-actions">'+button('<b>'+t+'</b><span>'+p.rows.length+' 题 · '+StudyTime.minutes(k)+' 分钟 →</span>',open,'practice-start')+
            (!ids.length||d?button('未交卷 · '+(d?'继续第 '+p.rows[d.at].id+' 题':'开始作答'),open,'unfinished'):'')+
            (ids.length?'<div class="score-links">'+link('首次成绩',ids[0])+link('最近成绩',ids.at(-1))+'</div>':'')+'</div>'
        }).join('')+'</div></article>'
    }).join('')
  }
  const score=x=>x.marks.includes(null)?'待核对':Math.round(x.marks.filter(Boolean).length*100/x.marks.length)+'%'
  function jump(pg){
    for(const [n,ch] of chapterList) if(ch.page===pg){document.querySelector("#chapter-"+n+" details").open=true;document.getElementById('chapter-'+n).scrollIntoView();return true}
    return false
  }
  function show(n,title,body){
    page('<section class="math-sheet"><small>'+esc(book.get(n).title)+'</small><h2>'+title+'</h2>'+body+'</section>')
    nav.innerHTML=button('← 数学目录','back('+n+')')+types.map((t,k)=>book.get(n).papers[k].rows.length?button(t,'preparePaper('+n+','+k+')'):'').join('')+button('学习评价','history('+n+')')
  }
  function back(n){
    selected=book.get(n).parent||n
    home()
    const card=document.getElementById('chapter-'+selected)
    if(n>100)card.querySelector('.topics').open=true
    card.scrollIntoView()
  }
  function preparePaper(n,k){
    StudyTime.end()
    const ch=book.get(n)
    StudyTime.ready(ch.title,k,ch.papers[k].rows.length,read(n).draft[k],()=>start(n,k),()=>back(n))
  }
  function start(n,k,at){
    StudyTime.end()
    const state=read(n), rows=book.get(n).papers[k].rows
    const d=state.draft[k]??={at:0,answers:{}}
    d.at=at??d.at
    const row=rows[d.at], value=d.answers[row.id]||''
    write(n,state)
    const move=i=> 'start('+[n,k,i]+')'
    show(n,types[k]+' · '+(n>100?'原书':'')+'第 '+row.id+' 题',
      progress(rows.filter(r=>d.answers[r.id]?.trim()).length,rows.length)+
      '<small>'+(row.choice?'选择题 · 自动批改':'解答题 · 交卷后对照原解答自评')+'</small>'+questionBody(row,value)+
      (row.choice?'':
      '<textarea aria-label="我的答案" rows="4" placeholder="分题请注明 (a)、(b) 等">'+esc(value)+'</textarea>')+
      '<div role="status" id="math-save">进度保存在此浏览器</div>'+
      (d.at?button('上一题',move(d.at-1)):'')+(d.at+1<rows.length?button('下一题',move(d.at+1),'primary'):'')+
      '<button id="math-submit">交卷批改</button>')
    StudyTime.begin(d,k,()=>write(n,state))
    function answer(v){
      d.answers[row.id]=v
      update(rows.filter(r=>d.answers[r.id]?.trim()).length,rows.length)
      document.getElementById('math-save').textContent=write(n,state)?'已保存 · 已答 '+rows.filter(r=>d.answers[r.id]?.trim()).length+' / '+rows.length:'保存失败'
    }
    m.querySelectorAll('[data-value]').forEach(b=>b.onclick=()=>{answer(b.dataset.value);start(n,k)})
    const input=m.querySelector('textarea')
    if(input)input.oninput=()=>answer(input.value)
    document.getElementById('math-submit').onclick=()=>{
      const missing=rows.findIndex(r=>!d.answers[r.id]?.trim())
      if(missing>=0){start(n,k,missing);document.getElementById('math-save').textContent='请先完成这题';return}
      StudyTime.end()
      const marks=rows.map(r=>r.choice?d.answers[r.id]===r.key:null)
      state.history.push({elapsed:d.elapsed,date:new Date().toLocaleString('zh-CN'),answers:d.answers,k,marks,ids:rows.map(r=>r.id)})
      delete state.draft[k]
      if(write(n,state))review(n,state.history.length-1)
    }
  }
  function history(n){
    StudyTime.end()
    const h=read(n).history
    show(n,'学习评价 · 交卷记录',h.map((x,i)=>button(types[x.k]+' · '+score(x)+' · '+esc(x.date)+StudyTime.summary(x),'review('+n+','+i+')','card')).reverse().join('')||'还没有交卷。')
  }
  function review(n,i){
    const state=read(n), x=state.history[i],rows=book.get(n).papers[x.k].rows
    show(n,types[x.k]+' · '+score(x),'<small>'+esc(x.date)+StudyTime.summary(x)+' · 每题 1 分，自评后合计</small>'+x.ids.map((id,j)=>{
      const r=rows.find(r=>r.id===id),mark=x.marks[j]
      return '<article><b>第 '+id+' 题　<span class="mark">'+(mark===null?'待自评':mark?'✓ 1/1':'✗ 0/1')+'</span></b><p>'+esc(r.q)+'</p>'+r.figure+'<p>我的答案　'+esc(x.answers[id])+'</p><p>标准答案　'+esc(r.key)+'</p><details><summary>查看原书讲解</summary><p>'+esc(r.a)+'</p></details>'+
        (mark===null?'<button data-check="'+j+'">自评正确</button><button data-wrong="'+j+'">自评错误</button>':r.choice?'自动批改':'已自评')+'</article>'
    }).join('')+button('返回学习评价','history('+n+')'))
    m.querySelectorAll('[data-check],[data-wrong]').forEach(b=>b.onclick=()=>{
      const y=scrollY
      x.marks[Number(b.dataset.check??b.dataset.wrong)]=b.hasAttribute('data-check')
      if(write(n,state)){review(n,i);scrollTo(0,y)}
    })
  }
  return {fold,progress,update,cards,jump,back,preparePaper,start,history,review}
})()
