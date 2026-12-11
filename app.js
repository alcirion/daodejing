/* app.js */
(function () {
  'use strict';

  var DATA     = window.DDJ || { chapters: {}, partial: [] };
  var CHAPTERS = DATA.chapters;
  var PARTIAL  = DATA.partial || [];
  var TOTAL    = 81;

  var rootEl   = document.documentElement;
  var view     = document.getElementById('view');
  var thread   = document.getElementById('thread');
  var barFill  = document.querySelector('#progress i');
  var btnSize  = document.getElementById('btn-size');
  var btnLh    = document.getElementById('btn-lh');
  var btnTheme = document.getElementById('btn-theme');
  var btnSil   = document.getElementById('btn-silence');

  var SIZES  = ['s', 'm', 'l'];
  var LHS    = ['tight', 'loose', 'looser'];
  var THEMES = ['auto', 'light', 'dark'];

  var store = {
    get: function (k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  var state = {
    theme: store.get('ddj.theme', 'auto'),
    size:  store.get('ddj.size',  'm'),
    lh:    store.get('ddj.lh',    'loose'),
    last:  parseInt(store.get('ddj.last', '0'), 10) || 0
  };

  /* ---------- helpers ---------- */

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function emph(s) {
    return s.replace(/\b(alas|ah)(!?)/gi, '<em>$1$2</em>');
  }

  function cycle(list, current) {
    var i = list.indexOf(current);
    return list[(i + 1) % list.length];
  }

  /* ---------- settings ---------- */

  function applySettings() {
    rootEl.dataset.theme = state.theme;
    rootEl.dataset.size  = state.size;
    rootEl.dataset.lh    = state.lh;

    store.set('ddj.theme', state.theme);
    store.set('ddj.size',  state.size);
    store.set('ddj.lh',    state.lh);

    btnSize.style.fontSize = { s: '11px', m: '13px', l: '15px' }[state.size];
    btnSize.title = 'Text size: ' + state.size.toUpperCase();
    btnLh.title   = 'Line spacing: ' + state.lh;
    btnTheme.textContent = state.theme === 'auto' ? '◐' : state.theme === 'light' ? '☀' : '☾';
    btnTheme.title = 'Theme: ' + state.theme;
    btnSil.textContent = document.body.classList.contains('silence') ? '●' : '○';

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      var dark = state.theme === 'dark' ||
        (state.theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      meta.setAttribute('content', dark ? '#12130F' : '#F6F3EA');
    }
  }

  function toggleSilence() {
    document.body.classList.toggle('silence');
    applySettings();
  }

  /* ---------- thread ---------- */

  (function buildThread() {
    var frag = document.createDocumentFragment();
    for (var i = 1; i <= TOTAL; i++) {
      var a = document.createElement('a');
      a.href = '#/' + i;
      a.className = 'tick' + (CHAPTERS[i] ? '' : ' off');
      a.dataset.n = i;
      a.tabIndex = -1;
      a.innerHTML = '<span class="tl">' + i + '</span>';
      frag.appendChild(a);
    }
    thread.appendChild(frag);
  })();

  /* ---------- views ---------- */

  function viewCover() {
    var resume = state.last
      ? '<p class="resume"><a href="#/' + state.last + '">continue at ' + state.last + '</a></p>'
      : '';

    return '<section class="cover">' +
      '<div class="glyph" aria-hidden="true">道</div>' +
      '<h1>' +
        '<span class="pinyin">Lăozǐ</span>' +
        '<span class="title">Dàodéjīng</span>' +
      '</h1>' +
      '<p class="epi">A Way that can be defined,<br>is not the eternal Way.</p>' +
      '<p class="enter"><a href="#/index">eighty-one &darr;</a></p>' +
      resume +
    '</section>';
  }

  function viewIndex() {
    var items = '';
    for (var i = 1; i <= TOTAL; i++) {
      if (CHAPTERS[i]) {
        var cur = i === state.last ? ' cur' : '';
        items += '<li><a class="on' + cur + '" href="#/' + i + '">' + i + '</a></li>';
      } else {
        items += '<li><span class="off">' + i + '</span></li>';
      }
    }

    return '<section class="index-view">' +
      '<h1>eighty-one chapters</h1>' +
      '<ol class="numerals">' + items + '</ol>' +
      '<p class="keys">&larr; &rarr; turn chapters<br>esc back to index<br>s silence</p>' +
    '</section>';
  }

  function viewChapter(n) {
    var lines = CHAPTERS[n];
    var body;

    if (lines) {
      body = '<div class="verse">' +
        lines.map(function (l) {
          return '<span class="ln">' + emph(esc(l)) + '</span>';
        }).join('') +
      '</div>';
      if (PARTIAL.indexOf(n) !== -1) {
        body += '<p class="more" aria-hidden="true">&hellip;</p>';
      }
    } else {
      body = '<p class="awaits">This chapter awaits.</p>';
    }

    var prev = n > 1 ? '<a href="#/' + (n - 1) + '" rel="prev">&larr; ' + (n - 1) + '</a>' : '<span></span>';
    var next = n < TOTAL ? '<a href="#/' + (n + 1) + '" rel="next">' + (n + 1) + ' &rarr;</a>' : '<span></span>';

    return '<article class="chapter" data-n="' + n + '">' +
      '<h1 class="sr-only">Chapter ' + n + '</h1>' +
      '<div class="reading">' +
        '<div class="ghost" aria-hidden="true">' + n + '</div>' +
        body +
      '</div>' +
      '<nav class="chapnav" aria-label="Chapters">' +
        prev +
        '<a class="idx" href="#/index">eighty-one</a>' +
        next +
      '</nav>' +
    '</article>';
  }

  /* ---------- routing ---------- */

  function parseRoute() {
    var h = location.hash;
    if (h === '' || h === '#' || h === '#/') return { v: 'cover' };
    if (h === '#/index') return { v: 'index' };
    var m = h.match(/^#\/(\d{1,2})$/);
    if (m) {
      var n = parseInt(m[1], 10);
      if (n >= 1 && n <= TOTAL) return { v: 'chapter', n: n };
    }
    return { v: 'cover' };
  }

  function render() {
    var r = parseRoute();

    if (r.v === 'cover')      view.innerHTML = viewCover();
    else if (r.v === 'index') view.innerHTML = viewIndex();
    else                      view.innerHTML = viewChapter(r.n);

    document.body.classList.toggle('on-cover', r.v === 'cover');

    var n = r.v === 'chapter' ? r.n : 0;

    var ticks = thread.children;
    for (var i = 0; i < ticks.length; i++) {
      ticks[i].classList.toggle('cur', parseInt(ticks[i].dataset.n, 10) === n);
    }

    barFill.style.width = n ? (n / TOTAL * 100) + '%' : '0';

    document.title = n
      ? 'Dàodéjīng ' + n + ' · Lăozǐ'
      : (r.v === 'index' ? 'eighty-one · Dàodéjīng' : 'Lăozǐ · Dàodéjīng');

    if (n) {
      state.last = n;
      store.set('ddj.last', n);
    }

    window.scrollTo(0, 0);
  }

  /* ---------- events ---------- */

  btnSize.addEventListener('click', function () {
    state.size = cycle(SIZES, state.size);
    applySettings();
  });

  btnLh.addEventListener('click', function () {
    state.lh = cycle(LHS, state.lh);
    applySettings();
  });

  btnTheme.addEventListener('click', function () {
    state.theme = cycle(THEMES, state.theme);
    applySettings();
  });

  btnSil.addEventListener('click', toggleSilence);

  /* cover exit: the glyph recedes */
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#/"]') : null;
    if (!a) return;

    var glyph = document.querySelector('.cover .glyph');
    if (!glyph) return;

    e.preventDefault();
    var href = a.getAttribute('href');
    glyph.classList.add('out');
    setTimeout(function () { location.hash = href; }, 320);
  });

  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (document.body.classList.contains('silence')) {
      document.body.classList.remove('silence');
      applySettings();
      if (e.key.toLowerCase() === 's') { e.preventDefault(); return; }
    }

    var r = parseRoute();

    if (e.key === 'ArrowRight') {
      if (r.v === 'chapter' && r.n < TOTAL) { e.preventDefault(); location.hash = '#/' + (r.n + 1); }
      else if (r.v === 'cover') { e.preventDefault(); location.hash = '#/index'; }
    } else if (e.key === 'ArrowLeft') {
      if (r.v === 'chapter' && r.n > 1) { e.preventDefault(); location.hash = '#/' + (r.n - 1); }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      location.hash = r.v === 'index' ? '#/' : '#/index';
    } else if (e.key.toLowerCase() === 's') {
      e.preventDefault();
      toggleSilence();
    } else if (e.key === 'Home' || e.key.toLowerCase() === 'g') {
      e.preventDefault();
      location.hash = '#/';
    }
  });

  window.addEventListener('hashchange', render);

  /* ---------- boot ---------- */

  applySettings();
  render();
})();
