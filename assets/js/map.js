/* map.js - Leaflet helpers */
(function () {
  'use strict';
  var C = window.C;
  var COLORS = ['#c4572e', '#e0a526', '#2f4ba0', '#4a6b3a', '#a23b6b', '#0e8a8a', '#8a5a2b', '#d9732b', '#5b4aa6', '#3b7a57'];
  C.dayColor = function (n) { return COLORS[(n - 1 + COLORS.length) % COLORS.length]; };

  function ok(el) {
    if (window.L) return true;
    el.innerHTML = '<p class="map-fail">地図ライブラリを読み込めませんでした（オフライン？）</p>';
    return false;
  }
  function baseMap(el, opts) {
    var map = L.map(el, Object.assign({ scrollWheelZoom: false, zoomSnap: 0.25 }, opts || {}));
    // OSM's tile servers reject file:// pages (no Referer), so use Esri tiles, which need no key or Referer.
    var ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
    var topo = L.tileLayer(ESRI + 'World_Topo_Map/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 18, attribution: 'Tiles &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors, and the GIS user community'
    });
    var sat = L.tileLayer(ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 18, attribution: 'Tiles &copy; Esri, Maxar, Earthstar Geographics, and the GIS User Community'
    });
    topo.addTo(map);
    L.control.layers({ '地図': topo, '衛星写真': sat }, null, { position: 'topright' }).addTo(map);
    if (C.mapGuard) C.mapGuard(el, map);
    map.on('click', function () { map.scrollWheelZoom.enable(); });
    map.on('mouseout', function () { map.scrollWheelZoom.disable(); });
    return map;
  }
  function downsample(pts, max) {
    if (pts.length <= max) return pts;
    var step = pts.length / max, out = [];
    for (var i = 0; i < max; i++) out.push(pts[Math.floor(i * step)]);
    out.push(pts[pts.length - 1]);
    return out;
  }
  function marker(latlng, label, color, off) {
    off = off || [0, 0];
    var icon = L.divIcon({
      className: 'dm-wrap', iconSize: [28, 28], iconAnchor: [14 - off[0], 14 - off[1]], popupAnchor: [off[0], -14 + off[1]],
      html: '<span class="dm" style="background:' + color + '">' + label + '</span>'
    });
    return L.marker(latlng, { icon: icon, riseOnHover: true });
  }
  function stripFor(day, placeKey, n) {
    var ps = C.dayPhotos(day), m = ps.filter(function (p) { return p.place === placeKey; });
    if (m.length < 3) m = ps;
    if (m.length <= n) return m;
    var step = m.length / n, out = [];
    for (var i = 0; i < n; i++) out.push(m[Math.floor(i * step)]);
    return out;
  }
  function popupFor(day, placeKey) {
    var box = C.el('div', { class: 'pop' });
    box.appendChild(C.el('div', { class: 'pop-k', text: 'DAY ' + C.pad(day.day) + ' · ' + C.placeName(placeKey) }));
    var t = C.el('div', { class: 'pop-t', text: C.dayTitle(day) });
    box.appendChild(t);
    var st = stripFor(day, placeKey, 6);
    if (st.length) {
      var strip = C.el('div', { class: 'pop-strip' });
      var all = C.dayPhotos(day);
      st.forEach(function (p) {
        var a = C.el('a', { href: 'day.html?d=' + day.day });
        var i = new Image(); i.src = C.src(p, 'thumb'); i.alt = ''; i.loading = 'lazy'; i.decoding = 'async';
        a.appendChild(i); strip.appendChild(a);
      });
      box.appendChild(strip);
    }
    box.appendChild(C.el('a', { class: 'pop-link', href: 'day.html?d=' + day.day, text: 'この日を読む →' }));
    return box;
  }

  C.indexMap = function (el) {
    if (!ok(el)) return;
    var map = baseMap(el);
    var gps = C.photos.filter(C.inMorocco).map(function (p) { return [p.lat, p.lng]; });
    var bounds = L.latLngBounds([[27.5, -13], [36, -1]]);
    if (gps.length > 1) {
      var line = downsample(gps, 450);
      L.polyline(line, { color: '#fff', weight: 6, opacity: 0.8 }).addTo(map);
      var pl = L.polyline(line, { color: '#c4572e', weight: 3, opacity: 0.9, lineJoin: 'round' }).addTo(map);
      bounds = pl.getBounds();
    }
    var seen = {};
    var pts = [];
    C.days().forEach(function (d) {
      var done = {};
      d.places.forEach(function (k) {
        var pl = C.places[k];
        if (!pl || pl.lat == null || done[k]) return;
        done[k] = 1;
        if (!C.inMorocco({ lat: pl.lat, lng: pl.lng })) return;
        var n = seen[k] = (seen[k] || 0) + 1;
        var off = n === 1 ? [0, 0] : [Math.round(Math.cos(n * 1.15) * 17), Math.round(Math.sin(n * 1.15) * 17)];
        var m = marker([pl.lat, pl.lng], d.day, C.dayColor(d.day), off).addTo(map);
        m.bindPopup(function () { return popupFor(d, k); }, { maxWidth: 300, minWidth: 220 });
        pts.push([pl.lat, pl.lng]);
      });
    });
    if (!gps.length && pts.length) bounds = L.latLngBounds(pts);
    map.fitBounds(bounds.pad(0.12));
    setTimeout(function () { map.invalidateSize(); }, 300);
    return map;
  };

  C.dayMap = function (el, day, photos) {
    if (!ok(el)) return null;
    var gps = photos.filter(function (p) { return p.lat != null && p.lng != null; });
    var pins = day.places.map(function (k) { return C.places[k]; }).filter(function (p) { return p && p.lat != null; });
    if (!gps.length && !pins.length) return null;
    var map = baseMap(el), color = C.dayColor(day.day), all = [];
    if (gps.length > 1) {
      var line = downsample(gps.map(function (p) { return [p.lat, p.lng]; }), 400);
      L.polyline(line, { color: '#fff', weight: 6, opacity: 0.8 }).addTo(map);
      L.polyline(line, { color: color, weight: 3, opacity: 0.9 }).addTo(map);
    }
    gps.forEach(function (p) {
      var ll = [p.lat, p.lng]; all.push(ll);
      var c = L.circleMarker(ll, { radius: 5, color: '#fff', weight: 1.5, fillColor: color, fillOpacity: 1 }).addTo(map);
      c.on('click', function () { Lightbox.open(photos, photos.indexOf(p)); });
    });
    pins.forEach(function (p) {
      var ll = [p.lat, p.lng];
      if (gps.length) { if (!C.inMorocco({ lat: p.lat, lng: p.lng })) return; }
      all.push(ll);
      L.marker(ll, { icon: L.divIcon({ className: 'pin-wrap', html: '<span class="pin">' + C.esc(p.name) + '</span>', iconSize: [0, 0] }), interactive: false }).addTo(map);
    });
    if (all.length) map.fitBounds(L.latLngBounds(all).pad(0.2), { maxZoom: 14 });
    else map.setView([31.6, -8], 6);
    setTimeout(function () { map.invalidateSize(); }, 300);
    return map;
  };
})();
