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
  // Continuous progress through a minimap's marks, spread over the whole scroll range so every
  // bit of scrolling moves it. pos = each mark's spot in the content, y = how far it is scrolled,
  // max = how far it can scroll. Returns e.g. 3.4 = 40% of the way from mark 3 to mark 4.
  function markProgress(pos, y, max) {
    var last = pos.length - 1;
    var span = Math.max(1, pos[last] - pos[0]);
    var at = pos.map(function (v) { return max * (v - pos[0]) / span; });
    for (var k = 0; k < last; k++) {
      if (y < at[k + 1]) return k + Math.max(0, (y - at[k]) / Math.max(1, at[k + 1] - at[k]));
    }
    return last;
  }
  // a section's top, then 1/3 and 2/3 of the way to the next one
  function withTicks(tops) {
    var pos = [];
    for (var i = 0; i < tops.length; i++) {
      pos.push(tops[i]);
      if (i < tops.length - 1) {
        var gap = tops[i + 1] - tops[i];
        pos.push(tops[i] + gap / 3, tops[i] + gap * 2 / 3);
      }
    }
    return pos;
  }
  // a minimap's marks in order: each section's dash, then its ticks
  function mapMarks(nav) {
    return nav ? Array.prototype.map.call(nav.children, function (el) {
      return el.querySelector('.mm-dash') || el;
    }) : [];
  }
  function paint(marks, p) {
    marks.forEach(function (el, k) {
      el.style.setProperty('--fill', Math.max(0, Math.min(1, p - k + 1)).toFixed(3));
    });
  }

  /* ---------------------------------------------------------------
   * 2. Scroll-spy for the top nav and the left minimap
   * ------------------------------------------------------------- */
  (function scrollSpy() {
    var ids = ['about', 'work', 'experience', 'writing'];
    var spies = Array.prototype.slice.call(document.querySelectorAll('[data-spy]'));
    var marks = mapMarks(document.querySelector('.minimap:not(.res-map)'));

    function setActive(id) {
      // top nav collapses "work" into "about"
      var topId = (id === 'work') ? 'about' : id;
      spies.forEach(function (el) {
        var spy = el.getAttribute('data-spy');
        var match = el.classList.contains('navlink') ? (spy === topId) : (spy === id);
        el.classList.toggle('active', match);
      });
    }

    var current = '';
    var ticking = false;
    function update() {
      ticking = false;
      var tops = ids.map(function (id) {
        var el = document.getElementById(id);
        return el ? el.getBoundingClientRect().top + window.scrollY : 0;
      });
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      var y = Math.min(window.scrollY, max);
      var p = markProgress(withTicks(tops), y, max);
      paint(marks, p);
      // the section whose dash was passed last (marks run dash, tick, tick, dash, ...)
      var found = ids[Math.min(ids.length - 1, Math.floor((p + 0.001) / 3))];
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
   * 2b. The résumé panel's own minimap, following the panel's scroll
   * ------------------------------------------------------------- */
  (function resumeSpy() {
    var detail = document.getElementById('detail');
    var nav = document.querySelector('.res-map');
    if (!detail || !nav) return;
    var ids = ['res-exp', 'res-skills', 'res-edu'];
    var marks = mapMarks(nav);
    var dashes = Array.prototype.slice.call(nav.querySelectorAll('.mm-dash'));
    var ticking = false;
    function update() {
      ticking = false;
      var base = detail.getBoundingClientRect().top - detail.scrollTop;
      var tops = ids.map(function (id) {
        var el = document.getElementById(id);
        return el ? el.getBoundingClientRect().top - base : 0;
      });
      var max = Math.max(1, detail.scrollHeight - detail.clientHeight);
      var y = Math.min(detail.scrollTop, max);
      var p = markProgress(withTicks(tops), y, max);
      paint(marks, p);
      var found = Math.min(ids.length - 1, Math.floor((p + 0.001) / 3));
      dashes.forEach(function (d, i) { d.classList.toggle('active', i === found); });
    }
    function onScroll() {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }
    detail.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    // the résumé starts at the top each time it opens
    document.querySelectorAll('[data-open="resume"]').forEach(function (el) {
      el.addEventListener('click', function () { detail.scrollTop = 0; onScroll(); });
    });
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

    var isOpen = function () { return shell.classList.contains('stage-open'); };
    var hasPanelEntry = function () { try { return !!(history.state && history.state.panel); } catch (e) { return false; } };

    // A side page is its own history entry, so the phone's back swipe or the back button closes it
    function open(which) {
      try {
        if (isOpen()) history.replaceState({ panel: which }, '');
        else history.pushState({ panel: which }, '');
      } catch (e) {}
      show(which);
    }
    function close() {
      if (isOpen() && hasPanelEntry()) { history.back(); return; } // popstate below hides it
      hide();
    }
    function show(which) {
      if (books) books.style.display = (which === 'resume') ? 'none' : 'block';
      if (resume) resume.style.display = (which === 'resume') ? 'block' : 'none';
      shell.classList.toggle('on-resume', which === 'resume');
      shell.classList.add('stage-open');
      detail.setAttribute('aria-hidden', 'false');
    }
    function hide() {
      shell.classList.remove('stage-open');
      detail.setAttribute('aria-hidden', 'true');
    }
    window.addEventListener('popstate', function (e) {
      var p = e.state && e.state.panel;
      if (p) show(p);
      else if (isOpen()) hide();
    });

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
      if (e.key === 'Escape' && isOpen()) close();
    });
    // a mouse's own back button (button 3), handled here too so it never skips past the side page
    document.addEventListener('mouseup', function (e) {
      if (e.button === 3 && isOpen()) { e.preventDefault(); close(); }
    });
    // the header menu stays visible on the side pages: its links take you back to the main page
    document.querySelectorAll('header .navlink').forEach(function (el) {
      el.addEventListener('click', function () {
        if (!isOpen()) return;
        try { history.replaceState(null, ''); } catch (e) {} // the link's own jump replaces the side page
        hide();
      });
    });
  })();

  /* ---------------------------------------------------------------
   * 3a. Phone menu: the nav links live in a dropdown under "Menu"
   * ------------------------------------------------------------- */
  (function phoneMenu() {
    var header = document.querySelector('header');
    var btn = header && header.querySelector('.menubtn');
    var nav = header && header.querySelector('.mainnav');
    if (!btn || !nav) return;
    function set(open) {
      header.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      set(!header.classList.contains('menu-open'));
    });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { set(false); });
    });
    document.addEventListener('click', function (e) {
      if (!header.contains(e.target)) set(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') set(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 620) set(false);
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

  /* ---------------------------------------------------------------
   * 5. Books poll: one vote per visitor (IP + device), counted by /api/poll
   * ------------------------------------------------------------- */
  (function booksPoll() {
    var card = document.getElementById('bkpoll');
    if (!card) return;
    var note = document.getElementById('bkpollNote');
    var opts = card.querySelectorAll('[data-vote]');
    var device = '', mine = null, busy = false, loaded = false;
    try {
      device = localStorage.getItem('jk-device') || '';
      if (!device) {
        device = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2, 12));
        localStorage.setItem('jk-device', device);
      }
      mine = localStorage.getItem('jk-poll-vote');
    } catch (e) {}

    function show(counts) {
      var p = counts ? counts.physical : (mine === 'physical' ? 1 : 0);
      var e = counts ? counts.ebook : (mine === 'ebook' ? 1 : 0);
      var total = p + e;
      var pctP = total ? Math.round(p * 100 / total) : 0;
      var pct = { physical: pctP, ebook: total ? 100 - pctP : 0 };
      card.classList.toggle('voted', !!mine);
      opts.forEach(function (b) {
        var c = b.getAttribute('data-vote');
        b.classList.toggle('mine', mine === c);
        b.setAttribute('aria-pressed', mine === c ? 'true' : 'false');
        b.querySelector('.bkpoll-fill').style.width = mine ? pct[c] + '%' : '0';
        b.querySelector('.bkpoll-pct').textContent = pct[c] + '%';
      });
      note.textContent = !mine ? 'Tap a sticker to vote' : (counts ? total + (total === 1 ? ' vote' : ' votes') : 'Thanks for voting');
    }

    function load() {
      if (loaded) return; loaded = true;
      fetch('/api/poll?device=' + encodeURIComponent(device), { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d) return;
          if (d.mine) { mine = d.mine; try { localStorage.setItem('jk-poll-vote', mine); } catch (e) {} }
          show(mine ? d : null);
        })
        .catch(function () {});
    }

    opts.forEach(function (b) {
      b.addEventListener('click', function () {
        if (mine || busy) return;
        busy = true;
        mine = b.getAttribute('data-vote');
        show(null);
        fetch('/api/poll', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ choice: mine, device: device }) })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (d) {
            if (d && d.mine) mine = d.mine; // an earlier vote from this visitor wins
            try { localStorage.setItem('jk-poll-vote', mine); } catch (e) {}
            show(d);
          })
          .catch(function () {})
          .then(function () { busy = false; });
      });
    });

    show(null);
    // fetch the counts the first time the books page opens
    document.querySelectorAll('[data-open="books"]').forEach(function (el) { el.addEventListener('click', load); });
    if (history.state && history.state.panel === 'books') load();
  })();
})();
