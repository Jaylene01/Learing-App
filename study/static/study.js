const quiz = document.querySelector('#quiz');
if (quiz) {
  const statusText = document.querySelector('#status');
  const revision = quiz.elements.revision;
  let timer, saving, generation = 0, sending = false;
  const progress = () => {
    const rows = [...quiz.querySelectorAll('.problem')];
    const done = rows.filter(row => !row.querySelector(':invalid')).length;
    document.querySelector('#count').textContent = done + ' / ' + rows.length;
  };
  async function save() {
    if (sending) return;
    if (saving) return saving;
    const current = generation;
    saving = (async () => {
      try {
        const response = await fetch(location.href, {method:'POST',body:new FormData(quiz)});
        if (response.status === 409) {
          statusText.textContent = '进度冲突，请复制答案后刷新';
          return;
        }
        if (!response.ok || response.redirected) throw Error();
        revision.value = (await response.json()).revision;
        statusText.textContent = generation === current ? '已保存' : '保存中…';
      } catch {
        statusText.textContent = '未保存，请检查登录和网络';
      } finally {
        saving = null;
        if (generation !== current && !sending) {
          clearTimeout(timer);
          timer = setTimeout(save,250);
        }
      }
    })();
    return saving;
  }
  progress();
  quiz.addEventListener('input', () => {
    progress();
    generation++;
    statusText.textContent = '保存中…';
    clearTimeout(timer);
    timer = setTimeout(save,450);
  });
  document.querySelector('#save').onclick = save;
  quiz.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    sending = true;
    clearTimeout(timer);
    await saving;
    const action = document.createElement('input');
    action.type = 'hidden';
    action.name = 'action';
    action.value = 'submit';
    quiz.append(action);
    quiz.submit();
  });
  window.addEventListener('beforeunload',e=>{
    if (!sending && statusText.textContent !== '已保存') {
      e.preventDefault();
      e.returnValue = true;
    }
  });
}
window.addEventListener('pageshow',e=>{if(e.persisted) location.reload()});
const player = document.querySelector('video');
if (player) {
  const lines = [...document.querySelectorAll('.line')];
  const voice = document.querySelector('#voice');
  let last = -1;
  player.ontimeupdate = () => {
    const index = Math.min(3,Math.floor(player.currentTime / 8));
    if (last === index || player.paused) return;
    last = index;
    lines.forEach((line,i)=>line.classList.toggle('answer',index === i));
    if (voice.checked && window.speechSynthesis) {
      speechSynthesis.cancel();
      const speech = new SpeechSynthesisUtterance(lines[index].textContent);
      speech.lang = 'zh-CN';
      speechSynthesis.speak(speech);
    }
  };
  player.onpause = voice.onchange = () => {window.speechSynthesis?.cancel();last=-1};
  document.onvisibilitychange = () => {if(document.hidden) player.pause()};
}
