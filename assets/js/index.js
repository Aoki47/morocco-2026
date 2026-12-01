/* index.js */
(function () {
  'use strict';
  var C = window.C, S = C.story || {}, app = C.$('#app'), days = C.days();
  C.init('top', true);

  function sec(cls, id) { var s = C.el('section', { class: 'sec ' + cls }); if (id) s.id = id; return s; }
  function kicker(t) { return C.el('div', { class: 'kicker', text: t }); }
  function h2(t, tone) { var h = C.el('h2', { class: 'h2', text: t }); return h; }
  function paraBox(getter) {
    var box = C.el('div', { class: 'prose tx' });
    var render = function () {
      box.innerHTML = '';
      C.paras(getter()).forEach(function (t) { box.appendChild(C.el('p', { text: t })); });
    };
    render(); C.onTone(render); return box;
  }

  /* hero */
  var hero = C.el('header', { class: 'hero' });
  var hp = C.overallHero();
  var bg = C.el('div', { class: 'hero-bg' });
  if (hp) bg.appendChild(C.img(hp, 'large', { eager: true }));
  hero.appendChild(bg);
  hero.appendChild(C.el('div', { class: 'hero-shade' }));
  hero.appendChild(C.el('div', { class: 'hero-in' }, [
    C.el('div', { class: 'kicker light', text: 'MOROCCO TRAVEL DIARY' }),
    C.el('h1', { class: 'hero-title', text: S.title || 'MAROC 2026' }),
    C.el('p', { class: 'hero-sub', text: S.subtitle || '' }),
    C.el('div', { class: 'hero-dates', text: '2026.10.31 — 11.09' })
  ]));
  hero.appendChild(C.el('a', { class: 'hero-cue', href: '#intro', 'aria-label': '下へ', html: '<span>SCROLL</span><i></i>' }));
  app.appendChild(hero);

  C.notice(app, hero);

  /* intro */
  if (S.intro) {
    var s1 = sec('narrow rv', 'intro');
    s1.appendChild(kicker('PROLOGUE'));
    s1.appendChild(paraBox(function () { return S.intro; }));
    app.appendChild(s1);
  }
  app.appendChild(C.el('div', { class: 'zl' }));

  /* map */
  var s2 = sec('rv', 'map');
  s2.appendChild(kicker('ROUTE'));
  s2.appendChild(h2('旅の軌跡'));
  s2.appendChild(C.el('p', { class: 'lead', text: '撮影した写真のGPSから描いた道のり。数字のマーカーをクリックすると、その日のダイジェストが開きます。' }));
  var mapEl = C.el('div', { class: 'map map-big', id: 'tripmap' });
  s2.appendChild(mapEl);
  var leg = C.el('div', { class: 'legend' });
  days.forEach(function (d) {
    leg.appendChild(C.el('a', { href: 'day.html?d=' + d.day, html: '<i style="background:' + C.dayColor(d.day) + '"></i>' + d.day }));
  });
  s2.appendChild(leg);
  app.appendChild(s2);

  /* timeline */
  var s3 = sec('rv', 'days');
  s3.appendChild(kicker('TIMELINE'));
  s3.appendChild(h2('10日間のできごと'));
  var grid = C.el('div', { class: 'cards' });
  days.forEach(function (d) {
    var a = C.el('a', { class: 'card rv', href: 'day.html?d=' + d.day });
    var im = C.el('div', { class: 'card-img' });
    var cp = C.coverFor(d); if (cp) im.appendChild(C.img(cp, 'thumb'));
    im.appendChild(C.el('span', { class: 'card-no', text: C.pad(d.day) }));
    var body = C.el('div', { class: 'card-b' });
    body.appendChild(C.el('div', { class: 'kicker', text: 'DAY ' + C.pad(d.day) + ' · ' + C.fmtDate(d.date) + ' ' + C.weekday(d.date) }));
    body.appendChild(C.bind(C.el('h3', { class: 'card-t' }), function () { return C.dayTitle(d); }));
    if (d.route) body.appendChild(C.el('p', { class: 'card-r', text: d.route }));
    if (d.highlights.length) {
      var tg = C.el('div', { class: 'tags' });
      d.highlights.slice(0, 5).forEach(function (t) { tg.appendChild(C.el('span', { text: t })); });
      body.appendChild(tg);
    }
    a.appendChild(im); a.appendChild(body); grid.appendChild(a);
  });
  s3.appendChild(grid);
  app.appendChild(s3);

  /* stats */
  if (S.stats && S.stats.length) {
    var s4 = sec('stats-sec rv', 'stats');
    s4.appendChild(kicker('BY THE NUMBERS'));
    s4.appendChild(h2('数字で見る旅'));
    var sg = C.el('div', { class: 'stats' });
    S.stats.forEach(function (st) {
      var v = String(st.value == null ? '' : st.value);
      var m = v.match(/^(\D*)([\d][\d,]*(?:\.\d+)?)(.*)$/);
      var num = C.el('div', { class: 'stat-n' });
      if (m) { num.dataset.pre = m[1]; num.dataset.to = m[2]; num.dataset.suf = m[3]; num.textContent = m[1] + m[2] + m[3]; }
      else num.textContent = v;
      var box = C.el('div', { class: 'stat' }, [num, C.el('div', { class: 'stat-u', text: st.unit || '' }), C.el('div', { class: 'stat-l', text: st.label || '' })]);
      sg.appendChild(box);
    });
    s4.appendChild(sg); app.appendChild(s4);
    var count = function (el) {
      var raw = el.dataset.to, dec = (raw.split('.')[1] || '').length, comma = raw.indexOf(',') >= 0;
      var to = parseFloat(raw.replace(/,/g, '')), t0 = null, dur = 1500;
      var fmt = function (x) { var s = x.toFixed(dec); return comma ? Number(s).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : s; };
      var step = function (t) {
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = el.dataset.pre + fmt(to * e) + el.dataset.suf;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    var nums = C.$$('.stat-n[data-to]', sg);
    if (C.reduced || !('IntersectionObserver' in window)) { /* leave final values */ }
    else {
      var io2 = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { io2.unobserve(en.target); count(en.target); } });
      }, { threshold: 0.4 });
      nums.forEach(function (n) { n.textContent = n.dataset.pre + '0' + n.dataset.suf; io2.observe(n); });
    }
  }

  /* mosaic */
  var best = [], seenB = {};
  ((S && S.bestShots) || []).forEach(function (id) { if (C.byId[id] && !seenB[id]) { seenB[id] = 1; best.push(C.byId[id]); } });
  if (best.length < 12) days.forEach(function (d) { d.inline.forEach(function (id) { if (C.byId[id] && !seenB[id]) { seenB[id] = 1; best.push(C.byId[id]); } }); });
  if (best.length < 12 && C.photos.length) {
    var step = Math.max(1, Math.floor(C.photos.length / 24));
    for (var i = 0; i < C.photos.length && best.length < 24; i += step) if (!seenB[C.photos[i].id]) { seenB[C.photos[i].id] = 1; best.push(C.photos[i]); }
  }
  if (best.length) {
    var s5 = sec('wide rv', 'best');
    s5.appendChild(kicker('BEST SHOTS'));
    s5.appendChild(h2('ベストショット'));
    var mo = C.el('div', { class: 'mosaic' });
    best.slice(0, 60).forEach(function (p, i) {
      var f = C.thumb(p, best.slice(0, 60), i, 'mo' + (i % 7 === 0 ? ' big' : (i % 5 === 3 ? ' wide2' : '')));
      mo.appendChild(f);
    });
    s5.appendChild(mo);
    s5.appendChild(C.el('p', { class: 'center' }, [C.el('a', { class: 'btn', href: 'gallery.html', text: 'すべての写真を見る →' })]));
    app.appendChild(s5);
  }

  /* epilogue */
  if (S.epilogue) {
    app.appendChild(C.el('div', { class: 'zl' }));
    var s6 = sec('narrow rv', 'epilogue');
    s6.appendChild(kicker('EPILOGUE'));
    s6.appendChild(paraBox(function () { return S.epilogue; }));
    app.appendChild(s6);
  }

  C.reveal(document);
  /* map built last, after layout */
  try { C.indexMap(mapEl); } catch (e) { mapEl.innerHTML = '<p class="map-fail">地図の描画に失敗しました</p>'; if (window.console) console.error(e); }
})();
