(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------
   * 1. Rotating multilingual "Welcome" in the header
   * ------------------------------------------------------------- */
  (function welcome() {
    var words = ['Welcome', 'Bienvenue', 'Bienvenido', 'Willkommen', 'Benvenuto',
      'Bem-vindo', 'Karibu', 'ようこそ', '환영합니다', 'مرحبا', '欢迎', 'Добро пожаловать'];
    var inEl = document.getElementById('welcomeIn');
    var outEl = document.getElementById('welcomeOut');
    if (!inEl || !outEl || reduceMotion) return;

    var tr = 'opacity 1.8s cubic-bezier(0.32,0.72,0,1), filter 1.8s cubic-bezier(0.32,0.72,0,1), transform 1.8s cubic-bezier(0.32,0.72,0,1)';
    var cur = 0;

    setInterval(function () {
      var prev = cur;
      cur = (cur + 1) % words.length;

      // phase: enter — new word starts blurred/offset with no transition
      outEl.textContent = words[prev];
      inEl.textContent = words[cur];
      inEl.style.transition = 'none';
      inEl.style.opacity = '0';
      inEl.style.filter = 'blur(9px)';
      inEl.style.transform = 'translateY(7px) scale(0.955)';
      outEl.style.transition = 'none';
      outEl.style.opacity = '1';
      outEl.style.filter = 'blur(0px)';
      outEl.style.transform = 'translateY(0) scale(1)';

      // force reflow so the "enter" styles apply before we transition
      void inEl.offsetWidth;

      setTimeout(function () {
        // phase: cross — animate new word in, old word out
        inEl.style.transition = tr;
        inEl.style.opacity = '1';
        inEl.style.filter = 'blur(0px)';
        inEl.style.transform = 'translateY(0) scale(1)';
        outEl.style.transition = tr;
        outEl.style.opacity = '0';
        outEl.style.filter = 'blur(9px)';
        outEl.style.transform = 'translateY(-7px) scale(1.045)';
      }, 50);
    }, 4500);
  })();

  /* ---------------------------------------------------------------
   * 2. Scroll-spy for the top nav and the left minimap
   * ------------------------------------------------------------- */
  (function scrollSpy() {
    var ids = ['about', 'work', 'experience', 'writing'];
    var spies = Array.prototype.slice.call(document.querySelectorAll('[data-spy]'));
    // minimap marks in page order: each section's dash, then its two ticks
    var minimap = document.querySelector('.minimap');
    var marks = minimap ? Array.prototype.map.call(minimap.children, function (el) {
      return el.querySelector('.mm-dash') || el;
    }) : [];

    function setActive(id) {
      // top nav collapses "work" into "about"
      var topId = (id === 'work') ? 'about' : id;
      spies.forEach(function (el) {
        var spy = el.getAttribute('data-spy');
        var match = el.classList.contains('navlink') ? (spy === topId) : (spy === id);
        el.classList.toggle('active', match);
      });
    }

    // where each mark sits on the page: a section's top, then 1/3 and 2/3 of the way to the next one
    function markPositions() {
      var tops = ids.map(function (id) {
        var el = document.getElementById(id);
        return el ? el.getBoundingClientRect().top + window.scrollY : 0;
      });
      var pos = [];
      for (var i = 0; i < tops.length; i++) {
        pos.push(tops[i]);
        if (i < tops.length - 1) {
          var gap = tops[i + 1] - tops[i];
          pos.push(tops[i] + gap / 3, tops[i] + gap * 2 / 3);
        }
      }
      return { tops: tops, pos: pos };
    }

    var current = '';
    var ticking = false;
    function update() {
      ticking = false;
      var m = markPositions();
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      var y = Math.min(window.scrollY, max);
      var line = y + 110; // just under the sticky header
      var atEnd = y >= max - 2;
      // the scroll position at which each mark is reached (its spot meets the header), capped at the bottom of the page
      var at = m.pos.map(function (v) { return Math.max(0, Math.min(max, v - 110)); });
      var last = at.length - 1;

      // continuous progress through the marks, e.g. 3.4 = 40% of the way from mark 3 to mark 4
      var p = last;
      for (var k = 0; k < last; k++) {
        if (y < at[k + 1]) {
          p = k + Math.max(0, (y - at[k]) / Math.max(1, at[k + 1] - at[k]));
          break;
        }
      }
      marks.forEach(function (el, k) {
        el.style.setProperty('--fill', Math.max(0, Math.min(1, p - k + 1)).toFixed(3));
      });

      var found = 'about';
      for (var i = 0; i < ids.length; i++) if (line >= m.tops[i]) found = ids[i];
      if (atEnd) found = ids[ids.length - 1];
      if (found !== current) { current = found; setActive(found); }
    }
    function onScroll() {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  })();

  /* ---------------------------------------------------------------
   * 3. Slide-in detail panel (Books / Résumé)
   * ------------------------------------------------------------- */
  (function panels() {
    var shell = document.getElementById('shell');
    var detail = document.getElementById('detail');
    var books = document.getElementById('det-books');
    var resume = document.getElementById('det-resume');

    function open(which) {
      if (books) books.style.display = (which === 'resume') ? 'none' : 'block';
      if (resume) resume.style.display = (which === 'resume') ? 'block' : 'none';
      shell.classList.toggle('on-resume', which === 'resume');
      shell.classList.add('stage-open');
      detail.setAttribute('aria-hidden', 'false');
    }
    function close() {
      shell.classList.remove('stage-open');
      detail.setAttribute('aria-hidden', 'true');
    }

    document.querySelectorAll('[data-open]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        open(el.getAttribute('data-open'));
      });
    });
    document.querySelectorAll('[data-close]').forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); close(); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
    });
  })();

  /* ---------------------------------------------------------------
   * 3b. "For fun" menu: tap to open on touch screens
   * ------------------------------------------------------------- */
  (function funMenu() {
    var wrap = document.querySelector('.funwrap');
    var btn = wrap && wrap.querySelector('.funtrigger');
    if (!btn) return;
    function set(open) {
      wrap.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      set(!wrap.classList.contains('open'));
    });
    wrap.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { set(false); btn.blur(); });
    });
    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) set(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') set(false);
    });
  })();

  /* ---------------------------------------------------------------
   * 4. Time Machine books carousel — infinite loop
   * ------------------------------------------------------------- */
  (function timeMachine() {
    var books = [
      { t: 'Project Hail Mary', a: 'Andy Weir', d: "A lone astronaut wakes up with no memory on a last-chance mission to save Earth from a microbe that is dimming the sun." },
      { t: 'Shoe Dog', a: 'Phil Knight', d: "Phil Knight's memoir of turning a $50 loan and a crate of Japanese running shoes into Nike." },
      { t: "King Leopold's Ghost", a: 'Adam Hochschild', d: "How Belgium's King Leopold II plundered the Congo for rubber and ivory, and the activists who exposed him." },
      { t: 'There Is No Antimemetics Division', a: 'QNTM', d: "A secret agency fights ideas that erase themselves from memory, including the ones attacking the agency itself." },
      { t: 'Russia and the West Under Lenin and Stalin', a: 'George F. Kennan', d: "George F. Kennan's history of how the Soviet Union and the Western powers dealt with each other from 1917 to 1945." },
      { t: 'To Kill a Mockingbird', a: 'Harper Lee', d: "A girl in 1930s Alabama watches her father defend a Black man falsely accused of a crime." }
    ];
    var N = books.length;
    var cards = Array.prototype.slice.call(document.querySelectorAll('[data-tm-card]'));
    var titleEl = document.getElementById('tmTitle');
    var authorEl = document.getElementById('tmAuthor');
    var descEl = document.getElementById('tmDesc');
    var wrap = document.getElementById('tmwrap');
    if (!cards.length || !wrap) return;

    var front = 0;

    function render() {
      cards.forEach(function (card, i) {
        var depth = ((i - front) % N + N) % N;
        card.style.transform = 'translateY(' + (-depth * 28) + 'px) translateZ(' + (-depth * 240) + 'px)';
        card.style.opacity = Math.max(0.12, 1 - depth * 0.17).toFixed(2);
        card.style.zIndex = String(50 - depth);
        card.style.setProperty('--dim', Math.min(0.72, depth * 0.16).toFixed(2));
      });
      if (titleEl) titleEl.textContent = books[front].t;
      authorEl.textContent = books[front].a;
      if (descEl) descEl.textContent = books[front].d;
    }

    // Books change only when the visitor clicks, scrolls or uses the arrows.
    function go(i) { front = ((i % N) + N) % N; render(); }

    // click a card to bring it forward
    cards.forEach(function (card) {
      card.addEventListener('click', function () { go(parseInt(card.getAttribute('data-tm-card'), 10)); });
    });
    // up / down buttons
    document.querySelectorAll('[data-tm]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        go(front + (btn.getAttribute('data-tm') === 'older' ? 1 : -1));
      });
    });
    // wheel inside the carousel steps through the stack
    var lock = 0;
    wrap.addEventListener('wheel', function (e) {
      var now = Date.now();
      if (lock && now - lock < 340) { e.preventDefault(); return; }
      lock = now;
      go(front + (e.deltaY > 0 ? 1 : -1));
      e.preventDefault();
    }, { passive: false });

    render();
  })();
})();
