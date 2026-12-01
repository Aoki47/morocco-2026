/* day.js */
(function () {
  'use strict';
  var C = window.C, app = C.$('#app'), days = C.days();
  C.init('day', false);
  document.body.classList.add('over-hero');

  var n = 1;
  try { n = parseInt(new URLSearchParams(location.search).get('d'), 10) || 1; } catch (e) {}
  var day = C.dayByNo(n) || days[0];
  if (!day) {
    app.appendChild(C.el('div', { class: 'sec narrow' }, [C.el('div', { class: 'notice', text: '表示できるデータがありません。' })]));
    return;
  }
  var idx = days.indexOf(day), photos = C.dayPhotos(day);
  var color = C.dayColor(day.day);

  /* hero */
  var hero = C.el('header', { class: 'hero hero-day' });
  var bg = C.el('div', { class: 'hero-bg' });
  var hp = C.heroFor(day); if (hp) bg.appendChild(C.img(hp, 'large', { eager: true }));
  hero.appendChild(bg); hero.appendChild(C.el('div', { class: 'hero-shade' }));
  var hin = C.el('div', { class: 'hero-in' });
  hin.appendChild(C.el('div', { class: 'kicker light', text: 'DAY ' + C.pad(day.day) + ' · ' + C.fmtDate(day.date) + ' ' + C.weekday(day.date) }));
  hin.appendChild(C.bind(C.el('h1', { class: 'hero-title' }), function () { return C.dayTitle(day); }));
  if (day.route) hin.appendChild(C.el('p', { class: 'hero-sub route', text: day.route }));
  if (day.highlights.length) {
    var tg = C.el('div', { class: 'tags light' });
    day.highlights.forEach(function (t) { tg.appendChild(C.el('span', { text: t })); });
    hin.appendChild(tg);
  }
  hero.appendChild(hin);
  app.appendChild(hero);
  C.onTone(function () { document.title = 'Day ' + C.pad(day.day) + ' ' + C.dayTitle(day) + ' | MAROC 2026'; });
  document.title = 'Day ' + C.pad(day.day) + ' ' + C.dayTitle(day) + ' | MAROC 2026';

  C.notice(app, hero);

  /* map */
  var hasGps = photos.some(function (p) { return p.lat != null; }) || day.places.some(function (k) { return C.places[k] && C.places[k].lat != null; });
  var mapEl = null;
  if (hasGps) {
    var sm = C.el('section', { class: 'sec rv' });
    sm.appendChild(C.el('div', { class: 'kicker', text: 'TODAY\'S ROUTE' }));
    mapEl = C.el('div', { class: 'map map-day' });
    sm.appendChild(mapEl);
    sm.appendChild(C.el('p', { class: 'hint', text: '丸をクリックするとその場所の写真が開きます' }));
    app.appendChild(sm);
  }

  /* article */
  var art = C.el('article', { class: 'sec narrow article' });
  app.appendChild(art);
  function renderArticle() {
    art.innerHTML = '';
    var paras = C.paras(day.text);
    var inl = day.inline.filter(function (id) { return C.byId[id]; }).map(function (id) { return C.byId[id]; });
    if (!paras.length && !inl.length) {
      if (!C.story) return;
      art.appendChild(C.el('p', { class: 'prose-empty', text: 'この日の本文はまだありません。' }));
      return;
    }
    /* groups alternating 1,2,1,2 */
    var groups = [], k = 0, one = true;
    while (k < inl.length) {
      var take = one ? 1 : 2;
      if (k + take > inl.length) take = inl.length - k;
      groups.push(inl.slice(k, k + take)); k += take; one = !one;
    }
    var slots = paras.map(function () { return []; }), tail = [];
    groups.forEach(function (g, j) {
      if (!paras.length) { tail.push(g); return; }
      var at = Math.min(paras.length - 1, Math.max(0, Math.floor((j + 1) * paras.length / (groups.length + 1)) - (paras.length > groups.length ? 0 : 0)));
      slots[at].push(g);
    });
    var wrap = C.el('div', { class: 'prose tx' });
    var listForLb = photos.length ? photos : inl;
    function fig(g) {
      var f = C.el('div', { class: 'figs ' + (g.length > 1 ? 'two' : 'one') });
      g.forEach(function (p) {
        var i = listForLb.indexOf(p), lst = listForLb;
        if (i < 0) { lst = [p]; i = 0; }
        var fg = C.el('figure', { class: 'fig' });
        fg.appendChild(C.thumb(p, lst, i, 'inl'));
        var cap = day.captions[p.id] || C.caption(p.id);
        if (cap) fg.appendChild(C.el('figcaption', { text: cap }));
        f.appendChild(fg);
      });
      f.classList.add('rv'); return f;
    }
    paras.forEach(function (t, i) {
      var p = C.el('p', { text: t }); wrap.appendChild(p);
      slots[i].forEach(function (g) { wrap.appendChild(fig(g)); });
    });
    tail.forEach(function (g) { wrap.appendChild(fig(g)); });
    art.appendChild(wrap);
    C.reveal(art);
  }
  renderArticle(); C.onTone(renderArticle);

  /* all photos */
  var sg = C.el('section', { class: 'sec wide rv', id: 'photos' });
  if (photos.length) {
    sg.appendChild(C.el('div', { class: 'kicker', text: 'PHOTOS' }));
    sg.appendChild(C.el('h2', { class: 'h2', text: 'この日の写真 (' + photos.length + '枚)' }));
    var ms = C.el('div', { class: 'masonry' });
    photos.forEach(function (p, i) { ms.appendChild(C.thumb(p, photos, i)); });
    sg.appendChild(ms);
    app.appendChild(sg);
  } else if (C.photos.length) {
    sg.classList.add('narrow'); sg.classList.remove('wide');
    sg.appendChild(C.el('div', { class: 'kicker', text: 'EPILOGUE' }));
    sg.appendChild(C.el('p', { class: 'lead', text: 'この日の写真はありません。旅の記憶は、ここで静かに幕を閉じます。' }));
    sg.appendChild(C.el('p', { class: 'center' }, [C.el('a', { class: 'btn', href: 'gallery.html', text: 'ギャラリーで全写真を見る →' })]));
    app.appendChild(sg);
  }

  /* prev / next */
  var nav = C.el('nav', { class: 'daynav sec wide' });
  function navCard(d, dir) {
    var a = C.el('a', { class: 'dn ' + dir, href: 'day.html?d=' + d.day });
    var cp = C.coverFor(d);
    if (cp) a.appendChild(C.el('div', { class: 'dn-img' }, [C.img(cp, 'thumb')]));
    var b = C.el('div', { class: 'dn-b' });
    b.appendChild(C.el('div', { class: 'kicker', text: (dir === 'prev' ? '← PREV · ' : 'NEXT · ') + 'DAY ' + C.pad(d.day) + (dir === 'prev' ? '' : ' →') }));
    b.appendChild(C.bind(C.el('div', { class: 'dn-t' }), function () { return C.dayTitle(d); }));
    a.appendChild(b); return a;
  }
  if (days[idx - 1]) nav.appendChild(navCard(days[idx - 1], 'prev')); else nav.appendChild(C.el('span'));
  if (days[idx + 1]) nav.appendChild(navCard(days[idx + 1], 'next')); else nav.appendChild(C.el('a', { class: 'dn next end', href: 'index.html', html: '<div class="dn-b"><div class="kicker">THE END →</div><div class="dn-t">トップへ戻る</div></div>' }));
  app.appendChild(nav);

  if (C.mobileDay) C.mobileDay(day, days, idx, art);
  C.reveal(document);
  if (mapEl) { try { C.dayMap(mapEl, day, photos); } catch (e) { if (window.console) console.error(e); } }
})();
