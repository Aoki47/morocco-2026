/* mobile.js - smartphone chrome: slim bar, bottom tab bar, bottom sheets, map guard, day swipe/progress.
   Everything here is inert at widths > 768px (the elements are display:none via CSS). */
(function () {
  'use strict';
  var C = window.C;
  if (!C) return;
  var mq = window.matchMedia ? matchMedia('(max-width: 768px)') : { matches: false };
  C.isMobile = function () { return !!mq.matches; };

  var ICON = {
    top: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    days: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M4 10h16M9 3v4M15 3v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    map: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="10" r="2.4" fill="currentColor"/></svg>',
    gallery: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="9" cy="10" r="1.6" fill="currentColor"/><path d="M4 17l5-4.5 3.5 3 3-2.5L20 17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    tone: '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M5 5h14v10H11l-4 4v-4H5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9 9h6M9 12h3.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  var STAR = '<svg viewBox="0 0 32 32" width="20" height="20" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8"><rect x="7" y="7" width="18" height="18"/><rect x="7" y="7" width="18" height="18" transform="rotate(45 16 16)"/><circle cx="16" cy="16" r="3" fill="currentColor"/></g></svg>';

  /* ---------- bottom sheet ---------- */
  var sheet = null, sheetBody, sheetTitle, sheetPanel, sheetOpen = false, lastFocus = null;
  function buildSheet() {
    sheet = C.el('div', { class: 'sheet', hidden: '' });
    sheet.innerHTML = '<div class="sheet-bg"></div><div class="sheet-panel" role="dialog" aria-modal="true" aria-labelledby="sheetT"><div class="sheet-grab" aria-hidden="true"><i></i></div><h2 class="sheet-t" id="sheetT"></h2><div class="sheet-body"></div></div>';
    document.body.appendChild(sheet);
    sheetPanel = C.$('.sheet-panel', sheet); sheetBody = C.$('.sheet-body', sheet); sheetTitle = C.$('.sheet-t', sheet);
    C.$('.sheet-bg', sheet).addEventListener('click', closeSheet);
    document.addEventListener('keydown', function (e) { if (sheetOpen && e.key === 'Escape') closeSheet(); });
    /* drag down to close (from the grab handle/title, or the body when scrolled to top) */
    var sy = 0, dy = 0, drag = false, fromBody = false;
    sheetPanel.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { drag = false; return; }
      sy = e.touches[0].clientY; dy = 0; drag = true;
      fromBody = !!e.target.closest('.sheet-body');
    }, { passive: true });
    sheetPanel.addEventListener('touchmove', function (e) {
      if (!drag) return;
      dy = e.touches[0].clientY - sy;
      if (fromBody && (sheetBody.scrollTop > 0 || dy < 0)) { dy = 0; return; }
      if (dy > 0) { sheetPanel.style.transition = 'none'; sheetPanel.style.transform = 'translateY(' + dy + 'px)'; }
    }, { passive: true });
    sheetPanel.addEventListener('touchend', function () {
      if (!drag) return; drag = false;
      sheetPanel.style.transition = ''; sheetPanel.style.transform = '';
      if (dy > 90) closeSheet();
    }, { passive: true });
  }
  function openSheet(title, fill, cls) {
    if (!sheet) buildSheet();
    sheetTitle.textContent = title; sheetBody.innerHTML = ''; fill(sheetBody);
    sheet.className = 'sheet ' + (cls || '');
    lastFocus = document.activeElement;
    sheet.hidden = false; sheetOpen = true;
    document.documentElement.classList.add('sheet-open');
    requestAnimationFrame(function () { requestAnimationFrame(function () { sheet.classList.add('on'); }); });
    var f = C.$('[aria-checked="true"], .cur', sheetBody) || C.$('a, button', sheetBody);
    if (f) try { f.focus({ preventScroll: true }); } catch (e) {}
    if (f && f.scrollIntoView) try { f.scrollIntoView({ block: 'center' }); } catch (e) {}
  }
  function closeSheet() {
    if (!sheetOpen) return;
    sheetOpen = false; sheet.classList.remove('on');
    document.documentElement.classList.remove('sheet-open');
    setTimeout(function () { if (!sheetOpen) sheet.hidden = true; }, 260);
    if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  C.closeSheet = closeSheet;

  function daysSheet(body) {
    var cur = C.curDay ? C.curDay.day : 0, list = C.el('div', { class: 'sheet-days' });
    C.days().forEach(function (d) {
      var a = C.el('a', { class: 'sd' + (d.day === cur ? ' cur' : ''), href: 'day.html?d=' + d.day });
      var im = C.el('span', { class: 'sd-img' }), cp = C.coverFor(d);
      if (cp) im.appendChild(C.img(cp, 'thumb'));
      var tx = C.el('span', { class: 'sd-b' }, [
        C.el('span', { class: 'sd-k', text: 'DAY ' + C.pad(d.day) + ' · ' + C.fmtDate(d.date) + ' ' + C.weekday(d.date) }),
        C.bind(C.el('span', { class: 'sd-t' }), function () { return C.dayTitle(d); })
      ]);
      a.appendChild(im); a.appendChild(tx); list.appendChild(a);
    });
    body.appendChild(list);
  }
  function toneSheet(body) {
    var list = C.el('div', { class: 'sheet-tones', role: 'radiogroup', 'aria-label': '文体' });
    C.tones.forEach(function (t) {
      var b = C.el('button', { type: 'button', class: 'st', role: 'radio', 'aria-checked': String(t.key === C.tone), 'data-k': t.key });
      b.innerHTML = '<span class="st-l">' + C.esc(t.label) + '</span><span class="st-c">' + ICON.check + '</span>';
      b.addEventListener('click', function () {
        C.setTone(t.key);
        C.$$('.st', list).forEach(function (x) { x.setAttribute('aria-checked', String(x.dataset.k === t.key)); });
        setTimeout(closeSheet, 220);
      });
      list.appendChild(b);
    });
    body.appendChild(list);
  }

  /* ---------- slim bar + tab bar ---------- */
  C.mobile = function (pg) {
    var tabs = {};
    var tb = C.el('nav', { class: 'tabbar', 'aria-label': 'メインメニュー' });
    function tab(key, label, icon, href) {
      var t = C.el(href ? 'a' : 'button', { class: 'tab' + (key === pg ? ' cur' : ''), html: icon + '<span>' + label + '</span>' });
      if (href) t.setAttribute('href', href); else t.setAttribute('type', 'button');
      if (key === pg) t.setAttribute('aria-current', 'page');
      tabs[key] = t; tb.appendChild(t); return t;
    }
    tab('top', 'Top', ICON.top, 'index.html');
    tab('day', 'Days', ICON.days).addEventListener('click', function () { openSheet('Days', daysSheet, 'sheet-days-w'); });
    tab('map', 'Map', ICON.map, 'index.html#map');
    tab('gallery', 'Gallery', ICON.gallery, 'gallery.html');
    tab('tone', '文体', ICON.tone).addEventListener('click', function () { openSheet('文体をえらぶ', toneSheet, 'sheet-tone-w'); });
    document.body.appendChild(tb);

    var bar = C.el('div', { class: 'mbar' });
    bar.innerHTML = '<a class="mbar-logo" href="index.html" aria-label="トップへ">' + STAR + '<b>MAROC</b><em>2026</em></a><span class="mbar-t" id="mbarT"></span>';
    document.body.appendChild(bar);
    if (pg === 'gallery') C.$('#mbarT', bar).textContent = 'Gallery';

    /* hide on scroll down, show on scroll up */
    var last = window.scrollY, ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var y = window.scrollY, d = y - last;
        if (y < 40) { document.body.classList.remove('bar-hidden'); last = y; return; }
        if (Math.abs(d) < 6) return;
        document.body.classList.toggle('bar-hidden', d > 0 && y > 90);
        last = y;
      });
    }, { passive: true });
  };

  /* ---------- day page extras ---------- */
  C.mobileDay = function (day, days, idx, art) {
    C.curDay = day;
    var t = C.$('#mbarT');
    if (t) C.bind(t, function () { return 'DAY ' + C.pad(day.day) + ' ' + C.dayTitle(day); });
    var prog = C.el('div', { class: 'mprog', 'aria-hidden': 'true' }, [C.el('i')]);
    document.body.appendChild(prog);
    var bar = prog.firstChild, tick = false;
    function upd() {
      tick = false;
      var r = art.getBoundingClientRect(), vh = window.innerHeight;
      var p = (vh * 0.4 - r.top) / Math.max(1, r.height);
      bar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, p)) + ')';
    }
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
    window.addEventListener('resize', upd); upd();

    /* swipe left/right on the article to move between days */
    var s = null;
    function scale() { return window.visualViewport ? window.visualViewport.scale : 1; }
    art.addEventListener('touchstart', function (e) {
      if (!C.isMobile() || e.touches.length !== 1 || scale() > 1.02) { s = null; return; }
      s = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
    }, { passive: true });
    art.addEventListener('touchend', function (e) {
      if (!s) return; var tt = e.changedTouches[0], g = s; s = null;
      if (!tt || scale() > 1.02) return;
      var dx = tt.clientX - g.x, dy = tt.clientY - g.y;
      if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 2.2 && Date.now() - g.t < 650) {
        var to = days[idx + (dx < 0 ? 1 : -1)];
        if (to) location.href = 'day.html?d=' + to.day;
      }
    }, { passive: true });
    art.addEventListener('touchcancel', function () { s = null; }, { passive: true });
  };

  /* ---------- map guard: tap to operate ---------- */
  var guards = [];
  C.mapGuard = function (el, map) {
    if (!C.isMobile()) return;
    var sh = C.el('button', { type: 'button', class: 'map-shield', 'aria-label': '地図を操作する', html: '<span>タップで操作</span>' });
    function on() { el.classList.add('guarded'); if (!sh.parentNode) el.appendChild(sh); }
    function off() { el.classList.remove('guarded'); if (sh.parentNode) sh.parentNode.removeChild(sh); }
    sh.addEventListener('click', function (e) { e.stopPropagation(); off(); try { map.invalidateSize(); } catch (x) {} });
    on(); guards.push({ el: el, on: on });
  };
  document.addEventListener('touchstart', function (e) {
    guards.forEach(function (g) { if (!g.el.contains(e.target)) g.on(); });
  }, { passive: true });
})();
