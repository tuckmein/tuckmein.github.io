// Tuck Me In web demo: the same rules, drawing and sounds as the Flutter game (lib/features/game).
// GameEngine, RuleChecker and WinChecker are ported one to one; BlanketPainting, HeadsLayerPainter and
// BedFramePainter keep their sizes as fractions of a cell.
(function () {
  'use strict';
  var root = document.querySelector('[data-game]');
  if (!root) return;
  var T = window.TMI || { str: {}, base: '../assets/' };
  var S = T.str;
  var IMG = T.base + 'img/';
  var A = window.TMIAudio || { play: function () {}, startMusic: function () {} };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Levels (book 1, from assets/levels/level_pack.json) ---------- */
  var LEVELS = [
    { id: 8, w: 4, h: 4, toys: [[5, 'pinecone']], clues: [['rabbit', 2, 4], ['hedgehog', 13, 8], ['bear', 9, 3]],
      sol: [[2, 1, 0, 4], [13, 14, 15, 11, 10, 6, 7, 3], [9, 8, 12]] },
    { id: 12, w: 4, h: 4, toys: [[13, 'pinecone']], clues: [['bear', 12, 4], ['hedgehog', 5, 8], ['rabbit', 9, 3]],
      sol: [[12, 8, 4, 0], [5, 1, 2, 3, 7, 11, 15, 14], [9, 10, 6]] },
    { id: 17, w: 5, h: 5, toys: [[12, 'pinecone'], [23, 'mushroom']], clues: [['bear', 11, 10], ['rabbit', 10, 6], ['hedgehog', 8, 7]],
      sol: [[11, 16, 15, 20, 21, 22, 17, 18, 19, 24], [10, 5, 0, 1, 6, 7], [8, 13, 14, 9, 4, 3, 2]] }
  ];

  /* ---------- Species styles (species_style.dart) ---------- */
  var STYLE = {
    rabbit: { light: '#A6C394', dark: '#86AA87', edge: '#587E5F', soft: '#456A51', stitch: '#F6EDCB', label: '#3B6045', border: '#A4B28B', pattern: 'dots' },
    bear: { light: '#DDA7B5', dark: '#BD8099', edge: '#955D76', soft: '#80475F', stitch: '#FFF0D2', label: '#71485A', border: '#BA91A1', pattern: 'clouds' },
    hedgehog: { light: '#B7BBDB', dark: '#929ACA', edge: '#686F9D', soft: '#626B9D', stitch: '#FFF0D2', label: '#565C89', border: '#9CA2C1', pattern: 'leaves' }
  };
  function mix(a, b, t) {
    var pa = hex(a), pb = hex(b);
    return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(pa[i] + (pb[i] - pa[i]) * t); }).join(',') + ')';
  }
  function hex(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function rgba(h, a) { var p = hex(h); return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')'; }

  /* ---------- Engine (game_engine.dart, rule_checker.dart, win_checker.dart) ---------- */
  function Level(d) {
    this.w = d.w; this.h = d.h; this.d = d;
    this.clues = d.clues.map(function (c) { return { species: c[0], root: c[1], length: c[2] }; });
    this.toys = d.toys.map(function (t) { return { cell: t[0], kind: t[1] }; });
  }
  Level.prototype.cellCount = function () { return this.w * this.h; };
  Level.prototype.hasToy = function (c) { return this.toys.some(function (t) { return t.cell === c; }); };
  Level.prototype.headAt = function (c) { for (var i = 0; i < this.clues.length; i++) if (this.clues[i].root === c) return i; return -1; };
  Level.prototype.x = function (c) { return c % this.w; };
  Level.prototype.y = function (c) { return Math.floor(c / this.w); };
  Level.prototype.at = function (x, y) { return y * this.w + x; };
  function adjacent(L, a, b) { return Math.abs(L.x(a) - L.x(b)) + Math.abs(L.y(a) - L.y(b)) === 1; }
  function straightLine(L, from, to) {
    var fx = L.x(from), fy = L.y(from), tx = L.x(to), ty = L.y(to);
    if (from === to || (fx !== tx && fy !== ty)) return null;
    var sx = Math.sign(tx - fx), sy = Math.sign(ty - fy), n = Math.abs(tx - fx) + Math.abs(ty - fy), out = [];
    for (var i = 1; i <= n; i++) out.push(L.at(fx + sx * i, fy + sy * i));
    return out;
  }
  function checkStep(L, paths, animal, cell) {
    var head = L.headAt(cell);
    if (head >= 0 && head !== animal) return 'head';
    for (var i = 0; i < paths.length; i++) if (i !== animal && paths[i].indexOf(cell) >= 0) return 'blanket';
    return null;
  }
  function isWin(L, paths) {
    var covered = [], total = 0;
    for (var a = 0; a < paths.length; a++) {
      var p = paths[a], c = L.clues[a];
      if (p.length !== c.length || p[0] !== c.root) return false;
      for (var i = 0; i < p.length; i++) {
        if (covered[p[i]] || L.hasToy(p[i])) return false;
        covered[p[i]] = true; total++;
        if (i > 0 && !adjacent(L, p[i - 1], p[i])) return false;
      }
    }
    return total === L.cellCount() - L.toys.length;
  }
  function same(a, b) { if (a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }

  var game = null; // { L, paths, lives, history, gesture, selected }
  function start(L) { return { L: L, paths: L.clues.map(function () { return []; }), lives: 3, history: [], gesture: null, selected: null }; }
  function locked(s) { return s.lives <= 0 || won(s); }
  function won(s) { return !s.gesture && isWin(s.L, s.paths); }
  function pathOf(s, a) { return s.gesture && s.gesture.animal === a ? s.gesture.path : s.paths[a]; }
  function covered(s, a) { var p = pathOf(s, a); return p.length ? p.length : 1; }
  function finished(s, a) { return covered(s, a) === s.L.clues[a].length; }

  function pointerDown(s, cell) {
    if (locked(s) || s.gesture) return;
    var head = s.L.headAt(cell);
    if (head >= 0) {
      var ex = s.paths[head];
      s.gesture = { animal: head, original: ex, path: ex.length ? ex.slice() : [cell], pendingCut: ex.length >= 2 ? 0 : null, blocked: null, hitLimit: false };
      return;
    }
    for (var a = 0; a < s.paths.length; a++) {
      var p = s.paths[a], i = p.indexOf(cell);
      if (p.length < 2 || i < 0) continue;
      s.gesture = { animal: a, original: p, path: p.slice(), pendingCut: i === p.length - 1 ? null : i, blocked: null, hitLimit: false };
      return;
    }
  }
  function moveOne(s, g, cell) {
    var i = g.path.indexOf(cell);
    if (i >= 0) { g.path = g.path.slice(0, i + 1); g.blocked = null; return; }
    if (g.path.length >= s.L.clues[g.animal].length || s.L.hasToy(cell)) { g.hitLimit = true; g.blocked = null; return; }
    var reason = checkStep(s.L, s.paths, g.animal, cell);
    if (reason) { g.blocked = { cell: cell, reason: reason }; return; }
    g.path = g.path.concat([cell]); g.blocked = null;
  }
  function dragTo(s, cell) {
    var g = s.gesture; if (!g) return;
    var tip = function () { return g.path[g.path.length - 1]; };
    if (g.pendingCut !== null) {
      if (cell === g.path[g.pendingCut]) return;
      g.path = g.path.slice(0, g.pendingCut + 1); g.pendingCut = null;
    }
    if (g.path.indexOf(cell) >= 0 || adjacent(s.L, tip(), cell)) { moveOne(s, g, cell); return; }
    if (g.blocked && g.blocked.cell === cell) return;
    var line = straightLine(s.L, tip(), cell);
    if (!line) return;
    for (var k = 0; k < line.length; k++) {
      var before = g.path.length;
      moveOne(s, g, line[k]);
      if (g.blocked || g.path.length === before) break;
    }
  }
  function pointerUp(s) {
    var g = s.gesture; if (!g) return 'none';
    if (g.blocked) { s.gesture = null; s.lives -= 1; return 'lost'; }
    var next = g.path.length < 2 ? [] : g.path;
    s.gesture = null;
    if (same(next, g.original)) { if (g.original.length) s.selected = g.animal; return 'tap'; }
    s.history.push(s.paths.map(function (p) { return p.slice(); }));
    s.paths[g.animal] = next;
    if (s.selected === g.animal && !next.length) s.selected = null;
    return 'changed';
  }
  function tap(s, cell) {
    if (locked(s) || s.gesture || s.L.hasToy(cell)) return;
    for (var a = 0; a < s.paths.length; a++) if (s.paths[a].indexOf(cell) >= 0) { s.selected = a; return; }
    s.selected = null;
  }

  /* ---------- Images ---------- */
  var images = {};
  function load(name) {
    if (images[name]) return images[name];
    var im = new Image(); im.decoding = 'async'; im.src = IMG + name + '.webp';
    im.onload = function () { dirty = true; };
    images[name] = im; return im;
  }
  ['bed-cell-forest', 'bed-headboard-forest', 'toy-pinecone', 'toy-mushroom'].forEach(load);
  ['rabbit', 'bear', 'hedgehog'].forEach(function (a) { load('head-' + a + '-awake'); load('head-' + a + '-asleep'); });
  function ready(im) { return im && im.complete && im.naturalWidth > 0; }

  /* ---------- Layout ---------- */
  var MARGIN = 0.25, TOP = 0.79, HB_SHARE = 0.876, HB_ASPECT = 310 / 1640, HB_TOP = -0.02;
  var canvas = root.querySelector('canvas');
  var ctx = canvas.getContext('2d');
  var stage = root.querySelector('.g-board');
  var geo = { cell: 60, ox: 0, oy: 0, fw: 0, fh: 0, hb: null };
  var dpr = 1;

  function layout() {
    if (!game) return;
    var L = game.L;
    var W = stage.clientWidth, H = stage.clientHeight;
    var ref = Math.min(W / (4 + 2 * MARGIN), H / (4 + MARGIN + TOP), 84);
    var cell = Math.min(W / (L.w + 2 * MARGIN), H / (L.h + MARGIN + TOP), ref);
    var fw = (L.w + 2 * MARGIN) * cell, fh = (L.h + MARGIN + TOP) * cell;
    var hbw = HB_SHARE * (4 + 2 * MARGIN) * ref, scale = fw < hbw ? fw / hbw : 1;
    geo.cell = cell; geo.fw = fw; geo.fh = fh;
    geo.ox = (W - fw) / 2; geo.oy = (H - fh) / 2 + ref * 0.1;
    geo.hb = { w: hbw * scale, h: hbw * HB_ASPECT * scale, top: HB_TOP * ref * scale };
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    dirty = true;
    if (!root.classList.contains('is-playing') && typeof preview === 'function' && !inPreview) { inPreview = true; preview(); inPreview = false; }
  }
  var inPreview = false;
  // Board origin: the top-left of the squares.
  function bx() { return geo.ox + MARGIN * geo.cell; }
  function by() { return geo.oy + TOP * geo.cell; }
  function center(c) { return [bx() + (game.L.x(c) + 0.5) * geo.cell, by() + (game.L.y(c) + 0.5) * geo.cell]; }
  function cellAt(px, py, margin) {
    var L = game.L, cs = geo.cell, x = (px - bx()) / cs, y = (py - by()) / cs, m = margin || 0;
    if (x < -m || y < -m || x > L.w + m || y > L.h + m) return -1;
    x = Math.max(0, Math.min(L.w - 1, Math.floor(x))); y = Math.max(0, Math.min(L.h - 1, Math.floor(y)));
    return L.at(x, y);
  }

  /* ---------- Painting ---------- */
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : (ctx.rect(x, y, w, h)); }
  function paintFrame() {
    var c = geo.cell, x0 = geo.ox, y0 = geo.oy, w = geo.fw, h = geo.fh;
    function box(l, t, r, b, rad) { return [x0 + l * c, y0 + t * c, w - (l + r) * c, h - (t + b) * c, rad * c]; }
    var g, b, hb0 = images['bed-headboard-forest'];
    // The headboard stands behind the frame, as in the app.
    if (ready(hb0)) ctx.drawImage(hb0, x0 + (w - geo.hb.w) / 2, y0 + geo.hb.top, geo.hb.w, geo.hb.h);
    b = box(0, 0.5417, 0.0006, 0.006, 0.354);
    g = ctx.createLinearGradient(0, b[1], 0, b[1] + b[3]); g.addColorStop(0, '#C89E76'); g.addColorStop(0.5, '#AC805B'); g.addColorStop(1, '#855D40');
    rr.apply(null, b); ctx.fillStyle = g; ctx.fill();
    b = box(0.0417, 0.5937, 0.0423, 0.0478, 0.3125);
    g = ctx.createLinearGradient(0, b[1], 0, b[1] + b[3]); g.addColorStop(0, '#FFF5DD'); g.addColorStop(0.5, '#F8E7BD'); g.addColorStop(1, '#E3C592');
    rr.apply(null, b); ctx.fillStyle = g; ctx.fill();
    ctx.save(); rr.apply(null, b); ctx.clip();
    ctx.lineWidth = 0.1 * c; ctx.filter = 'blur(' + (0.05 * c) + 'px)';
    ctx.strokeStyle = 'rgba(255,251,231,0.67)'; rr(b[0] - 0.1 * c, b[1] - 0.06 * c, b[2] + 0.2 * c, b[3] + 0.2 * c, b[4]); ctx.stroke();
    ctx.strokeStyle = 'rgba(172,129,83,0.16)'; rr(b[0] - 0.1 * c, b[1] - 0.15 * c, b[2] + 0.2 * c, b[3] + 0.2 * c, b[4]); ctx.stroke();
    ctx.filter = 'none'; ctx.restore();
    b = box(0.0944, 0.6458, 0.1103, 0.1103, 0.2708);
    rr.apply(null, b); ctx.strokeStyle = 'rgba(255,249,227,0.8)'; ctx.lineWidth = 0.0208 * c; ctx.stroke();
    b = box(0.1771, 0.7187, 0.1783, 0.1832, 0.198);
    g = ctx.createLinearGradient(b[0], b[1], b[0] + b[2], b[1] + b[3]); g.addColorStop(0, '#B69C7C'); g.addColorStop(1, '#91755C');
    rr.apply(null, b); ctx.fillStyle = g; ctx.fill();
    ctx.save(); rr.apply(null, b); ctx.clip(); ctx.filter = 'blur(' + (0.04 * c) + 'px)';
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 0.17 * c; rr.apply(null, b); ctx.stroke(); ctx.filter = 'none'; ctx.restore();
    rr.apply(null, b); ctx.strokeStyle = '#A0876A'; ctx.lineWidth = 0.0229 * c; ctx.stroke();
  }
  function paintCells() {
    var L = game.L, cs = geo.cell, img = images['bed-cell-forest'];
    for (var c = 0; c < L.cellCount(); c++) {
      var x = bx() + L.x(c) * cs, y = by() + L.y(c) * cs;
      if (ready(img)) ctx.drawImage(img, x, y, cs, cs);
    }
    L.toys.forEach(function (t) {
      var im = images['toy-' + t.kind], x = bx() + L.x(t.cell) * cs, y = by() + L.y(t.cell) * cs, s = cs * 0.78;
      ctx.save(); ctx.fillStyle = 'rgba(60,40,20,0.22)'; ctx.filter = 'blur(' + cs * 0.05 + 'px)';
      ctx.beginPath(); ctx.ellipse(x + cs / 2, y + cs / 2 + s * 0.38, s * 0.38, s * 0.09, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      if (ready(im)) ctx.drawImage(im, x + (cs - s) / 2, y + (cs - s) / 2 - cs * 0.02, s, s);
    });
  }

  // blanket_outline.dart
  function outline(centers, h, outer, inner) {
    var p = new Path2D();
    if (!centers.length || h <= 0) return p;
    if (centers.length === 1) { p.arc(centers[0][0], centers[0][1], h, 0, Math.PI * 2); return p; }
    side(p, centers, h, outer, inner, true);
    roundEnd(p, centers[centers.length - 2], centers[centers.length - 1], h);
    var back = centers.slice().reverse();
    side(p, back, h, outer, inner, false);
    roundEnd(p, back[back.length - 2], back[back.length - 1], h);
    p.closePath(); return p;
  }
  function unit(v) { var d = Math.hypot(v[0], v[1]); return [v[0] / d, v[1] / d]; }
  function left(d) { return [d[1], -d[0]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
  function side(path, p, h, outer, inner, startNew) {
    var n0 = left(unit(sub(p[1], p[0]))), f = [p[0][0] + n0[0] * h, p[0][1] + n0[1] * h];
    if (startNew) path.moveTo(f[0], f[1]); else path.lineTo(f[0], f[1]);
    for (var i = 1; i < p.length - 1; i++) {
      var dIn = unit(sub(p[i], p[i - 1])), dOut = unit(sub(p[i + 1], p[i]));
      var cross = dIn[0] * dOut[1] - dIn[1] * dOut[0];
      if (Math.abs(cross) < 1e-6) continue;
      var nIn = left(dIn), nOut = left(dOut);
      var leftTurn = Math.hypot(dOut[0] - nIn[0], dOut[1] - nIn[1]) < 1e-6;
      var r = leftTurn ? inner : outer;
      var corner = [p[i][0] + nIn[0] * h + nOut[0] * h, p[i][1] + nIn[1] * h + nOut[1] * h];
      var from = [corner[0] - dIn[0] * r, corner[1] - dIn[1] * r];
      path.lineTo(from[0], from[1]);
      if (r < 1e-6) continue;
      path.arcTo(corner[0], corner[1], corner[0] + dOut[0] * r, corner[1] + dOut[1] * r, r);
    }
    var dl = unit(sub(p[p.length - 1], p[p.length - 2])), nl = left(dl), last = p[p.length - 1];
    path.lineTo(last[0] + nl[0] * h, last[1] + nl[1] * h);
  }
  function roundEnd(path, before, end, h) {
    var d = unit(sub(end, before)), a = Math.atan2(d[1], d[0]);
    // From the left side (a - 90deg) round the tip to the right side (a + 90deg), clockwise on screen.
    path.arc(end[0], end[1], h, a - Math.PI / 2, a + Math.PI / 2, false);
  }
  function radii(outer, inner, inset) { return [Math.max(0, outer - inset), Math.max(0, inner + inset)]; }
  function outlineAt(centers, cs, half, outer, inner, inset) {
    var r = radii(outer * cs, inner * cs, inset * cs);
    return outline(centers, (half - inset) * cs, r[0], r[1]);
  }

  function paintBlanket(cells, st, half, outer, inner, selected, alpha) {
    if (cells.length < 2) return;
    var cs = geo.cell, centers = cells.map(center);
    var o = outlineAt(centers, cs, half, outer, inner, 0);
    ctx.save(); ctx.globalAlpha = alpha == null ? 1 : alpha;
    if (selected) {
      ctx.save(); ctx.filter = 'blur(' + cs * 0.04 + 'px)'; ctx.fillStyle = 'rgba(255,251,231,0.75)';
      ctx.fill(outlineAt(centers, cs, half, outer, inner, -0.05)); ctx.restore();
    }
    ctx.save(); ctx.translate(0, cs * 0.06); ctx.filter = 'blur(' + cs * 0.09 + 'px)'; ctx.fillStyle = 'rgba(9,29,24,0.19)'; ctx.fill(o); ctx.restore();
    var xs = centers.map(function (p) { return p[0]; }), ys = centers.map(function (p) { return p[1]; });
    var minx = Math.min.apply(null, xs) - cs, maxx = Math.max.apply(null, xs) + cs, miny = Math.min.apply(null, ys) - cs, maxy = Math.max.apply(null, ys) + cs;
    var cx = (minx + maxx) / 2, cy = (miny + maxy) / 2, rad = 0.8 * Math.min(maxx - minx, maxy - miny) / 2 + cs * 0.2;
    var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rad, cs));
    g.addColorStop(0, st.light); g.addColorStop(1, st.dark);
    ctx.fillStyle = g; ctx.fill(o);
    ctx.save(); ctx.clip(o);
    ctx.strokeStyle = rgba(st.soft, 0.13); ctx.lineWidth = 0.073 * cs * 2; ctx.stroke(o);
    cells.forEach(function (c) { motif(c, st); });
    ctx.restore();
    ctx.strokeStyle = st.edge; ctx.lineWidth = 0.0146 * cs; ctx.stroke(outlineAt(centers, cs, half, outer, inner, 0.0073));
    if (half - 0.083 > 0.08) {
      ctx.setLineDash([cs * 0.03, cs * 0.036]); ctx.lineCap = 'round';
      ctx.strokeStyle = st.stitch; ctx.lineWidth = Math.max(1, cs * 0.0125);
      ctx.stroke(outlineAt(centers, cs, half, outer, inner, 0.083)); ctx.setLineDash([]);
    }
    ctx.restore();
  }
  function motif(c, st) {
    var L = game.L, cs = geo.cell, rx = bx() + L.x(c) * cs, ry = by() + L.y(c) * cs;
    var hsh = (L.x(c) * 7 + L.y(c) * 13) % 4;
    var px = rx + cs * (0.3 + 0.13 * (hsh % 2) + 0.1 * Math.floor(hsh / 2)), py = ry + cs * (0.28 + 0.2 * (hsh % 3) / 2);
    var m = cs * 0.06;
    ctx.fillStyle = rgba(st.stitch, 0.4);
    if (st.pattern === 'dots') { ctx.beginPath(); ctx.arc(px, py, m * 0.8, 0, 7); ctx.fill(); }
    else if (st.pattern === 'clouds') {
      ctx.beginPath(); ctx.arc(px - m * 0.7, py, m * 0.6, 0, 7); ctx.arc(px, py - m * 0.3, m * 0.8, 0, 7); ctx.arc(px + m * 0.8, py, m * 0.55, 0, 7); ctx.fill();
    } else if (st.pattern === 'leaves') {
      ctx.save(); ctx.translate(px, py); ctx.rotate(0.6); ctx.beginPath(); ctx.ellipse(0, 0, m * 0.55, m * 1.1, 0, 0, 7); ctx.fill(); ctx.restore();
    }
  }
  function paintStroke(cells, st, finger, blocked) {
    if (!cells.length) return;
    var cs = geo.cell, centers = cells.map(center), o = outlineAt(centers, cs, 0.25, 0.22, 0.05, 0);
    var col = blocked ? '#E5524A' : mix(st.light, st.dark, 0.5);
    ctx.save(); ctx.globalAlpha = 0.8; ctx.fillStyle = col; ctx.fill(o);
    if (finger) {
      var tip = centers[centers.length - 1], vx = finger[0] - tip[0], vy = finger[1] - tip[1], lx = 0, ly = 0;
      if (Math.abs(vx) >= Math.abs(vy)) lx = Math.max(-cs * 0.5, Math.min(cs * 0.5, vx)); else ly = Math.max(-cs * 0.5, Math.min(cs * 0.5, vy));
      if (Math.hypot(lx, ly) > 0.5) {
        ctx.strokeStyle = col; ctx.lineWidth = cs * 0.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(tip[0], tip[1]); ctx.lineTo(tip[0] + lx, tip[1] + ly); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // HeadsLayerPainter.squash and the spring curve (Cubic 0.34, 1.36, 0.64, 1).
  function squash(t) {
    if (t <= 0 || t >= 1) return 1;
    if (t < 0.3) return 1 - 0.1 * (1 - Math.pow(1 - t / 0.3, 2));
    var u = (t - 0.3) / 0.7;
    return 0.9 + 0.16 * Math.sin(u * Math.PI * 1.5) * (1 - u) + 0.1 * u;
  }
  function cubic(x1, y1, x2, y2) {
    return function (t) {
      var lo = 0, hi = 1, m, x;
      for (var i = 0; i < 20; i++) { m = (lo + hi) / 2; x = 3 * (1 - m) * (1 - m) * m * x1 + 3 * (1 - m) * m * m * x2 + m * m * m; if (x < t) lo = m; else hi = m; }
      return 3 * (1 - m) * (1 - m) * m * y1 + 3 * (1 - m) * m * m * y2 + m * m * m;
    };
  }
  var spring = cubic(0.34, 1.36, 0.64, 1);
  var easeOut = cubic(0.2, 0.8, 0.3, 1);

  function paintHeads(now) {
    var L = game.L, cs = geo.cell, n = L.clues.length;
    var introMs = now - introAt, stagger = Math.min(60, 240 / Math.max(1, n));
    var winMs = winAt ? now - winAt : -1;
    for (var a = 0; a < n; a++) {
      var cl = L.clues[a], st = STYLE[cl.species];
      var popT = reduce ? 1 : clamp((introMs - 100 - a * stagger) / 240);
      var labelT = reduce ? 1 : clamp((introMs - 100 - a * stagger - 240) / 120);
      if (popT <= 0) continue;
      var pop = spring(popT), c = center(cl.root);
      var local = winMs < 0 ? 0 : clamp((winMs - a * 70) / 1100);
      var hop = (local > 0 && local < 0.5) ? -cs * 0.08 * Math.sin(local * 2 * Math.PI) : 0;
      var e = eyes[a], closed = e.v, sq = squash(e.change >= 0 ? clamp((now - e.change) / 520) : 1);
      var breath = closed >= 1 && !reduce ? 1 + 0.015 * Math.max(0, Math.sin(((now % 4500) / 2600) * Math.PI)) * ((now % 4500) < 2600 ? 1 : 0) : 1;
      ctx.save();
      ctx.translate(c[0], c[1] + hop + cs * 0.5);
      ctx.scale((1 + (1 - sq) * 0.6) * pop * breath, sq * pop * breath);
      ctx.translate(0, -cs * 0.5);
      var size = cs * 1.25, by0 = -cs * 0.18 - size / 2;
      var aw = images['head-' + cl.species + '-awake'], as = images['head-' + cl.species + '-asleep'];
      if (ready(aw)) ctx.drawImage(aw, -size / 2, by0, size, size);
      if (closed > 0 && ready(as)) { ctx.globalAlpha = closed; ctx.drawImage(as, -size / 2, by0, size, size); ctx.globalAlpha = 1; }
      ctx.restore();
      if (labelT > 0) { ctx.save(); ctx.globalAlpha = labelT; label([c[0], c[1] + hop], cl.length, st); ctx.restore(); }
      if (local > 0 && local < 1) zz(c, local);
    }
  }
  function label(c, num, st) {
    var cs = geo.cell, fs = Math.max(13, cs * 0.2);
    ctx.font = '800 ' + fs + 'px Nunito, system-ui, sans-serif';
    var tw = ctx.measureText(String(num)).width;
    var w = Math.max(cs * 0.56, tw + cs * 0.2), h = Math.max(cs * 0.29, fs + cs * 0.04);
    var x = c[0] - w / 2, y = c[1] - cs * 0.5 + cs * 0.77, r = h * 0.48;
    ctx.save(); ctx.filter = 'blur(' + cs * 0.02 + 'px)'; ctx.fillStyle = 'rgba(53,86,65,0.15)'; rr(x, y + cs * 0.03, w, h, r); ctx.fill(); ctx.restore();
    var g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#FFF2CB'); g.addColorStop(1, '#DBC99A');
    rr(x, y, w, h, r); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = st.border; ctx.lineWidth = Math.max(1, cs * 0.01); rr(x + cs * 0.005, y + cs * 0.005, w - cs * 0.01, h - cs * 0.01, r); ctx.stroke();
    ctx.fillStyle = st.label; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(num), c[0], y + h / 2 + fs * 0.04);
  }
  function zz(c, t) {
    var cs = geo.cell;
    for (var k = 0; k < 2; k++) {
      var l = clamp(t * 1.3 - k * 0.3); if (l <= 0) continue;
      var a = Math.sin(l * Math.PI);
      ctx.font = '800 ' + cs * (0.2 + 0.07 * k) + 'px Nunito, system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,248,236,' + a + ')'; ctx.shadowColor = 'rgba(0,0,0,' + a * 0.4 + ')'; ctx.shadowBlur = 3;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('z', c[0] + cs * (0.22 + 0.12 * k + 0.08 * l), c[1] - cs * (0.3 + 0.35 * l + 0.08 * k) - cs * 0.2);
      ctx.shadowBlur = 0;
    }
  }
  function clamp(v) { return Math.max(0, Math.min(1, v)); }

  /* ---------- Frame loop ---------- */
  var dirty = true, introAt = 0, winAt = 0, finger = null, grow = {}, eyes = [];
  function frame(now) {
    requestAnimationFrame(frame);
    if (!game || !root.classList.contains('is-playing')) return;
    var animating = now - introAt < 900 || (winAt && now - winAt < 2400) || Object.keys(grow).length || eyes.some(function (e) { return e.anim; }) || eyes.some(function (e) { return e.v >= 1; });
    if (!dirty && !animating) return;
    dirty = false;
    // Sleep eyes ease toward their target (0.35 s).
    eyes.forEach(function (e) {
      var d = e.target - e.v;
      if (Math.abs(d) > 0.001) { e.v += Math.sign(d) * Math.min(Math.abs(d), 1 / 21); e.anim = true; } else { e.v = e.target; e.anim = false; }
    });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var introBed = reduce ? 1 : easeOut(clamp((now - introAt) / 340));
    ctx.save(); ctx.globalAlpha = introBed; ctx.translate(0, (1 - introBed) * 70 * (geo.cell / 84));
    paintFrame(); paintCells();
    var s = game;
    for (var a = 0; a < s.paths.length; a++) {
      var g = s.gesture;
      if (g && g.animal === a) continue;
      var p = s.paths[a], gr = grow[a], t = 1;
      if (gr) { t = clamp((now - gr) / 180); if (t >= 1) delete grow[a]; }
      var e = easeOut(t);
      paintBlanket(p, STYLE[s.L.clues[a].species], 0.25 + (0.40 - 0.25) * e, 0.22 + (0.42 - 0.22) * e, 0.05 + (0.08 - 0.05) * e, s.selected === a, 1);
    }
    if (s.gesture) paintStroke(s.gesture.path.concat(s.gesture.blocked ? [s.gesture.blocked.cell] : []), STYLE[s.L.clues[s.gesture.animal].species], finger, !!s.gesture.blocked);
    paintHeads(now);
    ctx.restore();
  }
  requestAnimationFrame(frame);

  /* ---------- UI ---------- */
  var chipsEl = root.querySelector('.g-chips'), heartsEl = root.querySelector('.g-hearts');
  var hintCount = 3;
  function ui() {
    var s = game;
    chipsEl.innerHTML = s.L.clues.map(function (c, a) {
      return '<span class="g-chip' + (finished(s, a) ? ' is-done' : '') + '"><span class="g-chip-head"><img src="' + IMG + 'head-' + c.species + '-awake.webp" alt=""></span><b>' + covered(s, a) + '/' + c.length + '</b></span>';
    }).join('');
    heartsEl.innerHTML = [0, 1, 2].map(function (i) { return '<img class="' + (i < s.lives ? '' : 'is-lost') + '" src="' + IMG + 'icon-heart.webp" alt="">'; }).join('');
    heartsEl.setAttribute('aria-label', s.lives + ' / 3');
    root.querySelector('[data-act="undo"]').disabled = !s.history.length;
    root.querySelector('[data-act="remove"]').disabled = s.selected === null || !s.paths[s.selected] || !s.paths[s.selected].length;
    root.querySelector('[data-act="clear"]').disabled = s.paths.every(function (p) { return !p.length; });
    root.querySelector('.g-hint-badge').textContent = hintCount;
    root.querySelector('[data-act="hint"]').disabled = hintCount <= 0;
  }

  var levelIndex = 0;
  function newGame() {
    game = start(new Level(LEVELS[levelIndex % LEVELS.length]));
    eyes = game.L.clues.map(function () { return { v: 0, target: 0, change: -1, anim: false }; });
    grow = {}; winAt = 0; hintCount = 3;
    root.classList.remove('is-won', 'is-lost-all');
    layout(); ui();
    introAt = performance.now(); dirty = true;
  }

  // _react in game_cubit.dart: one moment makes one main sound.
  var lastStep = 0;
  function react(before, oldFinished, oldLives, wasWon) {
    var s = game, g = s.gesture, completed = [];
    for (var a = 0; a < s.L.clues.length; a++) if (!oldFinished[a] && finished(s, a)) completed.push(a);
    if (before && g) {
      if (g.path.length > before.len && !completed.length) {
        var now = performance.now();
        if (now - lastStep > 70) { lastStep = now; A.play('blanket_step', 1 + 0.12 * clamp(g.path.length / s.L.clues[g.animal].length)); vibrate(8); }
      }
      if (g.path.length < before.len) A.play('blanket_shrink');
      if (g.blocked && !before.blocked) { A.play('blanket_blocked'); vibrate(20); }
    }
    if (completed.length) A.play('animal_done');
    if (s.lives < oldLives) { A.play(s.lives === 0 ? 'out_of_lives' : 'life_lost'); vibrate([30, 40, 30]); }
    for (var b = 0; b < s.L.clues.length; b++) {
      var f = finished(s, b);
      if (f && eyes[b].target === 0) { eyes[b].target = 1; eyes[b].change = performance.now(); }
      if (!f && eyes[b].target === 1) { eyes[b].target = 0; eyes[b].change = -1; }
    }
    if (!wasWon && won(s)) win();
    if (s.lives <= 0 && oldLives > 0) setTimeout(function () { root.classList.add('is-lost-all'); A.play('popup_open'); }, 500);
    ui(); dirty = true;
  }
  function snapshot() {
    var s = game;
    return { before: s.gesture ? { len: s.gesture.path.length, blocked: !!s.gesture.blocked } : null,
      fin: s.L.clues.map(function (c, a) { return finished(s, a); }), lives: s.lives, won: won(s) };
  }
  function vibrate(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* no haptics */ } }
  function win() {
    winAt = performance.now() + 120;
    setTimeout(function () { A.play('win_goodnight'); }, 150);
    var last = levelIndex >= LEVELS.length - 1;
    root.querySelector('[data-act="again"]').hidden = last;
    root.querySelector('.g-done').hidden = !last;
    var left = root.querySelector('[data-left]'); if (left) left.textContent = '(' + (levelIndex + 2) + '/' + LEVELS.length + ')';
    setTimeout(function () { root.classList.add('is-won'); A.play('popup_open'); }, reduce ? 300 : 1900);
  }

  function point(e) { var r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  var downCell = -1, moved = false;
  canvas.addEventListener('pointerdown', function (e) {
    if (!game || locked(game)) return;
    var p = point(e), c = cellAt(p[0], p[1], 0);
    if (c < 0) return;
    canvas.setPointerCapture(e.pointerId);
    downCell = c; moved = false; finger = p;
    var snap = snapshot();
    pointerDown(game, c);
    react(snap.before, snap.fin, snap.lives, snap.won);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!game || !game.gesture) return;
    var p = point(e); finger = p;
    var c = cellAt(p[0], p[1], 0.5);
    if (c < 0) { dirty = true; return; }
    if (c !== downCell) moved = true;
    var snap = snapshot();
    dragTo(game, c);
    react(snap.before, snap.fin, snap.lives, snap.won);
  });
  function up(e, cancelled) {
    if (!game) return;
    var snap = snapshot(), animal = game.gesture ? game.gesture.animal : -1;
    if (!game.gesture) { if (downCell >= 0 && !moved) tap(game, downCell); ui(); dirty = true; downCell = -1; return; }
    if (cancelled) { game.gesture = null; }
    else {
      var r = pointerUp(game);
      if (r === 'changed' && animal >= 0 && game.paths[animal].length) grow[animal] = performance.now();
      if (r === 'tap' && !moved) A.play('ui_tap');
    }
    finger = null; downCell = -1;
    react(snap.before, snap.fin, snap.lives, snap.won);
  }
  canvas.addEventListener('pointerup', function (e) { up(e, false); });
  canvas.addEventListener('pointercancel', function (e) { up(e, true); });

  root.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b || b.disabled) return;
    var act = b.getAttribute('data-act'), s = game, snap = snapshot();
    if (act === 'play') { A.startMusic(); A.play('ui_tap'); levelIndex = 0; root.classList.add('is-playing'); newGame(); return; }
    if (act === 'again') { if (levelIndex >= LEVELS.length - 1) return; A.play('ui_tap'); levelIndex++; newGame(); return; }
    if (act === 'retry') { A.play('ui_tap'); newGame(); return; }
    if (!s || locked(s) || s.gesture) return;
    if (act === 'undo' && s.history.length) { s.paths = s.history.pop(); s.selected = null; A.play('ui_tap'); }
    if (act === 'remove' && s.selected !== null && s.paths[s.selected].length) {
      s.history.push(s.paths.map(function (p) { return p.slice(); })); s.paths[s.selected] = []; s.selected = null; A.play('ui_tap');
    }
    if (act === 'clear' && s.paths.some(function (p) { return p.length; })) {
      s.history.push(s.paths.map(function (p) { return p.slice(); })); s.paths = s.paths.map(function () { return []; }); s.selected = null; A.play('ui_tap');
    }
    if (act === 'hint' && hintCount > 0) {
      // A full blanket: lay the first wrong one from the solution and take away the blankets in its way.
      var sol = s.L.d.sol, k = -1;
      for (var a = 0; a < sol.length; a++) if (!same(s.paths[a], sol[a])) { k = a; break; }
      if (k >= 0) {
        s.history.push(s.paths.map(function (p) { return p.slice(); }));
        for (var o = 0; o < s.paths.length; o++) if (o !== k && s.paths[o].some(function (c) { return sol[k].indexOf(c) >= 0; })) s.paths[o] = [];
        s.paths[k] = sol[k].slice(); s.selected = null; grow[k] = performance.now(); hintCount--;
        A.play('hint');
      }
    }
    react(snap.before, snap.fin, snap.lives, snap.won);
  });

  // For automated checks: the screen point of a cell's centre.
  root.cellPoint = function (c) { var r = canvas.getBoundingClientRect(), p = center(c); return [r.left + p[0], r.top + p[1]]; };
  window.addEventListener('resize', function () { layout(); });
  if ('ResizeObserver' in window) new ResizeObserver(function () { layout(); }).observe(stage);
  // A board behind the start card, so the phone never looks empty.
  game = start(new Level(LEVELS[0]));
  eyes = game.L.clues.map(function () { return { v: 0, target: 0, change: -1, anim: false }; });
  ui();
  function preview() {
    if (!inPreview) { inPreview = true; layout(); inPreview = false; } introAt = -1e6;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    paintFrame(); paintCells(); paintHeads(performance.now());
  }
  var tries = 0;
  (function waitImages() {
    var all = Object.keys(images).every(function (k) { return ready(images[k]); });
    if (all || tries++ > 60) { preview(); return; }
    setTimeout(waitImages, 100);
  })();
  window.addEventListener('resize', function () { if (!root.classList.contains('is-playing')) preview(); });
})();
