(function(){
  'use strict';
  const pages = ['typing-trainer.html','game.html','hotkeys.html','keyboard-games.html'];
  const step = pages.indexOf(location.pathname.split('/').pop());
  const rows = [...document.querySelectorAll('.route-steps li')];
  const names = rows.map(row => row.lastChild.textContent.trim());
  const key = 'kiber-route-v2';
  // У локальных HTML в некоторых браузерах отдельное хранилище для каждого файла.
  const file = location.protocol === 'file:';
  function read(){
    try {
      const raw = file ? (window.name.startsWith(key) && window.name.slice(key.length)) : sessionStorage.getItem(key);
      return JSON.parse(raw || '{}') || {};
    } catch { return {}; }
  }
  let state = read();
  function save(){
    const data = JSON.stringify(state);
    try { if (file) window.name = key + data; else sessionStorage.setItem(key,data); } catch {}
  }
  function allowed(i){ return state.teacher || i <= (state.done || 0); }
  function draw(){
    rows.forEach((row,i) => {
      const node = document.createElement(i !== step && allowed(i) ? 'a' : 'span');
      if (node.tagName === 'A') node.href = pages[i];
      node.className = 'step-label';
      node.textContent = names[i];
      if (!allowed(i)){
        const lock = document.createElement('small');
        lock.textContent = '🔒';
        lock.setAttribute('aria-label','пока закрыто');
        node.append(lock);
      }
      row.replaceChildren(row.firstElementChild,node);
    });
    if (step === 2 && allowed(3)){
      document.querySelector('#routeNext').hidden = false;
      document.querySelector('#routeGoal').hidden = true;
    }
  }
  function refresh(){
    state = read();
    if (!allowed(step)) location.replace(pages[state.done || 0]);
    else draw();
  }
  refresh();
  window.addEventListener('pageshow',refresh);

  function notice(reward){
    const dialog = document.createElement('dialog');
    dialog.className = 'winter-notice' + (reward ? ' reward' : '');
    dialog.innerHTML = '<div><span class="symbol" aria-hidden="true"></span><h2></h2><p></p><button class="btn teal" autofocus></button></div>';
    const symbol = dialog.querySelector('.symbol');
    symbol.textContent = reward ? '🔑' : '🎄';
    dialog.querySelector('h2').textContent = reward ? 'Ключ твой!' : 'Как пройти тренировку';
    dialog.querySelector('p').textContent = reward ? (step === 3 ? 'Ты прошёл весь маршрут.' : 'Открыт следующий этап — «'+names[step+1]+'».') : 'Начни с печати. После каждого испытания ключ откроет следующее. К открытым заданиям можно вернуться через меню.';
    const button = dialog.querySelector('button');
    button.textContent = reward ? 'Продолжить' : 'Понятно';
    document.body.append(dialog);
    dialog.showModal();
    button.onclick = () => dialog.close();
    const timer = setTimeout(()=>dialog.close(),reward ? 2350 : 11000);
    dialog.onclose = () => {clearTimeout(timer); dialog.remove();};
    if (reward && !KIBER.reduceMotion){
      const from = symbol.getBoundingClientRect(), to = rows[Math.min(step+1,3)].getBoundingClientRect();
      symbol.animate([{transform:'scale(.4)',opacity:0},{transform:'scale(1)',opacity:1,offset:.25},{transform:'scale(1)',offset:.60},{transform:'translate('+ (to.x+to.width/2-from.x-from.width/2)+'px,'+(to.y+to.height/2-from.y-from.height/2)+'px) scale(.12)',opacity:0}],{duration:2180,easing:'ease-in-out',fill:'forwards'});
    }
  }
  KIBER.routeComplete = function(){
    if (state['earned'+step]) return;
    state['earned'+step] = true;
    while (state['earned'+(state.done || 0)]) state.done = (state.done || 0)+1;
    save(); draw(); notice(true);
  };
  if (!state.intro && step === 0){
    state.intro = true; save();
    window.addEventListener('load',()=>notice(false),{once:true});
  }
  let buffer = null, expiry;
  function clear(){ buffer = null; clearTimeout(expiry); }
  window.addEventListener('blur',clear);
  window.addEventListener('keydown',async event=>{
    const trigger = event.ctrlKey && event.altKey && event.code === 'F8';
    if (!trigger && buffer === null){
      if (document.querySelector('.winter-notice[open]')) event.stopImmediatePropagation();
      return;
    }
    event.preventDefault(); event.stopImmediatePropagation();
    if (trigger){ clear(); buffer = ''; expiry = setTimeout(clear,12000); return; }
    if (event.repeat) return;
    if (event.code === 'Escape'){ clear(); return; }
    if (!/^Key[A-Z]$/.test(event.code)) return;
    buffer += event.code.slice(3).toLowerCase();
    if (buffer.length !== 8) return;
    const bytes = new TextEncoder().encode(buffer);
    clear();
    const digest = await crypto.subtle.digest('SHA-256',bytes);
    bytes.fill(0);
    if ([...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('') === '1efdc444307116654b19876350f2f587a287bd6fee45ce0a26f692da7cdce234'){
      state.teacher = true; save(); draw();
      document.querySelector('.winter-notice[open]')?.close();
    }
  },true);
})();
