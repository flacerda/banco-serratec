/* ============================================
   SLIDE SYSTEM - APP.JS
   Navegacao, teclado, progresso, fullscreen
   ============================================ */

(function () {
  'use strict';

  const state = {
    currentDay: 1,
    currentSlide: 0,
    totalSlides: 0,
    slides: [],
    isFullscreen: false,
    sidebarOpen: false,
  };

  let slideContainer, progressBar, slideCounter, dayTitle, sidebar, dayListItems, prevBtn, nextBtn, appContainer;

  // ============================================
  // INITIALIZATION
  // ============================================

  function init() {
    slideContainer = document.getElementById('slide-container');
    progressBar = document.getElementById('progress-bar');
    slideCounter = document.getElementById('slide-counter');
    dayTitle = document.getElementById('current-day-title');
    sidebar = document.getElementById('sidebar');
    prevBtn = document.getElementById('prev-btn');
    nextBtn = document.getElementById('next-btn');
    appContainer = document.getElementById('app');

    setupDayList();
    setupKeyboard();
    setupNavButtons();
    setupMenuToggle();
    setupTouchNavigation();
    setupFontControls();

    const hash = window.location.hash;
    const match = hash.match(/^#day(\d+)(?:s(\d+))?$/);
    if (match) {
      loadDay(parseInt(match[1]), match[2] ? parseInt(match[2]) : 0);
    } else {
      loadDay(1);
    }
  }

  // ============================================
  // DAY LIST
  // ============================================

  const dayInfo = [
    { num: 1, title: 'Introdução ao Banco de Dados' },
    { num: 2, title: 'Normalização e Modelagem' },
    { num: 3, title: 'DDL: Criando o Banco' },
    { num: 4, title: 'Chaves e Integridade' },
    { num: 5, title: 'DML: Manipulação de Dados' },
    { num: 6, title: 'DQL: Consultas Básicas' },
    { num: 7, title: 'JOINs e Subconsultas' },
    { num: 8, title: 'Agregação, Índices e Views' },
    { num: 9, title: 'Prova Online' },
    { num: 10, title: 'Projeto Final' },
  ];

  function setupDayList() {
    const dayList = document.getElementById('day-list');
    dayList.innerHTML = '';
    dayInfo.forEach((day) => {
      const li = document.createElement('li');
      li.setAttribute('data-day', day.num);
      li.innerHTML = `<span class="day-number">${day.num}</span><span class="day-title">${day.title}</span>`;
      li.addEventListener('click', () => { loadDay(day.num); closeSidebar(); });
      dayList.appendChild(li);
    });
    dayListItems = dayList.querySelectorAll('li');
  }

  function updateDayListActive() {
    dayListItems.forEach((li) => {
      li.classList.toggle('active', parseInt(li.dataset.day) === state.currentDay);
    });
  }

  // ============================================
  // LOAD DAY - reads from hidden div
  // ============================================

  function loadDay(dayNum, slideIndex) {
    if (dayNum < 1 || dayNum > 10) return;
    state.currentDay = dayNum;

    const padded = String(dayNum).padStart(2, '0');
    const src = document.getElementById('day' + padded);

    if (src) {
      slideContainer.innerHTML = src.innerHTML;
    } else {
      slideContainer.innerHTML = '<section class="slide active slide-title"><h1>Conteúdo não encontrado</h1></section>';
    }

    state.slides = slideContainer.querySelectorAll('.slide');
    state.totalSlides = state.slides.length;
    state.currentSlide = slideIndex || 0;

    highlightAllSQL();
    showSlide(state.currentSlide);
    updateDayListActive();
    updateDayTitle();
    updateHash();
  }

  // ============================================
  // SLIDE NAVIGATION
  // ============================================

  function showSlide(index) {
    if (index < 0 || index >= state.totalSlides) return;
    state.slides.forEach((s, i) => {
      s.classList.remove('active', 'exit-left');
      if (i < index) s.classList.add('exit-left');
    });
    state.slides[index].classList.add('active');
    state.currentSlide = index;
    // Reset fragments on slide change
    state.slides[index].querySelectorAll('.fragment').forEach(f => f.classList.remove('visible'));
    updateProgress();
    updateSlideCounter();
    updateNavButtons();
    updateHash();
    updatePacing();
  }

  function getNextFragment() {
    const slide = state.slides[state.currentSlide];
    if (!slide) return null;
    return slide.querySelector('.fragment:not(.visible)');
  }

  function getLastVisibleFragment() {
    const slide = state.slides[state.currentSlide];
    if (!slide) return null;
    const visible = slide.querySelectorAll('.fragment.visible');
    return visible.length ? visible[visible.length - 1] : null;
  }

  function nextSlide() {
    const frag = getNextFragment();
    if (frag) { frag.classList.add('visible'); return; }
    if (state.currentSlide < state.totalSlides - 1) showSlide(state.currentSlide + 1);
  }

  function prevSlide() {
    const frag = getLastVisibleFragment();
    if (frag) { frag.classList.remove('visible'); return; }
    if (state.currentSlide > 0) showSlide(state.currentSlide - 1);
  }

  function goToFirstSlide() { showSlide(0); }
  function goToLastSlide() { showSlide(state.totalSlides - 1); }

  // ============================================
  // UI UPDATES
  // ============================================

  function updateProgress() {
    const pct = state.totalSlides > 1 ? (state.currentSlide / (state.totalSlides - 1)) * 100 : 100;
    progressBar.style.width = pct + '%';
  }
  function updateSlideCounter() { slideCounter.textContent = (state.currentSlide + 1) + ' / ' + state.totalSlides; }
  function updateDayTitle() { dayTitle.textContent = 'Dia ' + dayInfo[state.currentDay - 1].num + ' — ' + dayInfo[state.currentDay - 1].title; }
  function updateNavButtons() { prevBtn.disabled = state.currentSlide === 0; nextBtn.disabled = state.currentSlide === state.totalSlides - 1; }
  function updateHash() { history.replaceState(null, '', '#day' + state.currentDay + 's' + state.currentSlide); }

  // ============================================
  // KEYBOARD
  // ============================================

  function setupKeyboard() {
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      switch (e.key) {
        case 'ArrowRight': case 'PageDown': e.preventDefault(); nextSlide(); break;
        case 'ArrowLeft': case 'PageUp': e.preventDefault(); prevSlide(); break;
        case 'Home': e.preventDefault(); goToFirstSlide(); break;
        case 'End': e.preventDefault(); goToLastSlide(); break;
        case 'f': case 'F': e.preventDefault(); toggleFullscreen(); break;
        case 'm': case 'M': e.preventDefault(); toggleSidebar(); break;
        case 'Escape': if (state.isFullscreen) exitFullscreen(); closeSidebar(); break;
        case '+': case '=': e.preventDefault(); changeFontSize(fontState.step); break;
        case '-': case '_': e.preventDefault(); changeFontSize(-fontState.step); break;
      }
    });
  }

  // ============================================
  // NAV BUTTONS & TOUCH
  // ============================================

  function setupNavButtons() { prevBtn.addEventListener('click', prevSlide); nextBtn.addEventListener('click', nextSlide); }

  function setupTouchNavigation() {
    let startX = 0;
    const vp = document.querySelector('.slide-viewport');
    vp.addEventListener('touchstart', (e) => { startX = e.changedTouches[0].screenX; }, { passive: true });
    vp.addEventListener('touchend', (e) => {
      const diff = startX - e.changedTouches[0].screenX;
      if (Math.abs(diff) > 50) { diff > 0 ? nextSlide() : prevSlide(); }
    }, { passive: true });
  }

  // ============================================
  // SIDEBAR
  // ============================================

  function setupMenuToggle() { document.getElementById('menu-toggle').addEventListener('click', toggleSidebar); }
  function toggleSidebar() {
    if (window.innerWidth <= 1024) { sidebar.classList.toggle('open'); state.sidebarOpen = sidebar.classList.contains('open'); }
    else { sidebar.classList.toggle('collapsed'); }
  }
  function closeSidebar() { if (window.innerWidth <= 1024) { sidebar.classList.remove('open'); state.sidebarOpen = false; } }

  // ============================================
  // FONT SIZE CONTROLS
  // ============================================

  const fontState = { level: 100, min: 70, max: 150, step: 10 };

  function setupFontControls() {
    document.getElementById('font-increase').addEventListener('click', () => changeFontSize(fontState.step));
    document.getElementById('font-decrease').addEventListener('click', () => changeFontSize(-fontState.step));
  }

  function changeFontSize(delta) {
    fontState.level = Math.min(fontState.max, Math.max(fontState.min, fontState.level + delta));
    const scale = fontState.level / 100;
    document.querySelector('.slide-container').style.zoom = scale;
    document.getElementById('font-level').textContent = fontState.level + '%';
  }

  // ============================================
  // FULLSCREEN
  // ============================================

  function toggleFullscreen() { document.fullscreenElement ? exitFullscreen() : enterFullscreen(); }
  function enterFullscreen() { document.documentElement.requestFullscreen().then(() => { state.isFullscreen = true; appContainer.classList.add('fullscreen'); }).catch(() => {}); }
  function exitFullscreen() { if (document.fullscreenElement) document.exitFullscreen().then(() => { state.isFullscreen = false; appContainer.classList.remove('fullscreen'); }).catch(() => {}); }
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) { state.isFullscreen = false; appContainer.classList.remove('fullscreen'); } });

  // ============================================
  // SQL SYNTAX HIGHLIGHTING
  // ============================================

  function highlightAllSQL() {
    slideContainer.querySelectorAll('.code-block').forEach((block) => {
      if (block.dataset.highlighted === 'true') return;
      block.innerHTML = highlightSQL(block.textContent);
      block.dataset.highlighted = 'true';
    });
  }

  function highlightSQL(code) {
    code = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    code = code.replace(/(--[^\n]*)/g, '<span class="sql-comment">$1</span>');
    code = code.replace(/('(?:[^'\\]|\\.)*')/g, '<span class="sql-string">$1</span>');
    code = code.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="sql-number">$1</span>');

    const kw = ['SELECT','FROM','WHERE','INSERT','INTO','VALUES','UPDATE','SET','DELETE','CREATE','ALTER','DROP','TABLE','DATABASE','INDEX','VIEW','AS','ON','AND','OR','NOT','IN','EXISTS','BETWEEN','LIKE','ILIKE','IS','NULL','JOIN','INNER','LEFT','RIGHT','FULL','OUTER','CROSS','GROUP','BY','ORDER','ASC','DESC','HAVING','LIMIT','OFFSET','UNION','ALL','DISTINCT','CASE','WHEN','THEN','ELSE','END','PRIMARY','KEY','FOREIGN','REFERENCES','CONSTRAINT','ADD','COLUMN','CASCADE','RESTRICT','DEFAULT','CHECK','UNIQUE','IF','REPLACE','EXPLAIN','ANALYZE','WITH','RECURSIVE','RETURNING','GRANT','REVOKE','BEGIN','COMMIT','ROLLBACK','RENAME','TO','TRUNCATE','USING','NATURAL'];
    code = code.replace(new RegExp('\\b(' + kw.join('|') + ')\\b', 'gi'), (m) => '<span class="sql-keyword">' + m.toUpperCase() + '</span>');

    const tp = ['INT','INTEGER','BIGINT','SMALLINT','SERIAL','BIGSERIAL','VARCHAR','CHAR','TEXT','BOOLEAN','BOOL','DATE','TIMESTAMP','TIME','DECIMAL','NUMERIC','REAL','FLOAT','DOUBLE','JSON','JSONB','UUID','BYTEA','MONEY'];
    code = code.replace(new RegExp('\\b(' + tp.join('|') + ')\\b', 'gi'), (m) => '<span class="sql-type">' + m.toUpperCase() + '</span>');

    const fn = ['COUNT','SUM','AVG','MIN','MAX','COALESCE','NULLIF','CAST','UPPER','LOWER','LENGTH','TRIM','SUBSTRING','CONCAT','NOW','CURRENT_DATE','CURRENT_TIME','CURRENT_TIMESTAMP','DATE_PART','AGE','TO_CHAR','GENERATE_SERIES','ROW_NUMBER','RANK','DENSE_RANK','OVER','PARTITION','STRING_AGG','ARRAY_AGG'];
    code = code.replace(new RegExp('\\b(' + fn.join('|') + ')\\b', 'gi'), (m) => '<span class="sql-function">' + m.toUpperCase() + '</span>');

    return code;
  }

  // ============================================
  // PACING INDICATOR (invisible to students)
  // Dot in bottom-left corner, only teacher knows
  // Green = on pace, Yellow = slightly off, Red = very off
  // ============================================

  const pacing = {
    startHour: 18, startMin: 0,    // 18:00
    breakHour: 20, breakMin: 0,   // intervalo 19:45
    breakDuration: 15,             // 15 min
    endHour: 22, endMin: 0,        // 22:00
    dot: null,
    timer: null,
  };

  function setupPacing() {
    const dot = document.createElement('div');
    dot.style.cssText = 'position:absolute;bottom:12px;left:12px;width:14px;height:14px;border-radius:50%;z-index:9999;opacity:0.85;transition:background 0.5s;pointer-events:none;box-shadow:0 0 6px rgba(0,0,0,0.9);';
    dot.style.background = '#aaa';
    (document.getElementById('app') || document.body).appendChild(dot);
    pacing.dot = dot;
    pacing.timer = setInterval(updatePacing, 15000);
    updatePacing();
  }

  function getTeachingMinutes() {
    // Total teaching minutes (excluding break)
    const totalMin = (pacing.endHour * 60 + pacing.endMin) - (pacing.startHour * 60 + pacing.startMin) - pacing.breakDuration;
    return totalMin; // 225 min
  }

  function getElapsedTeaching() {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();
    const nowMin = h * 60 + m;
    const startMin = pacing.startHour * 60 + pacing.startMin;
    const breakStart = pacing.breakHour * 60 + pacing.breakMin;
    const breakEnd = breakStart + pacing.breakDuration;
    const endMin = pacing.endHour * 60 + pacing.endMin;

    if (nowMin < startMin) return -1;  // before class
    if (nowMin > endMin) return -2;    // after class

    let elapsed = nowMin - startMin;
    // Subtract break time if past break
    if (nowMin >= breakEnd) {
      elapsed -= pacing.breakDuration;
    } else if (nowMin >= breakStart) {
      // During break — freeze at break start elapsed
      elapsed = breakStart - startMin;
    }
    return elapsed;
  }

  function updatePacing() {
    if (!pacing.dot) return;
    const elapsed = getElapsedTeaching();

    // Outside class hours — dim gray dot
    if (elapsed < 0) { pacing.dot.style.background = '#aaa'; pacing.dot.style.opacity = '0.75'; return; }

    pacing.dot.style.opacity = '0.85';
    const totalMin = getTeachingMinutes();
    const progress = elapsed / totalMin; // 0 to 1

    // Expected slide (0-indexed)
    const expectedSlide = progress * (state.totalSlides - 1);
    const diff = state.currentSlide - expectedSlide;
    const tolerance = state.totalSlides * 0.1; // 10% tolerance

    if (Math.abs(diff) <= tolerance) {
      // On pace — green
      pacing.dot.style.background = '#50fa7b';
    } else if (Math.abs(diff) <= tolerance * 2.5) {
      // Slightly off — yellow
      pacing.dot.style.background = '#f1fa8c';
    } else {
      // Very off — red
      pacing.dot.style.background = '#ff5555';
    }
  }

  // ============================================
  // START
  // ============================================

  const origInit = init;
  function initWithPacing() {
    origInit();
    setupPacing();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initWithPacing);
  else initWithPacing();
})();
