/* lightbox.js */
(function () {
  'use strict';
  var C = window.C, root, img, stage, capEl, metaEl, countEl, liveBtn, list = [], idx = 0, isOpen = false, token = 0, lastFocus = null;

  function build() {
    root = C.el('div', { class: 'lb', hidden: '', role: 'dialog', 'aria-modal': 'true', 'aria-label': '写真ビューア' });
    root.innerHTML =
      '<div class="lb-bg"></div>' +
      '<button type="button" class="lb-btn lb-close" aria-label="閉じる">&times;</button>' +
      '<button type="button" class="lb-btn lb-prev" aria-label="前へ">&#8249;</button>' +
      '<button type="button" class="lb-btn lb-next" aria-label="次へ">&#8250;</button>' +
      '<div class="lb-stage"><img class="lb-img" alt=""></div>' +
      '<div class="lb-bar"><div class="lb-info"><div class="lb-cap"></div><div class="lb-meta"></div></div>' +
      '<button type="button" class="lb-live">&#9654; LIVE</button><div class="lb-count"></div></div>';
    document.body.appendChild(root);
    img = C.$('.lb-img', root); stage = C.$('.lb-stage', root); capEl = C.$('.lb-cap', root);
    metaEl = C.$('.lb-meta', root); countEl = C.$('.lb-count', root); liveBtn = C.$('.lb-live', root);
    C.$('.lb-close', root).addEventListener('click', close);
    C.$('.lb-bg', root).addEventListener('click', close);
    C.$('.lb-prev', root).addEventListener('click', function () { go(-1); });
    C.$('.lb-next', root).addEventListener('click', function () { go(1); });
    liveBtn.addEventListener('click', function () { var p = list[idx]; if (p && p.live) C.playLive(stage, p.id); });
    stage.addEventListener('click', function (e) { if (e.target === stage) close(); });
    var sx = 0, sy = 0, t0 = 0;
    stage.addEventListener('touchstart', function (e) { if (e.touches.length !== 1) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; t0 = Date.now(); }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0]; if (!t) return;
      var dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3 && Date.now() - t0 < 700) go(dx < 0 ? 1 : -1);
      else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5) close();
    }, { passive: true });
    document.addEventListener('keydown', function (e) {
      if (!isOpen) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'Tab') { /* keep focus inside */
        var f = C.$$('button:not([hidden])', root).filter(function (b) { return b.offsetParent !== null; });
        if (!f.length) return;
        var a = document.activeElement, i = f.indexOf(a);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && (i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  function preload(p) { if (!p) return; var i = new Image(); i.src = C.src(p, 'large'); }

  function show() {
    var p = list[idx]; if (!p) return;
    C.stopLive();
    var my = ++token;
    img.classList.add('blur'); img.src = C.src(p, 'thumb');
    var big = new Image();
    big.onload = function () { if (my === token) { img.src = big.src; img.classList.remove('blur'); } };
    big.onerror = function () { if (my === token) img.classList.remove('blur'); };
    big.src = C.src(p, 'large');
    img.alt = C.caption(p.id) || '';
    var cap = C.caption(p.id);
    capEl.textContent = cap; capEl.style.display = cap ? '' : 'none';
    var meta = [C.fmtDate(p.date) + (p.time ? ' ' + p.time : '')];
    if (p.place && C.places[p.place]) meta.push(C.places[p.place].name);
    metaEl.textContent = meta.join(' · ');
    countEl.textContent = (idx + 1) + ' / ' + list.length;
    liveBtn.hidden = !p.live;
    preload(list[idx + 1]); preload(list[idx - 1]);
  }
  function go(d) {
    if (list.length < 2) return;
    idx = (idx + d + list.length) % list.length; show();
  }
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
    C.$('.lb-close', root).focus();
  }
  function close() {
    if (!isOpen) return;
    isOpen = false; C.stopLive(); token++;
    root.classList.remove('on');
    document.documentElement.classList.remove('lb-open');
    setTimeout(function () { if (!isOpen) { root.hidden = true; img.removeAttribute('src'); } }, 250);
    if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  window.Lightbox = { open: open, close: close };
})();
