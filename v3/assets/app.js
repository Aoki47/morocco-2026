/* v3 app.js - shell: tone switcher, curtain transition, nav, sheets, scroll helpers */
(function () {
  'use strict';
  var V = window.V3, $ = V.$, $$ = V.$$, esc = V.esc;
  var KEY = 'moroccoV3Tone';
  var ORDER = ['funny', 'serious', 'travelogue', 'sawaki', 'hardboiled', 'kansai'];
  var META = {
    funny: { color: '#ff4f8b', ink: '#ffffff', name: 'ポップ雑誌風' },
    serious: { color: '#0c0c0c', ink: '#ffffff', name: 'ドキュメンタリー' },
    travelogue: { color: '#e6d2a8', ink: '#3a2c1e', name: 'ガイドブック' },
    sawaki: { color: '#ebe3cf', ink: '#1d1b18', name: '縦書きエッセイ' },
    hardboiled: { color: '#050505', ink: '#e8e2d0', name: 'ノワール' },
    kansai: { color: '#8de055', ink: '#12351a', name: 'トークルーム' }
  };
  var LAYOUTS = ['ranking', 'documentary', 'guide', 'vertical', 'noir', 'chat'];
  var EDS = {}, avail = [], cur = null, busy = false, pending = null;
  var app = $('#app'), body = document.body, curtain = $('#curtain'), sheetEl = null;

  function init() {
    var src = window.EDITIONS || {};
    ORDER.forEach(function (k) { var e = src[k]; if (e && typeof e === 'object') { if (LAYOUTS.indexOf(e.layout) < 0) e.layout = 'guide'; e.key = k; EDS[k] = e; avail.push(k); } });
    V.hydrate(app);
    buildChrome();
    if (!avail.length) { app.innerHTML = '<div class="empty"><p>表示できる編集版が見つかりません。</p><p><a href="../index.html">通常版はこちら</a></p></div>'; return; }
    var q = null; try { q = new URLSearchParams(location.search).get('tone'); } catch (e) {}
    var t = q && EDS[q] ? q : V.store.get(KEY);
    if (!EDS[t]) t = EDS.funny ? 'funny' : avail[0];
    if (q && EDS[q]) V.store.set(KEY, q);
    mount(t); setUrl(t);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () { onScroll(); });
    document.addEventListener('click', onNav);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });
  }

  /* ---------- chrome ---------- */
  function buildChrome() {
    var hdr = $('#hdr');
    var seg = avail.map(function (k) { return '<button type="button" class="seg-b" data-tone="' + k + '" aria-pressed="false" style="--tc:' + META[k].color + '"><i></i>' + esc(EDS[k].label || k) + '</button>'; }).join('');
    var opts = avail.map(function (k) { return '<option value="' + k + '">' + esc(EDS[k].label || k) + '</option>'; }).join('');
    hdr.innerHTML = '<div class="hdr-in"><a class="logo" href="#top" data-top><b>MOROCCO</b><em>2026</em></a><span class="v3tag">v3 実験版</span>' +
      '<div class="seg" role="group" aria-label="文体">' + seg + '</div>' +
      '<label class="tsel"><span>文体</span><select id="toneSel" aria-label="文体を選択">' + opts + '</select></label>' +
      '<button type="button" class="hbtn toc-btn" data-sheet="toc">目次</button>' +
      '<a class="hbtn back" href="../index.html">通常版</a></div>';
    hdr.addEventListener('click', function (e) { var b = e.target.closest('.seg-b'); if (b) switchTo(b.dataset.tone); });
    $('#toneSel').addEventListener('change', function (e) { switchTo(e.target.value); });
    $('#mbar').innerHTML =
      '<button type="button" data-top><svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 19V6M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>トップ</span></button>' +
      '<button type="button" data-sheet="toc"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M5 7h14M5 12h14M5 17h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>目次</span></button>' +
      '<button type="button" class="mb-tone" data-sheet="tone"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 6h16M4 12h16M4 18h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="9" cy="6" r="2.4" fill="currentColor"/><circle cx="15" cy="12" r="2.4" fill="currentColor"/><circle cx="8" cy="18" r="2.4" fill="currentColor"/></svg><span class="mb-lab">文体</span></button>' +
      '<a href="../index.html"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg><span>通常版</span></a>';
  }
  function updateChrome() {
    var ed = EDS[cur];
    $$('.seg-b').forEach(function (b) { var on = b.dataset.tone === cur; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    var s = $('#toneSel'); if (s) s.value = cur;
    var ml = $('.mb-lab'); if (ml) ml.textContent = ed.label || '文体';
    document.title = (ed.title ? ed.title.replace(/\n/g, ' ') + ' | ' : '') + 'モロッコ旅行記 v3 実験版';
  }

  /* ---------- sheets (mobile: bottom sheet, desktop: popover) ---------- */
  function openSheet(kind) {
    closeSheet(true);
    var ed = EDS[cur], items;
    if (kind === 'tone') {
      items = avail.map(function (k) { return '<button type="button" class="sh-it' + (k === cur ? ' on' : '') + '" data-tone="' + k + '" style="--tc:' + META[k].color + '"><i></i><span><b>' + esc(EDS[k].label || k) + '</b><small>' + META[k].name + '</small></span></button>'; }).join('');
    } else {
      items = (ed.chapters || []).map(function (c, i) {
        return '<button type="button" class="sh-it" data-go="' + esc(c.id) + '"><span class="no">' + (i < 9 ? '0' : '') + (i + 1) + '</span><span><b>' + esc(c.title).replace(/\n/g, ' ') + '</b><small>' + esc(c.kicker || '') + '</small></span></button>';
      }).join('');
    }
    sheetEl = document.createElement('div');
    sheetEl.className = 'sheet-wrap';
    sheetEl.innerHTML = '<div class="sheet-bg"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="' + (kind === 'tone' ? '文体を選ぶ' : '目次') + '"><div class="sheet-grab"></div><h3>' + (kind === 'tone' ? '文体を選ぶ' : '目次') + '</h3><div class="sheet-list">' + items + '</div></div>';
    document.body.appendChild(sheetEl);
    $('.sheet-bg', sheetEl).addEventListener('click', function () { closeSheet(); });
    var sh = $('.sheet', sheetEl), y0 = null, dy = 0;
    sh.addEventListener('touchstart', function (e) { if (sh.scrollTop <= 0) { y0 = e.touches[0].clientY; dy = 0; } }, { passive: true });
    sh.addEventListener('touchmove', function (e) { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy > 0) { sh.style.transition = 'none'; sh.style.transform = 'translateY(' + dy + 'px)'; } }, { passive: true });
    sh.addEventListener('touchend', function () { if (y0 == null) return; y0 = null; sh.style.transition = ''; sh.style.transform = ''; if (dy > 90) closeSheet(); }, { passive: true });
    sheetEl.addEventListener('click', function (e) {
      var t = e.target.closest('[data-tone]'); if (t) { closeSheet(); switchTo(t.dataset.tone); }
    });
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (sheetEl) sheetEl.classList.add('on'); }); });
    var f = $('.sh-it.on', sheetEl) || $('.sh-it', sheetEl); if (f) try { f.focus({ preventScroll: true }); } catch (e) {}
  }
  function closeSheet(now) {
    if (!sheetEl) return;
    var el = sheetEl; sheetEl = null;
    el.classList.remove('on');
    if (now) el.remove(); else setTimeout(function () { el.remove(); }, 300);
  }

  /* ---------- navigation ---------- */
  function scroller() { var ed = $('.ed'); return (ed && body.dataset.layout === 'vertical' && !V.isMobile()) ? ed : null; }
  function behavior() { return V.reduced ? 'auto' : 'smooth'; }
  function toTop(instant) {
    var s = scroller(), b = instant ? 'auto' : behavior();
    if (s) s.scrollTo({ left: 0, top: 0, behavior: b });
    window.scrollTo({ top: 0, left: 0, behavior: b });
  }
  function goChap(id) {
    var el = document.getElementById(id); if (!el) return;
    if (scroller()) el.scrollIntoView({ behavior: behavior(), inline: 'start', block: 'nearest' });
    else el.scrollIntoView({ behavior: behavior(), block: 'start' });
  }
  function onNav(e) {
    var g = e.target.closest('[data-go]');
    if (g) { e.preventDefault(); closeSheet(); goChap(g.dataset.go); return; }
    if (e.target.closest('[data-top]')) { e.preventDefault(); closeSheet(); toTop(); return; }
    var s = e.target.closest('[data-sheet]');
    if (s) { e.preventDefault(); if (sheetEl) closeSheet(); else openSheet(s.dataset.sheet); }
  }
  var ticking = false;
  function onScroll() { if (ticking) return; ticking = true; requestAnimationFrame(function () { ticking = false; updateProgress(); }); }
  function updateProgress() {
    var s = scroller(), p;
    if (s) { var max = s.scrollWidth - s.clientWidth; p = max > 0 ? Math.min(1, Math.abs(s.scrollLeft) / max) : 0; }
    else { var d = document.documentElement, m = d.scrollHeight - innerHeight; p = m > 0 ? Math.min(1, scrollY / m) : 0; }
    var bar = $('#prog i'); if (bar) bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    /* active chapter */
    var act = null, chs = $$('.chap');
    chs.forEach(function (c) {
      var r = c.getBoundingClientRect();
      if (s) { if (r.left <= innerWidth * 0.7 && r.right >= innerWidth * 0.7) act = c.id; }
      else if (r.top <= innerHeight * 0.4) act = c.id;
    });
    $$('.toc a').forEach(function (a) { a.classList.toggle('cur', a.dataset.go === act); });
    var cur_a = $('.toc a.cur');
    if (cur_a && body.dataset.layout === 'guide' && V.isMobile()) {
      var ol = cur_a.closest('ol'); if (ol && ol.scrollWidth > ol.clientWidth) ol.scrollLeft = cur_a.offsetLeft - ol.clientWidth / 2 + cur_a.offsetWidth / 2;
    }
  }

  /* ---------- mount an edition ---------- */
  var revealIO = null, mapIO = null, onWheel = null, wheelEl = null;
  function mount(key) {
    var ed = EDS[key];
    V.destroyMaps(); V.stopLive(); if (V.Lightbox.isOpen()) V.Lightbox.close();
    if (revealIO) revealIO.disconnect(); if (mapIO) mapIO.disconnect();
    if (wheelEl && onWheel) wheelEl.removeEventListener('wheel', onWheel);
    cur = key;
    body.dataset.layout = ed.layout; body.dataset.tone = key;
    app.innerHTML = V.render(ed);
    updateChrome();
    var rv = $$('.rv', app);
    if (!('IntersectionObserver' in window) || V.reduced) {
      rv.forEach(function (e) { e.classList.add('in'); });
      $$('.mapbox', app).forEach(function (m) { V.routeMap(m, mapSpec(m)); });
    } else {
      revealIO = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (!en.isIntersecting) return;
          en.target.classList.add('in'); revealIO.unobserve(en.target);
          if (en.target.classList.contains('b-stat')) countUp(en.target);
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
      rv.forEach(function (e) { revealIO.observe(e); });
      mapIO = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { mapIO.unobserve(en.target); V.routeMap(en.target, mapSpec(en.target)); } });
      }, { rootMargin: '300px' });
      $$('.mapbox', app).forEach(function (m) { mapIO.observe(m); });
    }
    if (ed.layout === 'vertical') {
      wheelEl = $('.ed', app);
      onWheel = function (e) {
        if (V.isMobile() || e.ctrlKey || (e.target.closest && e.target.closest('.mapbox'))) return;
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); wheelEl.scrollLeft -= e.deltaY; }
      };
      wheelEl.addEventListener('wheel', onWheel, { passive: false });
      wheelEl.addEventListener('scroll', onScroll, { passive: true });
    } else { wheelEl = null; onWheel = null; }
    updateProgress();
  }
  function mapSpec(el) {
    var d = el.dataset.dates, p = el.dataset.places;
    return { dates: d ? d.split(',') : null, places: p ? p.split(',') : null };
  }
  function countUp(box) {
    if (V.reduced) return;
    $$('.st-v[data-n]', box).forEach(function (el) {
      var n = +el.dataset.n, t0 = performance.now(), d = 1100;
      (function tick(t) {
        var k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3);
        el.textContent = Math.round(n * e);
        if (k < 1) requestAnimationFrame(tick); else el.textContent = el.dataset.n;
      })(t0);
    });
  }
  function setUrl(k) {
    try { var u = new URL(location.href); u.searchParams.set('tone', k); u.hash = ''; history.replaceState(null, '', u.pathname + u.search); } catch (e) {}
  }

  /* ---------- tone switching with curtain ---------- */
  function switchTo(key) {
    if (!EDS[key] || key === cur) return;
    if (busy) { pending = key; return; }
    busy = true; pending = null;
    closeSheet(true);
    var m = META[key];
    curtain.style.setProperty('--cu-bg', m.color); curtain.style.setProperty('--cu-ink', m.ink);
    $('b', curtain).textContent = EDS[key].label || key;
    curtain.dataset.k = key;
    curtain.classList.remove('out'); void curtain.offsetWidth;
    function commit() {
      mount(key); V.store.set(KEY, key); setUrl(key); toTop(true);
      var s = scroller(); if (s) s.scrollLeft = 0;
    }
    function finish() {
      curtain.style.transition = 'none'; curtain.classList.remove('in', 'out'); void curtain.offsetWidth; curtain.style.transition = '';
      busy = false;
      if (pending && pending !== cur) { var p = pending; pending = null; switchTo(p); }
    }
    if (V.reduced) {
      curtain.classList.add('in');
      setTimeout(function () { commit(); curtain.classList.add('out'); setTimeout(finish, 260); }, 240);
    } else {
      curtain.classList.add('in');
      setTimeout(function () { commit(); setTimeout(function () { curtain.classList.add('out'); setTimeout(finish, 620); }, 380); }, 560);
    }
  }

  window.V3.switchTo = switchTo; window.V3.state = function () { return { cur: cur, avail: avail }; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
