/* gallery.js */
(function () {
  'use strict';
  var C = window.C, app = C.$('#app'), days = C.days();
  C.init('gallery', false);

  var q = {};
  try { var u = new URLSearchParams(location.search); q.day = parseInt(u.get('day'), 10) || 0; q.place = u.get('place') || ''; } catch (e) { q = {}; }
  var state = { day: q.day || 0, place: q.place || '', live: false };

  var head = C.el('header', { class: 'page-head' }, [
    C.el('div', { class: 'kicker', text: 'GALLERY' }),
    C.el('h1', { class: 'h1', text: '全写真' }),
    C.el('p', { class: 'count', id: 'count' })
  ]);
  app.appendChild(head);
  C.notice(app);

  var bar = C.el('div', { class: 'filters' });
  app.appendChild(bar);
  var grid = C.el('div', { class: 'masonry gal' });
  var wrap = C.el('section', { class: 'sec wide' }, [grid]);
  app.appendChild(wrap);

  var dayOf = {};
  days.forEach(function (d) { d.photoDates.forEach(function (x) { dayOf[x] = d.day; }); });
  var placeCount = {};
  C.photos.forEach(function (p) { if (p.place) placeCount[p.place] = (placeCount[p.place] || 0) + 1; });

  function chip(label, count, active, fn, color) {
    var b = C.el('button', { type: 'button', class: 'chip' + (active ? ' on' : '') });
    if (color) b.style.setProperty('--c', color);
    b.innerHTML = C.esc(label) + (count != null ? ' <small>' + count + '</small>' : '');
    b.addEventListener('click', fn); return b;
  }
  function buildBar() {
    bar.innerHTML = '';
    var r1 = C.el('div', { class: 'chips' });
    r1.appendChild(C.el('span', { class: 'chips-l', text: 'DAY' }));
    r1.appendChild(chip('すべて', C.photos.length, !state.day, function () { state.day = 0; refresh(); }));
    days.forEach(function (d) {
      var c = C.dayPhotos(d).length; if (!c) return;
      r1.appendChild(chip('Day ' + d.day, c, state.day === d.day, function () { state.day = d.day; refresh(); }, C.dayColor(d.day)));
    });
    var r2 = C.el('div', { class: 'chips' });
    r2.appendChild(C.el('span', { class: 'chips-l', text: 'PLACE' }));
    r2.appendChild(chip('すべて', null, !state.place, function () { state.place = ''; refresh(); }));
    Object.keys(C.places).filter(function (k) { return placeCount[k]; }).sort(function (a, b) { return placeCount[b] - placeCount[a]; }).forEach(function (k) {
      r2.appendChild(chip(C.places[k].name, placeCount[k], state.place === k, function () { state.place = state.place === k ? '' : k; refresh(); }));
    });
    var r3 = C.el('div', { class: 'chips' });
    var liveN = C.photos.filter(function (p) { return p.live; }).length;
    r3.appendChild(chip('LIVEのみ', liveN, state.live, function () { state.live = !state.live; refresh(); }, '#c4572e'));
    bar.appendChild(r1); bar.appendChild(r2); bar.appendChild(r3);
  }
  function render() {
    var list = C.photos.filter(function (p) {
      if (state.day && dayOf[p.date] !== state.day) return false;
      if (state.place && p.place !== state.place) return false;
      if (state.live && !p.live) return false;
      return true;
    });
    grid.innerHTML = '';
    var frag = document.createDocumentFragment();
    list.forEach(function (p, i) { frag.appendChild(C.thumb(p, list, i)); });
    grid.appendChild(frag);
    C.$('#count').textContent = list.length + ' 枚' + (list.length !== C.photos.length ? ' / 全 ' + C.photos.length + ' 枚' : '');
    if (!list.length) grid.appendChild(C.el('p', { class: 'empty', text: '該当する写真がありません。' }));
  }
  function refresh() { buildBar(); render(); }
  refresh();
  C.reveal(document);
})();
