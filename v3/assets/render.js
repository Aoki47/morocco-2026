/* v3 render.js - edition object -> HTML (layout look is done in themes.css via body[data-layout]) */
(function () {
  'use strict';
  var V = window.V3, esc = V.esc;
  var WHO = { me: ['ワシ', 'ワ'], aibou: ['相方', '相'], police: ['警察', '警'], kid: ['子ども', '子'] };
  var LIVE_SVG = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><circle cx="12" cy="12" r="2.6" fill="currentColor"/><circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="9.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="2.2 2.4"/></svg>';
  var TIP_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 21h6M10 17h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V17h5.2v-1.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function nl(s) { return esc(s).replace(/\n/g, '<br>'); }
  function paras(a) { return (Array.isArray(a) ? a : (a ? [a] : [])).filter(Boolean); }

  /* one clickable photo. o: kind('thumb'|'large'), cap, eager, cls */
  function photo(id, o) {
    o = o || {};
    var p = V.byId[id];
    if (!p) { if (window.console) console.warn('[v3] unknown photo id', id); return ''; }
    var ar = p.w && p.h ? (p.w / p.h).toFixed(4) : '1.5';
    return '<div class="ph' + (p.live ? ' is-live' : '') + (o.cls ? ' ' + o.cls : '') + '" data-id="' + esc(id) + '" data-cap="' + esc(o.cap || '') + '" style="--ar:' + ar + '" role="button" tabindex="0" aria-label="写真を拡大">' +
      '<img src="' + V.src(id, o.kind) + '" alt="' + esc(o.cap || '') + '"' + (p.w && p.h ? ' width="' + p.w + '" height="' + p.h + '"' : '') + ' loading="' + (o.eager ? 'eager' : 'lazy') + '" decoding="async">' +
      (p.live ? '<span class="live-badge" title="ライブフォトを再生">' + LIVE_SVG + '<b>LIVE</b></span>' : '') + '</div>';
  }
  function photoList(ids, cap, kind) { return (ids || []).map(function (id) { return photo(id, { cap: cap, kind: kind }); }).join(''); }

  var B = {
    p: function (b) { return '<p class="b-p rv">' + nl(b.text) + '</p>'; },
    photo: function (b) {
      var size = /^(full|wide|inline)$/.test(b.size) ? b.size : 'wide';
      var h = photo(b.id, { cap: b.caption, kind: size === 'inline' ? 'thumb' : 'large' });
      if (!h) return '';
      return '<figure class="b-photo size-' + size + ' rv">' + h + (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>';
    },
    photos: function (b) {
      var l = /^(grid|pair|strip|stack)$/.test(b.layout) ? b.layout : 'grid';
      var inner = photoList(b.ids, b.caption);
      if (!inner) return '';
      var n = (b.ids || []).length;
      return '<figure class="b-photos pl-' + l + ' n' + Math.min(n, 9) + ' rv"><div class="pl-in">' + inner + '</div>' + (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>';
    },
    quote: function (b) { return '<blockquote class="b-quote rv"><p>' + nl(b.text) + '</p>' + (b.by ? '<cite>' + esc(b.by) + '</cite>' : '') + '</blockquote>'; },
    chat: function (b) {
      var out = '<div class="b-chat">';
      (b.lines || []).forEach(function (l) {
        var who = l.who || 'narr';
        if (who === 'narr') { out += '<div class="ln narr rv"><span>' + nl(l.text) + '</span></div>'; return; }
        var meta = WHO[who] || [who, String(who).charAt(0)];
        var me = who === 'me';
        var cls = 'ln rv ' + (me ? 'me' : 'other') + ' who-' + esc(who);
        var body = '';
        if (l.photo) { var ph = photo(l.photo, { cap: l.text || '' }); if (ph) body += '<div class="bubble img">' + ph + '</div>'; }
        if (l.text) body += '<div class="bubble">' + nl(l.text) + '</div>';
        if (!body) return;
        out += '<div class="' + cls + '">' + (me ? '' : '<div class="av" aria-hidden="true">' + esc(meta[1]) + '</div>') +
          '<div class="bb">' + (me ? '' : '<div class="nm">' + esc(meta[0]) + '</div>') + body + '</div></div>';
      });
      return out + '</div>';
    },
    rank: function (b) {
      var sc = b.score ? '<div class="score" aria-label="' + esc(b.score.label) + ' ' + esc(b.score.value) + '"><span class="sc-l">' + esc(b.score.label) + '</span><b class="sc-v">' + esc(b.score.value) + '</b></div>' : '';
      var ph = photoList(b.ids, b.title);
      return '<article class="b-rank rv"><div class="rk-head"><b class="rk-num">' + esc(b.n) + '</b><h3>' + esc(b.title) + '</h3>' + sc + '</div>' +
        '<p class="rk-text">' + nl(b.text) + '</p>' + (ph ? '<div class="rk-ph n' + Math.min((b.ids || []).length, 6) + '">' + ph + '</div>' : '') + '</article>';
    },
    'case': function (b) {
      var f = b.fields || {}, dl = Object.keys(f).map(function (k) { return '<div><dt>' + esc(k) + '</dt><dd>' + esc(f[k]) + '</dd></div>'; }).join('');
      var ph = photoList(b.ids, b.title);
      return '<article class="b-case rv"><div class="case-top"><span class="case-no">' + esc(b.no) + '</span></div><h3>' + esc(b.title) + '</h3>' +
        (dl ? '<dl>' + dl + '</dl>' : '') + '<p class="case-text">' + nl(b.text) + '</p>' + (ph ? '<div class="case-ph n' + Math.min((b.ids || []).length, 6) + '">' + ph + '</div>' : '') +
        '<div class="stamp" aria-hidden="true">' + (b.stamp ? esc(b.stamp) : '') + '</div></article>';
    },
    tip: function (b) { return '<aside class="b-tip rv"><div class="tip-ic">' + TIP_SVG + '</div><div class="tip-b"><h4>' + esc(b.title) + '</h4><p>' + nl(b.text) + '</p></div></aside>'; },
    cost: function (b) {
      return '<table class="b-cost rv"><tbody>' + (b.items || []).map(function (i) { return '<tr><th scope="row">' + esc(i.label) + '</th><td>' + esc(i.value) + '</td></tr>'; }).join('') + '</tbody></table>';
    },
    stat: function (b) {
      return '<div class="b-stat rv c' + Math.min((b.items || []).length, 6) + '">' + (b.items || []).map(function (i, k) {
        var v = String(i.value == null ? '' : i.value), num = /^\d+$/.test(v) && v.length < 7 ? ' data-n="' + v + '"' : '';
        return '<div class="st s' + (k % 4) + '"><div class="st-n"><b class="st-v"' + num + '>' + esc(v) + '</b><span class="st-u">' + esc(i.unit || '') + '</span></div><span class="st-l">' + esc(i.label) + '</span></div>';
      }).join('') + '</div>';
    },
    map: function (b) {
      return '<figure class="b-map rv"><div class="mapbox" data-dates="' + esc((b.dates || []).join(',')) + '" data-places="' + esc((b.places || []).join(',')) + '"></div>' + (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>';
    },
    timeline: function (b) {
      return '<ol class="b-tl rv">' + (b.items || []).map(function (i) { return '<li><time>' + esc(i.time) + '</time><span>' + nl(i.text) + '</span></li>'; }).join('') + '</ol>';
    },
    divider: function () { return '<div class="b-div rv" role="separator"><i></i></div>'; }
  };

  function block(b) {
    if (!b || !B[b.t]) { if (window.console && b) console.warn('[v3] unknown block', b.t); return ''; }
    try { return B[b.t](b); } catch (e) { if (window.console) console.warn('[v3] block error', b.t, e); return ''; }
  }
  function kan(n) {
    var d = '〇一二三四五六七八九';
    if (n < 10) return d.charAt(n);
    if (n === 10) return '十';
    if (n < 20) return '十' + d.charAt(n - 10);
    return (n % 10 === 0) ? d.charAt(n / 10) + '十' : d.charAt(Math.floor(n / 10)) + '十' + d.charAt(n % 10);
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  V.render = function (ed) {
    var chs = ed.chapters || [];
    var h = '<div class="ed" data-key="' + esc(ed.key) + '">';
    /* cover */
    h += '<section class="cover" id="top"><div class="cv-photo">' + (ed.hero ? photo(ed.hero, { kind: 'large', eager: true, cap: ed.title }) : '') + '</div>' +
      '<div class="cv-txt"><div class="cv-head"><div class="cv-badge">' + esc(ed.label || '') + '</div><h1 class="cv-title">' + nl(ed.title) + '</h1>' +
      (ed.subtitle ? '<p class="cv-sub">' + nl(ed.subtitle) + '</p>' : '') + '</div>' +
      (paras(ed.intro).length ? '<div class="cv-intro">' + paras(ed.intro).map(function (t) { return '<p>' + nl(t) + '</p>'; }).join('') + '</div>' : '') +
      '<div class="cv-cue" aria-hidden="true"><span></span></div></div></section>';
    h += '<div class="ed-body">';
    /* toc */
    h += '<nav class="toc" aria-label="目次"><h2 class="toc-h">目次</h2><ol>' + chs.map(function (c, i) {
      return '<li><a href="#' + esc(c.id) + '" data-go="' + esc(c.id) + '"><span class="n">' + pad(i + 1) + '</span><span class="k">' + esc(c.kicker || '') + '</span><b>' + esc(c.title) + '</b></a></li>';
    }).join('') + '</ol></nav>';
    h += '<div class="chaps">';
    chs.forEach(function (c, i) {
      h += '<section class="chap' + (c.hero ? ' has-hero' : '') + '" id="' + esc(c.id) + '" data-i="' + i + '"><header class="ch-head">' +
        (c.hero ? '<div class="ch-hero">' + photo(c.hero, { kind: 'large', cap: c.title }) + '</div>' : '') +
        '<div class="ch-txt"><div class="ch-kicker"><span class="ch-no">' + pad(i + 1) + '</span><span class="ch-kan" aria-hidden="true">' + kan(i + 1) + '</span><span class="ch-k">' + esc(c.kicker || '') + '</span></div>' +
        '<h2 class="ch-title">' + nl(c.title) + '</h2>' + (c.lead ? '<p class="ch-lead">' + nl(c.lead) + '</p>' : '') + '</div></header>' +
        '<div class="ch-body">' + (c.blocks || []).map(block).join('') + '</div></section>';
    });
    h += '</div></div>';
    /* outro + footer */
    var out = paras(ed.outro);
    h += '<section class="outro">' + (out.length ? '<div class="out-in">' + out.map(function (t) { return '<p class="rv">' + nl(t) + '</p>'; }).join('') + '</div>' : '') + '</section>';
    h += '<footer class="ftr"><a class="ftr-back" href="../index.html">通常版はこちら</a><span class="ftr-tag">v3 実験版</span><small>Tiles &copy; Esri</small></footer>';
    return h + '</div>';
  };
})();
