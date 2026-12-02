(function(){
  'use strict';

  function el(id){ return document.getElementById(id); }

  var practice = el('practice'), title = el('practiceTitle'), instruction = el('instruction'),
      board = el('board'), feedback = el('feedback'), progressBar = el('progressBar'),
      progressText = el('progressText'), restart = el('restart'), variants = el('variants');
  var choices = document.querySelectorAll('.kg-choice');
  var letters = [
    ['KeyA', 'a / ф'], ['KeyS', 's / ы'], ['KeyD', 'd / в'], ['KeyF', 'f / а'],
    ['KeyJ', 'j / о'], ['KeyK', 'k / л'], ['KeyL', 'l / д'], ['KeyA', 'a / ф']
  ];
  var directions = {
    ArrowRight:{ command:'R', label:'→', name:'вправо', x:1, y:0 },
    ArrowLeft:{ command:'L', label:'←', name:'влево', x:-1, y:0 },
    ArrowUp:{ command:'U', label:'↑', name:'вверх', x:0, y:-1 },
    ArrowDown:{ command:'D', label:'↓', name:'вниз', x:0, y:1 }
  };
  var commands = {};
  Object.keys(directions).forEach(function(code){ commands[directions[code].command] = directions[code]; });
  var robotVariants = [
    { name:'Первые шаги', shift:false, routes:[
      { map:['...', '...', 'R.F'], path:'RR' },
      { map:['..F', '...', 'R..'], path:'URRU' },
      { map:['R..', '...', '.F.'], path:'DDR' }
    ] },
    { name:'Маршруты с Shift', shift:true, routes:[
      { map:['...F', '....', 'R...', '....'], path:'RRURU' },
      { map:['...R', '....', '....', 'F...'], path:'DLLDDRLL' },
      { map:['..F.', '....', '....', '...R'], path:'ULLUUR' },
      { map:['....', 'R...', '....', '...F'], path:'RRURDDD' }
    ] },
    { name:'По памяти', shift:true, memory:true, routes:[
      { map:['..F', '...', 'R..'], path:'RRUU' },
      { map:['R...', '....', '....', '..F.'], path:'DRDDR' },
      { map:['F...', '....', '....', '...R'], path:'ULULLU' }
    ] },
    { name:'Лабиринт', shift:true, routes:[
      { map:['...F', '.##.', 'R...', '....'] },
      { map:['R#...', '.#.#.', '.#.#F', '...#.', '.....'] },
      { map:['R..#F', '##.#.', '...#.', '.##..', '.....'] }
    ] },
    { name:'Сбор деталей', shift:true, routes:[
      { map:['R..F', '.##.', 'o...', '...o'] },
      { map:['R...o', '.###.', 'o..#.', '.#...', '...oF'] },
      { map:['R.#.o', '..#..', 'o..#.', '.#...', '..o#F'] }
    ] }
  ];
  var shortcuts = [
    { code:'KeyC', label:'C / С', action:'Скопировать выбранный рисунок', result:'Копия готова. Рисунок остаётся на месте.' },
    { code:'KeyV', label:'V / М', action:'Вставить скопированный рисунок', result:'Копия появилась в новом месте.' },
    { code:'KeyZ', label:'Z / Я', action:'Отменить последнее действие', result:'Последнее изменение отменено.' },
    { code:'KeyX', label:'X / Ч', action:'Вырезать выбранный рисунок', result:'Рисунок убран. Его можно вставить в другое место.' },
    { code:'KeyA', label:'A / Ф', action:'Выделить всё', result:'Теперь выбраны все рисунки.' },
    { code:'KeyY', label:'Y / Н', action:'Вернуть отменённое действие', result:'Отменённое изменение вернулось.' }
  ];
  var pairVariants = [
    { name:'Первые команды', deck:[0, 1, 2, 1, 0, 2], options:[0, 1, 2] },
    { name:'Действие по клавишам', deck:[3, 1, 4, 0, 2, 5], options:[0, 1, 2, 3, 4, 5], reverse:true },
    { name:'На клавиатуре', deck:[0, 1, 3, 1, 4, 2, 5, 0, 3, 2], keyboard:true }
  ];
  var searches = [
    { prompt:'Найди план города.', file:'план-города.png' },
    { prompt:'Найди презентацию про космос.', file:'космос.pptx' },
    { prompt:'Найди список деталей.', file:'детали.txt' },
    { prompt:'Найди фотографию робота.', file:'робот-фото.jpg' }
  ];
  var files = [
    'заметки.txt', 'план-города.png', 'космос.docx', 'урок.pptx',
    'робот-схема.png', 'детали.txt', 'детали-фото.jpg', 'космос.pptx',
    'план-урока.txt', 'робот-фото.jpg', 'космос.jpg', 'город-фото.jpg'
  ];

  var games = {
    search:{ total:searches.length, unit:'Файлы', done:'Все файлы найдены!' },
    stars:{ total:letters.length, unit:'Звёзды', done:'Все звёзды собраны!' },
    robot:{ variants:robotVariants, unit:'Маршруты', done:'Робот прошёл все маршруты!' },
    pairs:{ variants:pairVariants, unit:'Пары', done:'Все пары найдены!' }
  };
  var game, variantIndex, completed, robot, pairHint;

  function element(tag, className, content){
    var node = document.createElement(tag);
    node.className = className;
    node.textContent = content;
    return node;
  }

  function combo(parent, modifier, key){
    parent.appendChild(element('kbd', 'kg-key kg-modifier', modifier));
    parent.appendChild(element('span', 'kg-plus', '+'));
    parent.appendChild(element('kbd', 'kg-key', key));
  }

  function say(message, tone){
    feedback.className = 'kg-feedback' + (tone ? ' ' + tone : '');
    feedback.textContent = message;
  }

  function renderStars(){
    var strip = element('div', 'kg-stars', '');
    strip.setAttribute('aria-hidden', 'true');
    letters.forEach(function(_, index){
      strip.appendChild(element('span', index < completed ? 'earned' : '', index < completed ? '★' : '☆'));
    });
    var keys = element('div', 'kg-combo', '');
    combo(keys, 'Shift', letters[completed][1].toUpperCase());
    board.append(strip, element('div', 'kg-letter', letters[completed][1]), keys);
    instruction.textContent = 'Сделай букву большой. Зажми Shift и нажми клавишу с подсказки.';
  }

  function activeVariant(){ return games[game].variants[variantIndex]; }

  function total(){
    if (game === 'robot') return activeVariant().routes.length;
    if (game === 'pairs') return activeVariant().deck.length;
    return games[game].total;
  }

  function loadRoute(){
    var route = activeVariant().routes[completed];
    var map = route.map.join('');
    robot = {
      map:map, width:route.map[0].length, path:route.path, position:map.indexOf('R'),
      goal:map.indexOf('F'), parts:new Set(), required:map.split('o').length - 1,
      step:0, preview:!!activeVariant().memory, arrived:false
    };
  }

  function boardButton(label, action, parent){
    var button = element('button', 'btn teal', label);
    button.type = 'button';
    button.addEventListener('click', action);
    (parent || board).appendChild(button);
  }

  function refreshBoard(){
    say('');
    render();
    title.focus();
  }

  function nextCell(direction){
    var x = robot.position % robot.width + direction.x;
    var y = Math.floor(robot.position / robot.width) + direction.y;
    if (x < 0 || x >= robot.width || y < 0 || y >= robot.map.length / robot.width) return -1;
    var cell = y * robot.width + x;
    return robot.map[cell] === '#' ? -1 : cell;
  }

  function robotPosition(){
    var ways = Object.keys(directions).filter(function(code){
      return nextCell(directions[code]) !== -1;
    }).map(function(code){ return directions[code].name; });
    return 'Ряд ' + (Math.floor(robot.position / robot.width) + 1) +
      ', клетка ' + (robot.position % robot.width + 1) +
      '. Можно идти ' + ways.join(', ') + '.';
  }

  function renderRobot(){
    var variant = activeVariant();
    var field = element('div', 'kg-grid', '');
    field.style.setProperty('--columns', robot.width);
    field.setAttribute('aria-hidden', 'true');
    for (var cell = 0; cell < robot.map.length; cell++){
      var tile = robot.map[cell];
      var icon = { '#':'', F:'🏁', R:'', '.':'', o:robot.parts.has(cell) ? '' : '⚙️' }[tile];
      field.appendChild(element('div', 'kg-cell' + (tile === '#' ? ' wall' : ''),
        cell === robot.position ? '🤖' : icon));
    }
    board.appendChild(field);
    if (robot.required){
      board.appendChild(element('strong', 'kg-parts', 'Детали ' + robot.parts.size + ' из ' + robot.required));
    }
    if (robot.arrived){
      instruction.textContent = 'Робот на финише!';
      boardButton(completed + 1 === total() ? 'Посмотреть результат' : 'Следующий маршрут', function(){
        advance('Маршрут пройден!');
        title.focus();
      });
      return;
    }
    if (robot.path && (!variant.memory || robot.preview)){
      var strip = element('div', 'kg-route', '');
      Array.from(robot.path).forEach(function(code, index){
        var state = index < robot.step ? ' done' : index === robot.step && !robot.preview ? ' current' : '';
        strip.appendChild(element('span', 'kg-route-step' + state, commands[code].label));
      });
      board.appendChild(strip);
    }
    if (robot.preview){
      instruction.textContent = 'Запомни стрелки. Когда будешь готов, нажми «Скрыть маршрут».';
      boardButton('Скрыть маршрут', function(){ robot.preview = false; refreshBoard(); });
      return;
    }
    var keys = element('div', 'kg-combo', '');
    if (robot.path && !variant.memory){
      var next = commands[robot.path[robot.step]];
      if (variant.shift) combo(keys, 'Shift', next.label);
      else keys.appendChild(element('kbd', 'kg-key', next.label));
      board.appendChild(keys);
      instruction.textContent = 'Шаг ' + (robot.step + 1) + ' из ' + robot.path.length + '. ' +
        (variant.shift ? 'Зажми Shift и нажми стрелку ' : 'Нажми стрелку ') + next.name + '.';
    } else if (variant.memory){
      instruction.textContent = 'Шаг ' + (robot.step + 1) + ' из ' + robot.path.length +
        '. Зажми Shift и нажми следующую стрелку по памяти.';
      boardButton('Подсмотреть маршрут', function(){ robot.preview = true; refreshBoard(); });
    } else {
      instruction.textContent = robot.required ? 'Собери все детали и доберись до финиша.' : 'Найди путь к флажку.';
      instruction.textContent += ' Удерживай Shift и нажимай стрелки.';
      field.setAttribute('role', 'img');
      field.removeAttribute('aria-hidden');
      field.setAttribute('aria-label', robotPosition() + ' Финиш в ряду ' +
        (Math.floor(robot.goal / robot.width) + 1) + ', клетка ' + (robot.goal % robot.width + 1) + '.');
    }
  }

  function renderPairs(){
    var variant = activeVariant();
    var expected = variant.deck[completed], shortcut = shortcuts[expected];
    if (variant.keyboard){
      instruction.textContent = 'Зажми Ctrl и нажми нужную клавишу.';
      board.appendChild(element('p', 'kg-task', shortcut.action));
      if (pairHint){
        var hint = element('div', 'kg-combo', '');
        combo(hint, 'Ctrl', shortcut.label);
        board.appendChild(hint);
      } else boardButton('Показать клавиши', function(){ pairHint = true; refreshBoard(); });
      return;
    }
    instruction.textContent = variant.reverse ? 'Выбери, что делает это сочетание.' :
      'Выбери сочетание или нажми его на клавиатуре.';
    var prompt = element('p', 'kg-task', variant.reverse ? '' : shortcut.action);
    if (variant.reverse) combo(prompt, 'Ctrl', shortcut.label);
    var answers = element('div', 'kg-answers', '');
    var options = variant.reverse ? [expected, (expected + 1) % shortcuts.length, (expected + 3) % shortcuts.length] : variant.options;
    options.forEach(function(_, index){
      var option = options[(index + completed * 2) % options.length];
      var button = element('button', 'kg-answer kg-combo', '');
      button.type = 'button';
      if (variant.reverse) button.textContent = shortcuts[option].action;
      else combo(button, 'Ctrl', shortcuts[option].label);
      button.addEventListener('click', function(){ answerPair(option, true); });
      answers.appendChild(button);
    });
    board.append(prompt, answers);
  }

  function renderSearch(){
    var task = searches[completed];
    instruction.textContent = task.prompt + ' Нажми Ctrl + F и введи часть названия.';
    var search = element('input', 'kg-search', '');
    search.id = 'fileSearch';
    search.type = 'search';
    search.placeholder = 'Часть названия файла';
    search.setAttribute('aria-label', 'Поиск по названию файла');
    search.autocomplete = 'off';
    var list = element('div', 'kg-search-list', '');

    function filter(){
      var query = search.value.trim().toLowerCase();
      list.replaceChildren();
      if (query.length < 2){
        list.textContent = 'Введи хотя бы две буквы из названия.';
        return;
      }
      var matches = files.filter(function(file){ return file.includes(query); });
      if (!matches.length) list.textContent = 'Совпадений пока нет. Попробуй другую часть названия.';
      matches.forEach(function(file){
        boardButton(file, function(){
          if (file !== task.file){
            say('Это другой файл. Сверь название и расширение с заданием.', 'retry');
            return;
          }
          advance('Файл найден.');
          title.focus({ preventScroll:true });
        }, list);
      });
    }

    boardButton('Открыть поиск', function(){ search.focus(); });
    board.append(search, list);
    search.addEventListener('input', filter);
    filter();
  }

  function render(){
    var rules = games[game];
    var goal = total();
    var score = game === 'robot' && robot.arrived && completed < goal ? completed + 1 : completed;
    board.replaceChildren();
    progressBar.max = goal;
    progressBar.value = score;
    progressText.textContent = rules.unit + ' ' + score + ' из ' + goal;
    if (completed === goal){
      instruction.textContent = rules.done + ' Можно сыграть ещё раз или выбрать другую игру.';
      board.appendChild(element('div', 'kg-finish', '🏆'));
      board.firstChild.setAttribute('aria-hidden', 'true');
      restart.textContent = 'Сыграть ещё раз';
      return;
    }
    if (game === 'search') renderSearch();
    if (game === 'stars') renderStars();
    if (game === 'robot') renderRobot();
    if (game === 'pairs') renderPairs();
  }

  function start(nextGame, nextVariant){
    game = nextGame;
    variantIndex = nextVariant;
    completed = 0;
    pairHint = false;
    if (game === 'robot') loadRoute();
    choices.forEach(function(button){
      var selected = button.dataset.game === game;
      button.setAttribute('aria-pressed', String(selected));
      if (selected) title.textContent = button.querySelector('strong').textContent;
    });
    practice.hidden = false;
    variants.replaceChildren();
    variants.hidden = !games[game].variants;
    if (!variants.hidden){
      games[game].variants.forEach(function(variant, index){
        var button = element('button', 'kg-variant', variant.name);
        button.type = 'button';
        button.setAttribute('aria-pressed', String(index === variantIndex));
        button.addEventListener('click', function(){ start(game, index); });
        variants.appendChild(button);
      });
    }
    restart.textContent = 'Начать заново';
    say('');
    render();
    title.focus();
  }

  function advance(message){
    completed++;
    if (game === 'robot' && completed < total()) loadRoute();
    render();
    if (completed === total()){
      if (game === 'search'){
        window.KIBER.routeComplete();
        el('routeDone').hidden = false;
      }
      say(games[game].done, 'good');
      window.KIBER.confetti(true);
    } else {
      var next = game === 'search' || game === 'robot' ? instruction.textContent :
        game === 'stars' ? 'Следующая клавиша ' + letters[completed][1].toUpperCase() + '.' :
        activeVariant().reverse ? 'Следующее сочетание на экране.' :
          'Дальше: ' + shortcuts[activeVariant().deck[completed]].action + '.';
      say(message + ' ' + next, 'good');
    }
  }

  function answerPair(option, clicked){
    if (option !== activeVariant().deck[completed]) return say('Попробуй ещё раз. Задание остаётся на экране.', 'retry');
    var moveFocus = clicked || board.contains(document.activeElement);
    pairHint = false;
    advance(shortcuts[option].result);
    if (moveFocus) title.focus();
  }

  choices.forEach(function(button){
    button.addEventListener('click', function(){ start(button.dataset.game, 0); });
  });
  restart.addEventListener('click', function(){ start(game, variantIndex); });

  function moveRobot(direction, shift){
    var variant = activeVariant();
    if (robot.preview || robot.arrived) return;
    if (variant.shift && !shift) return say('Удерживай Shift, пока нажимаешь стрелку.', 'retry');
    if (robot.path && direction.command !== robot.path[robot.step]){
      return say(variant.memory ? 'Эта стрелка другая. Можно подсмотреть маршрут.' :
        'Попробуй нажать подсвеченную стрелку.', 'retry');
    }
    var cell = nextCell(direction);
    if (cell === -1) return say('Там стена или край поля. Попробуй другую стрелку.', 'retry');
    robot.position = cell;
    robot.step++;
    var foundPart = robot.map[cell] === 'o' && !robot.parts.has(cell);
    if (foundPart) robot.parts.add(cell);
    robot.arrived = cell === robot.goal && robot.parts.size === robot.required &&
      (!robot.path || robot.step === robot.path.length);
    render();
    if (robot.arrived){
      board.querySelector('button').focus();
      say('Маршрут пройден!', 'good');
    } else if (cell === robot.goal && robot.parts.size < robot.required){
      say('Флажок найден. Осталось деталей: ' + (robot.required - robot.parts.size) + '.', 'retry');
    } else if (foundPart){
      say('Деталь найдена! Собрано ' + robot.parts.size + ' из ' + robot.required + '. ' + robotPosition(), 'good');
    } else {
      say(robot.path ? instruction.textContent : robotPosition(), 'good');
    }
  }

  document.addEventListener('keydown', function(event){
    if (!game || completed === total()) return;
    if (game === 'search' && (event.ctrlKey || event.metaKey) &&
        !event.shiftKey && !event.altKey && event.code === 'KeyF'){
      event.preventDefault();
      el('fileSearch').focus();
      return;
    }
    if (!practice.contains(event.target) || variants.contains(event.target)) return;
    if (event.altKey || event.metaKey || event.isComposing) return;
    var code = event.code;
    if (game === 'pairs'){
      if (activeVariant().reverse || !event.ctrlKey || event.shiftKey) return;
      var option = shortcuts.findIndex(function(shortcut){ return shortcut.code === code; });
      if (option === -1) return;
      event.preventDefault();
      if (!event.repeat) answerPair(option);
      return;
    }
    if (event.ctrlKey) return;
    if (game === 'stars' && /^Key[A-Z]$/.test(code)){
      event.preventDefault();
      if (event.repeat) return;
      if (!event.shiftKey) say('Сначала зажми Shift и удерживай его.', 'retry');
      else if (code !== letters[completed][0]) say('Посмотри на букву в подсказке и попробуй ещё.', 'retry');
      else advance('Получилось: ' + letters[completed][1].toUpperCase() + '. Звезда твоя!');
    }
    if (game === 'robot' && directions[code]){
      event.preventDefault();
      if (!event.repeat){
        if (board.contains(document.activeElement) && !robot.preview && !robot.arrived) title.focus();
        moveRobot(directions[code], event.shiftKey);
      }
    }
  });
  start('search', 0);
})();
