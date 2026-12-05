(function(){
  'use strict';
  const rows = [...document.querySelectorAll('.route-steps a')];
  const step = rows.findIndex(row => row.hasAttribute('aria-current'));
  const key = 'kiber-route-v2';
  // У локальных HTML в некоторых браузерах отдельное хранилище для каждого файла.
  const file = location.protocol === 'file:';
  function read(){
    try {
      const raw = file ? (window.name.startsWith(key) && window.name.slice(key.length)) : sessionStorage.getItem(key);
      return JSON.parse(raw || '{}') || {};
    } catch { return {}; }
  }
  function save(state){
    const data = JSON.stringify(Object.fromEntries(
      Object.entries(state).filter(([name]) => /^earned[0-3]$/.test(name))
    ));
    try { if (file) window.name = key + data; else sessionStorage.setItem(key,data); } catch {}
  }
  function notice(){
    const dialog = document.createElement('dialog');
    dialog.className = 'winter-notice reward';
    dialog.innerHTML = '<div><span class="symbol" aria-hidden="true"></span><h2></h2><p></p><button class="btn teal" autofocus></button></div>';
    const symbol = dialog.querySelector('.symbol');
    symbol.textContent = '⭐';
    dialog.querySelector('h2').textContent = 'Звезда твоя!';
    dialog.querySelector('p').textContent = rows[step].lastChild.textContent.trim();
    const button = dialog.querySelector('button');
    button.textContent = 'Продолжить';
    document.body.append(dialog);
    dialog.showModal();
    button.onclick = () => dialog.close();
    const timer = setTimeout(()=>dialog.close(),2350);
    dialog.onclose = () => {clearTimeout(timer); dialog.remove();};
    if (!KIBER.reduceMotion){
      const from = symbol.getBoundingClientRect(), to = rows[step].getBoundingClientRect();
      symbol.animate([{transform:'scale(.4)',opacity:0},{transform:'scale(1)',opacity:1,offset:.25},{transform:'scale(1)',offset:.60},{transform:'translate('+ (to.x+to.width/2-from.x-from.width/2)+'px,'+(to.y+to.height/2-from.y-from.height/2)+'px) scale(.12)',opacity:0}],{duration:2180,easing:'ease-in-out',fill:'forwards'});
    }
  }
  KIBER.routeComplete = function(){
    const state = read();
    if (state['earned'+step]) return;
    state['earned'+step] = true;
    save(state);
    notice();
  };
  window.addEventListener('keydown', event => {
    if (document.querySelector('.winter-notice[open]')) event.stopImmediatePropagation();
  }, true);
})();
