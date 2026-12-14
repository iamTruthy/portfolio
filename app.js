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
    var marks = Array.prototype.slice.call(document.querySelectorAll('[data-spy]'));

    function setActive(id) {
      // top nav collapses "work" into "about"
      var topId = (id === 'work') ? 'about' : id;
      marks.forEach(function (el) {
        var spy = el.getAttribute('data-spy');
        var match = el.classList.contains('navlink') ? (spy === topId) : (spy === id);
        el.classList.toggle('active', match);
      });
    }

    var current = '';
    function onScroll() {
      var found = 'about';
      for (var i = 0; i < ids.length; i++) {
        var el = document.getElementById(ids[i]);
        if (el && el.getBoundingClientRect().top <= 110) found = ids[i];
      }
      if ((window.innerHeight + window.scrollY) >= (document.documentElement.scrollHeight - 2)) {
        found = ids[ids.length - 1];
      }
      if (found !== current) { current = found; setActive(found); }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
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
