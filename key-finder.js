(function(){
  'use strict';

  const K = window.KIBER;
  const stage = document.getElementById('finderStage');
  const keyboard = document.getElementById('finderKeyboard');
  const exercise = document.getElementById('exercise');
  const hint = document.getElementById('finderHint');
  const target = document.getElementById('target');
  const finger = document.getElementById('finger');
  const progress = document.getElementById('progress');
  const feedback = document.getElementById('feedback');
  const results = document.getElementById('finderResults');
  const time = document.getElementById('finderTime');
  const recordLine = document.getElementById('finderRecord');
  const resultCount = document.getElementById('finderCount');
  const resultSpeed = document.getElementById('finderSpeed');
  const resultAccuracy = document.getElementById('finderAccuracy');
  const resultNote = document.getElementById('finderNote');
  const levels = [...document.querySelectorAll('[data-level]')];
  const durations = [...document.querySelectorAll('[data-seconds]')];
  const records = K.session.keyFinder ||= {};

  const extraLabels = {
    Minus: '-', Equal: '=', Backspace: 'Backspace', Enter: 'Enter', Space: 'Пробел'
  };
  const fingers = {
    lp: 'Мизинец левой руки',
    lr: 'Безымянный палец левой руки',
    lm: 'Средний палец левой руки',
    li: 'Указательный палец левой руки',
    ri: 'Указательный палец правой руки',
    rm: 'Средний палец правой руки',
    rr: 'Безымянный палец правой руки',
    rp: 'Мизинец правой руки',
    thumb: 'Большой палец'
  };
  const rows = [
    [
      ['Backquote', 'lp'], ['Digit1', 'lp'], ['Digit2', 'lr'], ['Digit3', 'lm'],
      ['Digit4', 'li'], ['Digit5', 'li'], ['Digit6', 'ri'], ['Digit7', 'ri'],
      ['Digit8', 'rm'], ['Digit9', 'rr'], ['Digit0', 'rp'], ['Minus', 'rp'],
      ['Equal', 'rp'], ['Backspace', 'rp', 'wide']
    ],
    [
      ['KeyQ', 'lp'], ['KeyW', 'lr'], ['KeyE', 'lm'], ['KeyR', 'li'], ['KeyT', 'li'],
      ['KeyY', 'ri'], ['KeyU', 'ri'], ['KeyI', 'rm'], ['KeyO', 'rr'], ['KeyP', 'rp'],
      ['BracketLeft', 'rp'], ['BracketRight', 'rp']
    ],
    [
      ['KeyA', 'lp'], ['KeyS', 'lr'], ['KeyD', 'lm'], ['KeyF', 'li'], ['KeyG', 'li'],
      ['KeyH', 'ri'], ['KeyJ', 'ri'], ['KeyK', 'rm'], ['KeyL', 'rr'], ['Semicolon', 'rp'],
      ['Quote', 'rp'], ['Enter', 'rp', 'wide']
    ],
    [
      ['KeyZ', 'lp'], ['KeyX', 'lr'], ['KeyC', 'lm'], ['KeyV', 'li'], ['KeyB', 'li'],
      ['KeyN', 'ri'], ['KeyM', 'ri'], ['Comma', 'rm'], ['Period', 'rr'], ['Slash', 'rp']
    ],
    [['Space', 'thumb', 'space']]
  ];

  const letters = [];
  const symbols = [];
  const namedKeys = [];
  for (const keys of rows){
    const row = document.createElement('div');
    row.className = 'krow';
    for (const [code, fingerId, size] of keys){
      const letter = K.ruByCode[code];
      const label = extraLabels[code] || (letter ? letter.toUpperCase() : code.slice(-1));
      const key = document.createElement('span');
      key.className = size ? 'key ' + size : 'key';
      key.textContent = code === 'Backspace' ? '⌫' : label;
      row.append(key);

      const item = { code, label, finger: fingers[fingerId], key };
      if (size) namedKeys.push(item);
      else if (letter && code !== 'Slash') letters.push(item);
      else symbols.push(item);
    }
    keyboard.append(row);
  }

  function shuffle(items){
    const shuffled = [...items];
    for (let i = shuffled.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  let level = 'easy';
  let duration = 60;
  let remaining = 0;
  let deadline = 0;
  let timer = null;
  let finished = false;
  let paused = false;
  let deck = [];
  let item;
  let correct = 0;
  let mistakes = 0;

  const guard = K.mashGuard({
    onTrip: () => {
      if (timer === null) return;
      updateTimer();
      paused = !finished;
      clearInterval(timer);
      timer = null;
      deadline = 0;
    },
    onRelease: () => {
      if (paused) runTimer();
      paused = false;
      stage.focus({ preventScroll: true });
    }
  });

  function recordKey(){
    return level + '-' + duration;
  }

  function showRecord(){
    const best = records[recordKey()];
    recordLine.textContent = best
      ? '🏆 Рекорд этой сессии: ' + best.count + ' найдено · ' + best.speed + ' в минуту · ' + best.accuracy + '% точность'
      : '🏆 Рекорд этой сессии пока не установлен';
  }

  function showTarget(){
    if (!deck.length){
      deck = shuffle([...shuffle(letters).slice(0, 7), ...shuffle(symbols).slice(0, 3), ...shuffle(namedKeys).slice(0, 2)]);
      if (deck.at(-1) === item) deck.unshift(deck.pop());
    }
    item?.key.classList.remove('is-target');
    item = deck.pop();
    progress.textContent = 'Найдено клавиш: ' + correct;
    target.textContent = item.label;
    finger.textContent = item.finger;
    item.key.classList.add('is-target');
  }

  function reset(focus){
    clearInterval(timer);
    timer = null;
    deadline = 0;
    remaining = duration * 1000;
    finished = false;
    paused = false;
    deck = [];
    correct = 0;
    mistakes = 0;
    guard.reset();
    exercise.hidden = false;
    results.hidden = true;
    feedback.textContent = '';
    feedback.classList.remove('wrong');
    time.textContent = K.fmtTime(duration);
    showRecord();
    showTarget();
    if (focus) stage.focus();
  }

  function finish(){
    clearInterval(timer);
    timer = null;
    deadline = 0;
    finished = true;
    const speed = Math.round(correct * 60 / duration);
    const accuracy = Math.round(100 * correct / (correct + mistakes));
    resultCount.textContent = correct;
    resultSpeed.textContent = speed;
    resultAccuracy.textContent = accuracy + '%';
    resultNote.textContent = '';
    const key = recordKey();
    const best = records[key];
    if (correct > 0 && (!best || correct > best.count ||
        (correct === best.count && mistakes < best.mistakes))){
      records[key] = { count: correct, speed, accuracy, mistakes };
      K.saveSession();
      showRecord();
      resultNote.textContent = '🏆 Новый личный рекорд!';
      K.confetti();
    }
    exercise.hidden = true;
    results.hidden = false;
    if (correct > 0) K.routeComplete();
  }

  function updateTimer(){
    remaining = Math.max(0, deadline - performance.now());
    time.textContent = K.fmtTime(Math.ceil(remaining / 1000));
    if (!remaining) finish();
  }

  function runTimer(){
    deadline = performance.now() + remaining;
    timer = setInterval(updateTimer, 100);
  }

  for (const button of levels){
    button.addEventListener('click', () => {
      if (level === button.dataset.level){
        stage.focus();
        return;
      }
      level = button.dataset.level;
      for (const option of levels) option.setAttribute('aria-pressed', String(option === button));
      hint.hidden = level === 'hard';
      reset(true);
    });
  }

  for (const button of durations){
    button.addEventListener('click', () => {
      if (duration === Number(button.dataset.seconds)){
        stage.focus();
        return;
      }
      duration = Number(button.dataset.seconds);
      for (const option of durations) option.setAttribute('aria-pressed', String(option === button));
      reset(true);
    });
  }

  document.getElementById('restart').addEventListener('click', () => reset(true));
  window.addEventListener('keydown', event => {
    if (finished || event.defaultPrevented || event.isComposing ||
        event.ctrlKey || event.altKey || event.metaKey ||
        (event.target !== document.body && event.target !== stage)) return;

    const code = event.code;
    const isExerciseKey = event.key.length === 1 || code === 'Enter' || code === 'Backspace';
    if (!isExerciseKey) return;
    event.preventDefault();
    if (event.repeat) return;

    if (timer === null) runTimer();
    else if (performance.now() >= deadline){
      updateTimer();
      return;
    }

    const expected = item.code;
    if (code !== expected && !(expected === 'Backquote' && code === 'IntlBackslash')){
      mistakes++;
      feedback.textContent = 'Попробуй ещё раз';
      feedback.classList.add('wrong');
      guard.wrong();
      return;
    }

    guard.right();
    correct++;
    feedback.textContent = 'Верно!';
    feedback.classList.remove('wrong');
    showTarget();
  });

  reset(false);
})();
