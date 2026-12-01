/* common.js - shared helpers (no modules; file:// safe) */
(function () {
  'use strict';
  var C = window.C = {};
  C.photos = Array.isArray(window.PHOTOS) ? window.PHOTOS : [];
  C.places = window.PLACES || {};
  C.story = window.STORY || null;
  C.byId = {};
  C.photos.forEach(function (p) { C.byId[p.id] = p; });

  C.$ = function (s, r) { return (r || document).querySelector(s); };
  C.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  C.el = function (tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') e.className = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (attrs[k] !== null && attrs[k] !== undefined) e.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  };
  C.esc = function (s) {
    var m = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return m[c]; });
  };
  C.reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  C.store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------- tone ---------- */
  C.tones = (C.story && C.story.tones && C.story.tones.length) ? C.story.tones : [{ key: 'travelogue', label: '旅行記風' }];
  var toneKeys = C.tones.map(function (t) { return t.key; });
  function initTone() {
    var q = null;
    try { q = new URLSearchParams(location.search).get('tone'); } catch (e) {}
    var t = (q && toneKeys.indexOf(q) >= 0) ? q : C.store.get('moroccoTone2');
    if (toneKeys.indexOf(t) < 0) t = toneKeys.indexOf('funny') >= 0 ? 'funny' : toneKeys[0];
    if (q && toneKeys.indexOf(q) >= 0) C.store.set('moroccoTone2', q);
    return t;
  }
  C.tone = initTone();
  var toneCbs = [], bindings = [];
  C.onTone = function (fn) { toneCbs.push(fn); };
  C.bind = function (el, fn, asHtml) {
    el.classList.add('tx');
    var run = function () { var v = fn(); if (asHtml) el.innerHTML = v; else el.textContent = v; };
    run(); bindings.push(run); return el;
  };
  C.pick = function (obj) {
    if (obj == null) return '';
    if (typeof obj === 'string' || Array.isArray(obj)) return obj;
    if (obj[C.tone] != null && obj[C.tone] !== '') return obj[C.tone];
    if (obj.travelogue != null && obj.travelogue !== '') return obj.travelogue;
    for (var k in obj) if (obj[k] != null && obj[k] !== '') return obj[k];
    return '';
  };
  C.setTone = function (k) {
    if (toneKeys.indexOf(k) < 0 || k === C.tone) return;
    C.tone = k; C.store.set('moroccoTone2', k);
    var sel = C.$('#toneSel'); if (sel) sel.value = k;
    var apply = function () {
      bindings.forEach(function (f) { f(); });
      toneCbs.forEach(function (f) { f(); });
      document.documentElement.classList.remove('tone-out');
    };
    if (C.reduced) return apply();
    document.documentElement.classList.add('tone-out');
    setTimeout(apply, 240);
  };
  C.paras = function (v) {
    var x = C.pick(v);
    if (Array.isArray(x)) return x.filter(Boolean);
    return String(x || '').split(/\n{2,}/).filter(function (s) { return s.trim(); });
  };

  /* ---------- dates ---------- */
  var WD = ['日', '月', '火', '水', '木', '金', '土'];
  C.fmtDate = function (s) { return s ? s.replace(/-/g, '.') : ''; };
  C.shortDate = function (s) { var m = (s || '').split('-'); return m.length === 3 ? (+m[1]) + '/' + (+m[2]) : ''; };
  C.weekday = function (s) { var m = (s || '').split('-'); if (m.length !== 3) return ''; return WD[new Date(+m[0], m[1] - 1, +m[2]).getDay()]; };
  C.pad = function (n) { return (n < 10 ? '0' : '') + n; };

  /* ---------- days ---------- */
  var DAYS = null, dayPhotoCache = {};
  C.days = function () {
    if (DAYS) return DAYS;
    var list;
    if (C.story && C.story.days && C.story.days.length) list = C.story.days;
    else {
      var seen = {}, ds = [];
      C.photos.forEach(function (p) { if (!seen[p.date]) { seen[p.date] = 1; ds.push(p.date); } });
      ds.sort();
      list = ds.map(function (d, i) { return { day: i + 1, date: d, photoDates: [d] }; });
    }
    DAYS = list.map(function (d, i) {
      return {
        day: d.day || i + 1, date: d.date || (d.photoDates && d.photoDates[0]) || '',
        photoDates: d.photoDates || (d.date ? [d.date] : []),
        title: d.title || { travelogue: 'Day ' + (d.day || i + 1) }, route: d.route || '',
        places: d.places || [], hero: d.hero || null, cover: d.cover || null,
        highlights: d.highlights || [], text: d.text || {}, inline: d.inline || [], captions: d.captions || {}
      };
    });
    return DAYS;
  };
  C.dayByNo = function (n) { return C.days().filter(function (d) { return d.day === n; })[0]; };
  C.dayPhotos = function (d) {
    if (dayPhotoCache[d.day]) return dayPhotoCache[d.day];
    var set = {}; d.photoDates.forEach(function (x) { set[x] = 1; });
    return (dayPhotoCache[d.day] = C.photos.filter(function (p) { return set[p.date]; }));
  };
  C.dayTitle = function (d) { return C.pick(d.title) || ('Day ' + d.day); };
  C.placeName = function (k) { var p = C.places[k]; return p ? p.name : (k || ''); };
  var captions = null;
  C.caption = function (id) {
    if (!captions) { captions = {}; C.days().forEach(function (d) { for (var k in d.captions) captions[k] = d.captions[k]; }); }
    return captions[id] || '';
  };
  C.heroFor = function (d) {
    if (d.hero && C.byId[d.hero]) return C.byId[d.hero];
    var ps = C.dayPhotos(d); if (ps.length) return ps[Math.floor(ps.length / 3)];
    var ds = C.days(), i = ds.indexOf(d);
    for (var k = 1; k < ds.length; k++) {
      var a = ds[i - k], b = ds[i + k];
      if (a) { var pa = C.dayPhotos(a); if (pa.length) return pa[pa.length - 1]; }
      if (b) { var pb = C.dayPhotos(b); if (pb.length) return pb[0]; }
    }
    return C.photos[0] || null;
  };
  C.coverFor = function (d) { return (d.cover && C.byId[d.cover]) ? C.byId[d.cover] : C.heroFor(d); };
  C.overallHero = function () {
    var hi = C.story && C.story.heroImage;
    if (hi && C.byId[hi]) return C.byId[hi];
    var ds = C.days(), order = [1, 2, 3, 0, 4, 5, 6, 7, 8, 9];
    for (var i = 0; i < order.length; i++) { var d = ds[order[i]]; if (d && d.hero && C.byId[d.hero]) return C.byId[d.hero]; }
    return C.photos.length ? C.photos[Math.floor(C.photos.length / 3)] : null;
  };
  C.inMorocco = function (p) { return p.lat != null && p.lng != null && p.lat >= 27 && p.lat <= 36.5 && p.lng >= -13 && p.lng <= -1; };

  /* ---------- images ---------- */
  C.src = function (p, kind) { return 'img/' + (kind === 'large' ? 'large' : 'thumb') + '/' + p.id + '.jpg'; };
  C.img = function (p, kind, opts) {
    opts = opts || {};
    var i = new Image();
    i.alt = opts.alt || C.caption(p.id) || '';
    if (p.w && p.h) { i.width = p.w; i.height = p.h; }
    i.loading = opts.eager ? 'eager' : 'lazy'; i.decoding = 'async';
    i.className = 'fi';
    var done = function () { i.classList.add('ld'); };
    i.addEventListener('load', done); i.addEventListener('error', done);
    i.src = C.src(p, kind);
    if (i.complete && i.naturalWidth) done();
    return i;
  };
  var LIVE_SVG = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><circle cx="12" cy="12" r="2.6" fill="currentColor"/><circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.2 1.6"/><circle cx="12" cy="12" r="9.6" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
  C.liveBadge = function () { return C.el('span', { class: 'live-badge', html: LIVE_SVG + '<b>LIVE</b>', title: 'ライブフォトを再生' }); };
  C.thumb = function (p, list, idx, cls) {
    var f = C.el('figure', { class: 'ph ' + (cls || '') + (p.live ? ' is-live' : ''), tabindex: '0', role: 'button', 'aria-label': (p.date || '') + ' ' + (p.time || '') });
    f.dataset.id = p.id;
    f.appendChild(C.img(p, 'thumb'));
    if (p.live) f.appendChild(C.liveBadge());
    var open = function () { if (window.Lightbox) Lightbox.open(list, idx); };
    f.addEventListener('click', function (e) {
      if (f._suppress) { f._suppress = false; return; }
      if (p.live && e.target.closest && e.target.closest('.live-badge')) { e.stopPropagation(); C.playLive(f, p.id); return; }
      open();
    });
    f.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    return f;
  };

  /* ---------- Live Photo playback ---------- */
  /* single place for the Live Photo video path (site/video/<id>.mp4) */
  C.videoSrc = function (id) { return 'video/' + id + '.mp4'; };
  var cur = null;
  C.stopLive = function () {
    if (!cur) return;
    var c = cur; cur = null;
    try { c.v.pause(); } catch (e) {}
    c.v.classList.remove('on'); c.host.classList.remove('playing');
    setTimeout(function () { if (c.v.parentNode) c.v.parentNode.removeChild(c.v); }, 320);
  };
  C.playLive = function (host, id) {
    C.stopLive();
    var v = document.createElement('video');
    v.muted = true; v.setAttribute('muted', ''); v.playsInline = true; v.setAttribute('playsinline', '');
    v.preload = 'none'; v.className = 'lv'; v.disablePictureInPicture = true;
    v.src = C.videoSrc(id);
    var me = { v: v, host: host }; cur = me;
    v.addEventListener('playing', function () { if (cur === me) v.classList.add('on'); });
    v.addEventListener('ended', function () { if (cur === me) C.stopLive(); });
    v.addEventListener('error', function () { if (cur === me) { cur = null; host.classList.remove('playing'); } if (v.parentNode) v.parentNode.removeChild(v); });
    host.appendChild(v); host.classList.add('playing');
    var pr = v.play(); if (pr && pr.catch) pr.catch(function () { if (cur === me) C.stopLive(); });
  };
  var canHover = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);
  if (canHover) {
    document.addEventListener('mouseover', function (e) {
      var h = e.target.closest && e.target.closest('.ph.is-live'); if (!h) return;
      if (e.relatedTarget && h.contains(e.relatedTarget)) return;
      if (h.classList.contains('playing')) return;
      C.playLive(h, h.dataset.id);
    });
    document.addEventListener('mouseout', function (e) {
      var h = e.target.closest && e.target.closest('.ph.is-live'); if (!h) return;
      if (e.relatedTarget && h.contains(e.relatedTarget)) return;
      if (cur && cur.host === h) C.stopLive();
    });
  }
  (function () {
    var timer = null;
    document.addEventListener('touchstart', function (e) {
      var h = e.target.closest && e.target.closest('.ph.is-live'); if (!h || e.target.closest('.live-badge')) return;
      clearTimeout(timer);
      timer = setTimeout(function () { h._suppress = true; C.playLive(h, h.dataset.id); }, 350);
    }, { passive: true });
    ['touchend', 'touchmove', 'touchcancel'].forEach(function (n) {
      document.addEventListener(n, function (e) {
        clearTimeout(timer);
        /* a long-press swallows the click that follows; never let the flag linger and eat a later tap */
        if (n !== 'touchmove') { var h = e.target.closest && e.target.closest('.ph.is-live'); if (h && h._suppress) setTimeout(function () { h._suppress = false; }, 450); }
      }, { passive: true });
    });
    document.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('.ph.is-live') && !canHover) e.preventDefault(); });
  })();

  /* ---------- reveal ---------- */
  var io = null;
  C.reveal = function (root) {
    var els = C.$$('.rv:not(.in)', root);
    if (!('IntersectionObserver' in window) || C.reduced) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    if (!io) io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    els.forEach(function (e) { io.observe(e); });
  };

  /* ---------- header / footer ---------- */
  var STAR = '<svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6"><rect x="7" y="7" width="18" height="18"/><rect x="7" y="7" width="18" height="18" transform="rotate(45 16 16)"/><circle cx="16" cy="16" r="3" fill="currentColor"/></g></svg>';
  C.header = function (active, overHero) {
    var host = C.$('#hdr'); if (!host) return;
    var days = C.days();
    if (overHero) document.body.classList.add('over-hero');
    var dd = days.map(function (d) { return '<a href="day.html?d=' + d.day + '"><b>Day ' + C.pad(d.day) + '</b><span>' + C.shortDate(d.date) + '</span></a>'; }).join('');
    host.className = 'hdr';
    host.innerHTML =
      '<div class="hdr-in"><a class="logo" href="index.html">' + STAR + '<span>MAROC</span><em>2026</em></a>' +
      '<nav class="nav" id="nav"><a href="index.html"' + (active === 'top' ? ' class="cur"' : '') + '>Top</a>' +
      '<div class="dd"><button type="button" class="dd-btn' + (active === 'day' ? ' cur' : '') + '" aria-expanded="false">Days <i></i></button><div class="dd-menu">' + dd + '</div></div>' +
      '<a href="gallery.html"' + (active === 'gallery' ? ' class="cur"' : '') + '>Gallery</a><a href="index.html#map">Map</a></nav>' +
      '<label class="tone"><span>文体</span><select id="toneSel" aria-label="文体を選択"></select></label>' +
      '<button type="button" class="burger" aria-label="メニュー" aria-expanded="false"><i></i><i></i></button></div>';
    var sel = C.$('#toneSel', host);
    C.tones.forEach(function (t) { var o = document.createElement('option'); o.value = t.key; o.textContent = t.label; sel.appendChild(o); });
    sel.value = C.tone;
    sel.addEventListener('change', function () { C.setTone(sel.value); });
    var ddb = C.$('.dd-btn', host), nav = C.$('#nav'), bg = C.$('.burger', host);
    ddb.addEventListener('click', function (e) { e.stopPropagation(); var o = ddb.parentNode.classList.toggle('open'); ddb.setAttribute('aria-expanded', o); });
    document.addEventListener('click', function () { ddb.parentNode.classList.remove('open'); });
    bg.addEventListener('click', function () { var o = nav.classList.toggle('open'); bg.classList.toggle('open', o); bg.setAttribute('aria-expanded', o); });
    var onScroll = function () { document.body.classList.toggle('scrolled', window.scrollY > 40); };
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
  };
  C.footer = function () {
    var f = C.$('#ftr'); if (!f) return;
    f.className = 'ftr';
    f.innerHTML = '<div class="zl"></div><div class="ftr-in"><div class="ftr-logo">MAROC <em>2026</em></div><p>2026.10.31 — 11.09 &nbsp;/&nbsp; 10 days in Morocco</p><p class="ftr-links"><a href="index.html">Top</a><a href="index.html#days">Days</a><a href="gallery.html">Gallery</a><a href="index.html#map">Map</a></p></div>';
  };
  C.notice = function (host, ref) {
    if (C.story) return;
    host.insertBefore(C.el('div', { class: 'notice', text: 'story.js 未生成 — 文章データがまだありません。写真と地図のみ表示しています。' }), ref ? ref.nextSibling : host.firstChild);
  };
  C.init = function (page, overHero) { C.header(page, overHero); C.footer(); if (C.mobile) C.mobile(page); };
})();
