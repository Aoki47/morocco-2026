/* v3 core.js - helpers, Live Photo, lightbox, route map (no modules; file:// safe) */
(function () {
  'use strict';
  var V = window.V3 = {};
  V.photos = Array.isArray(window.PHOTOS) ? window.PHOTOS : [];
  V.places = window.PLACES || {};
  V.byId = {};
  V.photos.forEach(function (p) { V.byId[p.id] = p; });

  V.$ = function (s, r) { return (r || document).querySelector(s); };
  V.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  V.esc = function (s) {
    var m = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return m[c]; });
  };
  V.reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  V.store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  V.isMobile = function () { return !!(window.matchMedia && matchMedia('(max-width: 768px)').matches); };
  V.src = function (id, kind) { return '../img/' + (kind === 'large' ? 'large' : 'thumb') + '/' + id + '.jpg'; };
  V.videoSrc = function (id) { return '../video/' + id + '.mp4'; };
  V.inMorocco = function (p) { return p.lat != null && p.lng != null && p.lat >= 27 && p.lat <= 36.5 && p.lng >= -13 && p.lng <= -1; };
  V.fmtDate = function (s) { return s ? s.replace(/-/g, '.') : ''; };

  /* ---------- Live Photo ---------- */
  var cur = null;
  V.stopLive = function () {
    if (!cur) return;
    var c = cur; cur = null;
    try { c.v.pause(); } catch (e) {}
    c.v.classList.remove('on'); c.host.classList.remove('playing');
    setTimeout(function () { if (c.v.parentNode) c.v.parentNode.removeChild(c.v); }, 320);
  };
  V.playLive = function (host, id) {
    V.stopLive();
    var v = document.createElement('video');
    v.muted = true; v.setAttribute('muted', ''); v.playsInline = true; v.setAttribute('playsinline', '');
    v.preload = 'none'; v.className = 'lv'; v.disablePictureInPicture = true;
    v.src = V.videoSrc(id);
    var me = { v: v, host: host }; cur = me;
    v.addEventListener('playing', function () { if (cur === me) v.classList.add('on'); });
    v.addEventListener('ended', function () { if (cur === me) V.stopLive(); });
    v.addEventListener('error', function () { if (cur === me) { cur = null; host.classList.remove('playing'); } if (v.parentNode) v.parentNode.removeChild(v); });
    host.appendChild(v); host.classList.add('playing');
    var pr = v.play(); if (pr && pr.catch) pr.catch(function () { if (cur === me) V.stopLive(); });
  };
  var canHover = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);
  if (canHover) {
    document.addEventListener('mouseover', function (e) {
      var h = e.target.closest && e.target.closest('.ph.is-live'); if (!h) return;
      if (e.relatedTarget && h.contains(e.relatedTarget)) return;
      if (h.classList.contains('playing')) return;
      V.playLive(h, h.dataset.id);
    });
    document.addEventListener('mouseout', function (e) {
      var h = e.target.closest && e.target.closest('.ph.is-live'); if (!h) return;
      if (e.relatedTarget && h.contains(e.relatedTarget)) return;
      if (cur && cur.host === h) V.stopLive();
    });
  }
  (function () {
    var timer = null;
    document.addEventListener('touchstart', function (e) {
      var h = e.target.closest && e.target.closest('.ph.is-live'); if (!h || e.target.closest('.live-badge')) return;
      clearTimeout(timer);
      timer = setTimeout(function () { h._suppress = true; V.playLive(h, h.dataset.id); }, 380);
    }, { passive: true });
    ['touchend', 'touchmove', 'touchcancel'].forEach(function (n) {
      document.addEventListener(n, function (e) {
        clearTimeout(timer);
        if (n !== 'touchmove') { var h = e.target.closest && e.target.closest('.ph.is-live'); if (h && h._suppress) setTimeout(function () { h._suppress = false; }, 450); }
      }, { passive: true });
    });
    document.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('.ph.is-live') && !canHover) e.preventDefault(); });
  })();

  /* ---------- photo hydration: click -> lightbox, error -> broken ---------- */
  V.hydrate = function (root) {
    root.addEventListener('error', function (e) {
      var t = e.target;
      if (t && t.tagName === 'IMG') { var ph = t.closest('.ph'); if (ph) ph.classList.add('broken'); }
    }, true);
    root.addEventListener('load', function (e) {
      var t = e.target; if (t && t.tagName === 'IMG') t.classList.add('ld');
    }, true);
    function open(ph) {
      var scope = ph.closest('.chap') || ph.closest('.cover') || root;
      var els = V.$$('.ph[data-id]', scope), list = [], idx = 0;
      els.forEach(function (el) {
        var p = V.byId[el.dataset.id]; if (!p) return;
        if (el === ph) idx = list.length;
        list.push(Object.assign({}, p, { cap: el.dataset.cap || '' }));
      });
      V.Lightbox.open(list, idx);
    }
    root.addEventListener('click', function (e) {
      var ph = e.target.closest && e.target.closest('.ph[data-id]'); if (!ph) return;
      if (ph._suppress) { ph._suppress = false; return; }
      if (e.target.closest('.live-badge')) { e.stopPropagation(); V.playLive(ph, ph.dataset.id); return; }
      open(ph);
    });
    root.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var ph = e.target.closest && e.target.closest('.ph[data-id]'); if (!ph || e.target !== ph) return;
      e.preventDefault(); open(ph);
    });
  };

  /* ---------- lightbox ---------- */
  (function () {
    var root, img, stage, capEl, metaEl, countEl, liveBtn, list = [], idx = 0, isOpen = false, token = 0, lastFocus = null;
    function build() {
      root = document.createElement('div'); root.className = 'lb'; root.hidden = true;
      root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', '写真ビューア');
      root.innerHTML =
        '<div class="lb-bg"></div>' +
        '<button type="button" class="lb-btn lb-close" aria-label="閉じる">&times;</button>' +
        '<button type="button" class="lb-btn lb-prev" aria-label="前へ">&#8249;</button>' +
        '<button type="button" class="lb-btn lb-next" aria-label="次へ">&#8250;</button>' +
        '<div class="lb-stage"><img class="lb-img" alt=""></div>' +
        '<div class="lb-bar"><div class="lb-info"><div class="lb-cap"></div><div class="lb-meta"></div></div>' +
        '<button type="button" class="lb-live">&#9654; LIVE</button><div class="lb-count"></div></div>';
      document.body.appendChild(root);
      img = V.$('.lb-img', root); stage = V.$('.lb-stage', root); capEl = V.$('.lb-cap', root);
      metaEl = V.$('.lb-meta', root); countEl = V.$('.lb-count', root); liveBtn = V.$('.lb-live', root);
      V.$('.lb-close', root).addEventListener('click', close);
      V.$('.lb-bg', root).addEventListener('click', close);
      V.$('.lb-prev', root).addEventListener('click', function () { go(-1); });
      V.$('.lb-next', root).addEventListener('click', function () { go(1); });
      liveBtn.addEventListener('click', function () { var p = list[idx]; if (p && p.live) V.playLive(stage, p.id); });
      stage.addEventListener('click', function (e) { if (e.target === stage) close(); });
      var g = null, bgEl = V.$('.lb-bg', root);
      function vscale() { return window.visualViewport ? window.visualViewport.scale : 1; }
      function settle() { img.style.transition = 'transform .22s ease, filter .3s'; img.style.transform = ''; bgEl.style.opacity = ''; }
      stage.addEventListener('touchstart', function (e) {
        if (e.touches.length !== 1 || vscale() > 1.02) { g = null; return; }
        g = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), axis: null };
        img.style.transition = 'filter .3s';
      }, { passive: true });
      stage.addEventListener('touchmove', function (e) {
        if (!g) return;
        if (e.touches.length !== 1 || vscale() > 1.02) { g = null; settle(); return; }
        var dx = e.touches[0].clientX - g.x, dy = e.touches[0].clientY - g.y;
        if (!g.axis && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) g.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (g.axis === 'x') img.style.transform = 'translateX(' + (dx * 0.55) + 'px)';
        else if (g.axis === 'y' && dy > 0) { img.style.transform = 'translateY(' + dy + 'px) scale(' + Math.max(0.75, 1 - dy / 1200) + ')'; bgEl.style.opacity = Math.max(0.2, 1 - dy / 420); }
      }, { passive: true });
      stage.addEventListener('touchend', function (e) {
        var t = e.changedTouches[0], q = g; g = null;
        if (!q || !t) { if (!q) settle(); return; }
        var dx = t.clientX - q.x, dy = t.clientY - q.y;
        if (q.axis === 'x' && Math.abs(dx) > 50 && Date.now() - q.t < 800) { img.style.transition = 'none'; img.style.transform = ''; bgEl.style.opacity = ''; go(dx < 0 ? 1 : -1); }
        else if (q.axis === 'y' && dy > 100) { settle(); close(); }
        else settle();
      }, { passive: true });
      stage.addEventListener('touchcancel', function () { g = null; settle(); }, { passive: true });
      document.addEventListener('keydown', function (e) {
        if (!isOpen) return;
        if (e.key === 'Escape') close();
        else if (e.key === 'ArrowLeft') go(-1);
        else if (e.key === 'ArrowRight') go(1);
        else if (e.key === 'Tab') {
          var f = V.$$('button:not([hidden])', root).filter(function (b) { return b.offsetParent !== null; });
          if (!f.length) return;
          var i = f.indexOf(document.activeElement);
          if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
        }
      });
    }
    function preload(p) { if (!p) return; var i = new Image(); i.src = V.src(p.id, 'large'); }
    function show() {
      var p = list[idx]; if (!p) return;
      V.stopLive();
      var my = ++token;
      img.classList.add('blur'); img.src = V.src(p.id, 'thumb');
      var big = new Image();
      big.onload = function () { if (my === token) { img.src = big.src; img.classList.remove('blur'); } };
      big.onerror = function () { if (my === token) img.classList.remove('blur'); };
      big.src = V.src(p.id, 'large');
      img.alt = p.cap || '';
      capEl.textContent = p.cap || ''; capEl.style.display = p.cap ? '' : 'none';
      var meta = [V.fmtDate(p.date) + (p.time ? ' ' + p.time : '')];
      if (p.place && V.places[p.place]) meta.push(V.places[p.place].name);
      metaEl.textContent = meta.join(' · ');
      countEl.textContent = (idx + 1) + ' / ' + list.length;
      liveBtn.hidden = !p.live;
      preload(list[idx + 1]); preload(list[idx - 1]);
    }
    function go(d) { if (list.length < 2) return; idx = (idx + d + list.length) % list.length; show(); }
    function open(l, i) {
      if (!root) build();
      list = l && l.length ? l : []; if (!list.length) return;
      idx = Math.max(0, Math.min(i || 0, list.length - 1));
      lastFocus = document.activeElement;
      root.hidden = false; isOpen = true;
      document.documentElement.classList.add('lb-open');
      requestAnimationFrame(function () { root.classList.add('on'); });
      root.classList.toggle('single', list.length < 2);
      show();
      V.$('.lb-close', root).focus();
    }
    function close() {
      if (!isOpen) return;
      isOpen = false; V.stopLive(); token++;
      root.classList.remove('on');
      document.documentElement.classList.remove('lb-open');
      setTimeout(function () { if (!isOpen) { root.hidden = true; img.removeAttribute('src'); } }, 250);
      if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
    V.Lightbox = { open: open, close: close, isOpen: function () { return isOpen; } };
  })();

  /* ---------- route map ---------- */
  var maps = [], guards = [];
  V.destroyMaps = function () {
    maps.forEach(function (m) { try { m.remove(); } catch (e) {} });
    maps = []; guards = [];
  };
  document.addEventListener('touchstart', function (e) {
    guards.forEach(function (g) { if (!g.el.contains(e.target)) g.on(); });
  }, { passive: true });
  function guard(el, map) {
    if (!V.isMobile()) return;
    var sh = document.createElement('button');
    sh.type = 'button'; sh.className = 'map-shield'; sh.setAttribute('aria-label', '地図を操作する'); sh.innerHTML = '<span>タップで操作</span>';
    function on() { el.classList.add('guarded'); if (!sh.parentNode) el.appendChild(sh); }
    function off() { el.classList.remove('guarded'); if (sh.parentNode) sh.parentNode.removeChild(sh); }
    sh.addEventListener('click', function (e) { e.stopPropagation(); off(); try { map.invalidateSize(); } catch (x) {} });
    on(); guards.push({ el: el, on: on });
  }
  function downsample(pts, max) {
    if (pts.length <= max) return pts;
    var step = pts.length / max, out = [];
    for (var i = 0; i < max; i++) out.push(pts[Math.floor(i * step)]);
    out.push(pts[pts.length - 1]);
    return out;
  }
  V.routeMap = function (el, spec) {
    if (el._inited) return; el._inited = true;
    if (!window.L) { el.innerHTML = '<p class="map-fail">地図ライブラリを読み込めませんでした（オフライン？）</p>'; return; }
    var dates = spec.dates && spec.dates.length ? spec.dates : null, plc = spec.places && spec.places.length ? spec.places : null;
    var ps = V.photos.filter(V.inMorocco);
    var sel = ps;
    if (dates) sel = ps.filter(function (p) { return dates.indexOf(p.date) >= 0; });
    else if (plc) sel = ps.filter(function (p) { return plc.indexOf(p.place) >= 0; });
    if (!sel.length) sel = ps;
    sel = sel.slice().sort(function (a, b) { return a.ts < b.ts ? -1 : a.ts > b.ts ? 1 : 0; });
    var cs = getComputedStyle(el), lineC = (cs.getPropertyValue('--map-line') || '#c4572e').trim(), dotC = (cs.getPropertyValue('--map-dot') || lineC).trim();
    var map = L.map(el, { scrollWheelZoom: false, zoomSnap: 0.25 });
    maps.push(map);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 18, attribution: 'Tiles &copy; Esri' }).addTo(map);
    guard(el, map);
    map.on('click', function () { map.scrollWheelZoom.enable(); });
    map.on('mouseout', function () { map.scrollWheelZoom.disable(); });
    var all = [];
    if (sel.length > 1) {
      var line = downsample(sel.map(function (p) { return [p.lat, p.lng]; }), 450);
      L.polyline(line, { color: '#fff', weight: 6, opacity: .8 }).addTo(map);
      L.polyline(line, { color: lineC, weight: 3, opacity: .95, lineJoin: 'round' }).addTo(map);
    }
    sel.forEach(function (p) {
      var ll = [p.lat, p.lng]; all.push(ll);
      var c = L.circleMarker(ll, { radius: 5, color: '#fff', weight: 1.5, fillColor: dotC, fillOpacity: 1 }).addTo(map);
      c.on('click', function () { V.Lightbox.open(sel.map(function (q) { return Object.assign({}, q, { cap: '' }); }), sel.indexOf(p)); });
    });
    var seen = {};
    sel.forEach(function (p) {
      var pl = V.places[p.place]; if (!pl || seen[p.place] || !V.inMorocco(pl)) return; seen[p.place] = 1;
      L.marker([pl.lat, pl.lng], { interactive: false, icon: L.divIcon({ className: 'pin-wrap', html: '<span class="pin">' + V.esc(pl.name) + '</span>', iconSize: [0, 0] }) }).addTo(map);
    });
    if (all.length) map.fitBounds(L.latLngBounds(all).pad(0.2), { maxZoom: 13 }); else map.setView([31.6, -6], 6);
    setTimeout(function () { try { map.invalidateSize(); } catch (e) {} }, 300);
  };
})();
