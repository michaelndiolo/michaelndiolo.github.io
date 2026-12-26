/* Reactor page: tank viewer and charts. Runs once the locked block has been opened (the data lives inside it). */
/* Slag tank page: tank viewer + charts. Runs once the locked block has been opened (data lives inside it). */
(function () {
  var C = { ink: '#17324f', acc: '#2f5fa3', hi: '#a9cdf2', dim: '#5b6472', faint: '#98a0ac', line: '#e3e7ee', alt: '#9c4a2f', bg: '#f4f6fa' };
  function el(tag, attrs, parent) {
    var e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e); return e;
  }
  function txt(parent, x, y, s, o) {
    o = o || {}; var t = el('text', { x: x, y: y, 'font-size': o.size || 11, fill: o.fill || C.dim, 'text-anchor': o.anchor || 'start', 'font-weight': o.weight || 500, 'font-family': 'Manrope, sans-serif' }, parent);
    t.textContent = s; return t;
  }
  function nice(lo, hi, n) {
    var span = hi - lo, step = Math.pow(10, Math.floor(Math.log10(span / n))), err = n / span * step;
    if (err <= 0.15) step *= 10; else if (err <= 0.35) step *= 5; else if (err <= 0.75) step *= 2;
    var a = []; for (var v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) a.push(+v.toFixed(10)); return a;
  }
  /* line chart: spec {x:{label,min,max}, y:{label,min,max,pct}, series:[{name,pts:[[x,y]],color,dash,dot}], marks:[{x,label}], legend:true} */
  function lineChart(host, s) {
    var sm = window.innerWidth < 700 || !!(host.closest && host.closest('.tx-pane')), W = sm ? 440 : 680, H = sm ? 300 : 340, L = 62, R = 18, T = 22, B = 50, uid = 'cc' + Math.random().toString(36).slice(2, 8);
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'cc-svg', role: 'img', 'aria-label': s.aria || '' }, null);
    var X = function (v) { return L + (v - s.x.min) / (s.x.max - s.x.min) * (W - L - R); };
    var Y = function (v) { return H - B - (v - s.y.min) / (s.y.max - s.y.min) * (H - T - B); };
    nice(s.y.min, s.y.max, 4).forEach(function (v) {
      el('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), stroke: C.line, 'stroke-width': 1 }, svg);
      txt(svg, L - 8, Y(v) + 4, s.y.pct ? Math.round(v * 100) + '%' : String(v), { anchor: 'end', size: 12.5, fill: C.faint });
    });
    (s.x.ticks || nice(s.x.min, s.x.max, 5)).forEach(function (v) {
      txt(svg, X(v), H - B + 19, String(v), { anchor: 'middle', size: 12.5, fill: C.faint });
    });
    el('line', { x1: L, x2: W - R, y1: H - B, y2: H - B, stroke: C.faint, 'stroke-width': 1 }, svg);
    txt(svg, (L + W - R) / 2, H - 8, s.x.label, { anchor: 'middle', size: 13.5, fill: C.dim });
    var yl = txt(svg, 15, (T + H - B) / 2, s.y.label, { anchor: 'middle', size: 13.5, fill: C.dim }); yl.setAttribute('transform', 'rotate(-90 15 ' + (T + H - B) / 2 + ')');
    (s.bands || []).forEach(function (b) {
      el('rect', { x: X(b.x0), y: T, width: X(b.x1) - X(b.x0), height: H - T - B, fill: b.color || C.bg }, svg);
      if (b.label) txt(svg, (X(b.x0) + X(b.x1)) / 2, T + 14, b.label, { anchor: 'middle', size: 12, fill: C.faint });
    });
    (s.marks || []).forEach(function (m) {
      if (!m.noline) el('line', { x1: X(m.x), x2: X(m.x), y1: T, y2: H - B, stroke: m.color || C.ink, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }, svg);
      if (m.label) { var my = m.bottom ? H - B - 10 : T + 14 + (m.dy || 0), mx = m.at != null ? X(m.at) : X(m.x) + (m.left ? -7 : 7); var mt = txt(svg, mx, my, m.label, { size: 12.5, fill: m.color || C.ink, anchor: m.left ? 'end' : 'start', weight: 700 }); mt.setAttribute('paint-order', 'stroke'); mt.setAttribute('stroke', '#fff'); mt.setAttribute('stroke-width', '4'); mt.setAttribute('stroke-linejoin', 'round'); }
    });
    var tip = document.createElement('div'); tip.className = 'cc-tip';
    var cp = el('clipPath', { id: uid }, el('defs', {}, svg)); var cr = el('rect', { x: 0, y: 0, width: W, height: H }, cp); svg._clip = cr; svg._w = W;
    var G = el('g', { 'clip-path': 'url(#' + uid + ')' }, svg);
    s.series.forEach(function (sr) {
      var d = sr.pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' ');
      if (sr.line !== false) el('path', { d: d, fill: 'none', stroke: sr.color, 'stroke-width': (sr.w || 2) * 1.25, 'stroke-dasharray': sr.dash || '', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, G);
      if (sr.dot !== false) sr.pts.forEach(function (p) {
        var c = el('circle', { cx: X(p[0]), cy: Y(p[1]), r: sr.line === false ? 6.5 : 4.2, fill: sr.line === false ? '#fff' : sr.color, stroke: sr.line === false ? sr.color : '#fff', 'stroke-width': sr.line === false ? 2.6 : 1.8 }, G);
        var hit = el('circle', { cx: X(p[0]), cy: Y(p[1]), r: 13, fill: 'transparent' }, svg);
        hit.addEventListener('mouseenter', function () { tip.textContent = sr.name + ': ' + (s.fmtx ? s.fmtx(p[0]) : p[0]) + ' \u2192 ' + (s.y.pct ? Math.round(p[1] * 100) + '%' : (s.fmty ? s.fmty(p[1]) : p[1])); tip.style.opacity = 1; });
        hit.addEventListener('mouseleave', function () { tip.style.opacity = 0; });
      });
      if (sr.label) { var lp = sr.pts[sr.labelAt != null ? sr.labelAt : sr.pts.length - 1]; txt(G, X(lp[0]) + (sr.ldx || 6), Y(lp[1]) + (sr.ldy || 4), sr.label, { size: 12.5, fill: sr.color, weight: 700, anchor: sr.lanchor || 'start' }); }
    });
    host.appendChild(svg);
    if (s.legend !== false && s.series.length > 1) {
      var lg = document.createElement('div'); lg.className = 'cc-leg';
      s.series.forEach(function (sr) { var i = document.createElement('span'); i.innerHTML = (sr.line === false ? '<i style="width:9px;height:9px;border-radius:50%;border:2px solid ' + sr.color + ';background:#fff"></i>' : '<i style="background:' + sr.color + (sr.dash ? ';opacity:.6' : '') + '"></i>') + sr.name; lg.appendChild(i); });
      host.appendChild(lg);
    }
    host.appendChild(tip);
  }
  /* bar chart: spec {rows:[{label, v, color, note}], max, pct, unit} horizontal */
  function barChart(host, s) {
    var sm = window.innerWidth < 700 || !!(host.closest && host.closest('.tx-pane')), W = sm ? 440 : 680, rowH = 42, L = sm ? 184 : Math.round((s.left || 168) * 1.32), R = 56, T = 8, uid = 'cb' + Math.random().toString(36).slice(2, 8);
    var H = T + s.rows.length * rowH + 28;
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'cc-svg', role: 'img', 'aria-label': s.aria || '' }, null);
    var X = function (v) { return L + v / s.max * (W - L - R); };
    nice(0, s.max, 4).forEach(function (v) {
      el('line', { x1: X(v), x2: X(v), y1: T, y2: H - 28, stroke: C.line }, svg);
      txt(svg, X(v), H - 8, s.pct ? Math.round(v * 100) + '%' : String(v), { anchor: 'middle', size: 12.5, fill: C.faint });
    });
    var cp = el('clipPath', { id: uid }, el('defs', {}, svg)); var cr = el('rect', { x: 0, y: 0, width: W, height: H }, cp); svg._clip = cr; svg._w = W; svg._x0 = L;
    var G = el('g', { 'clip-path': 'url(#' + uid + ')' }, svg);
    s.rows.forEach(function (r, i) {
      var y = T + i * rowH;
      txt(svg, L - 10, y + rowH / 2 + 5, r.label, { anchor: 'end', size: 13.5, fill: r.bold ? C.ink : C.dim, weight: r.bold ? 700 : 500 });
      var w = Math.max(X(r.v) - L, r.v > 0 ? 2 : 0);
      el('rect', { x: L, y: y + 8, width: w, height: rowH - 16, rx: 4, fill: r.color || C.acc }, G);
      txt(G, L + w + 8, y + rowH / 2 + 5, s.pct ? Math.round(r.v * 100) + '%' : (r.vt || String(r.v)), { size: 13.5, fill: C.ink, weight: 700 });
    });
    host.appendChild(svg);
    if (s.caption) { var c = document.createElement('div'); c.className = 'cc-cap'; c.textContent = s.caption; host.appendChild(c); }
  }

  /* -------- tank viewer -------- */
  function decode(b64, n, signed) {
    var bin = atob(b64), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    if (signed) { var a = new Int16Array(u.buffer); var f = new Float32Array(a.length); for (var j = 0; j < a.length; j++) f[j] = a[j] / 1e4; return f; }
    var bits = new Uint8Array(n); for (var k = 0; k < n; k++) bits[k] = (u[k >> 3] >> (7 - (k & 7))) & 1; return bits;
  }
  function ramp(t) {   // white -> hi -> acc -> ink
    var st = [[255, 255, 255], [214, 230, 248], [169, 205, 242], [47, 95, 163], [23, 50, 79]], p = [0, .22, .45, .75, 1];
    t = Math.max(0, Math.min(1, t));
    for (var i = 1; i < p.length; i++) if (t <= p[i]) { var f = (t - p[i - 1]) / (p[i] - p[i - 1]), a = st[i - 1], b = st[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
    return st[4];
  }
  function tank(D) {
    var host = document.getElementById('cfd-tank'); if (!host) return;
    var cv = host.querySelector('canvas'), ctx = cv.getContext('2d');
    var G = D.geom, Vs = {};
    Object.keys(D.grids).forEach(function (k) {
      var g = D.grids[k], n = g.nr * g.nz;
      Vs[k] = { g: g, ur: decode(g.ur, n, true), uz: decode(g.uz, n, true), solid: decode(g.solid, n, false) };
    });
    var cur = D.viewer.start, dpr = Math.min(window.devicePixelRatio || 1, 2), gutter = 0;
    var zmin = G.z_pipe, zmax = G.z_ct, rmax = 2.75;
    var Wc, Hc, sc, ox, oy, bg = document.createElement('canvas'), trail = document.createElement('canvas');
    function size() {
      var stg = host.querySelector('.tv-stage'), tk = host.querySelector('.tv-tank'), asp = (zmax - zmin) / (2 * rmax);
      var w = stg.clientWidth - 36, nar = window.innerWidth <= 600, stk = window.innerWidth <= 1100;
      Wc = Math.round(Math.min(w - (nar ? 56 : 120), 400, (stk ? window.innerHeight * 0.5 : window.innerHeight - 190) / asp)); Wc = Math.max(Wc, 180); Hc = Math.round(Wc * asp);
      tk.style.width = Wc + 'px'; tk.style.height = Hc + 'px'; tk.style.marginBottom = Math.round(Wc * 0.12) + 'px';
      cv.width = Wc * dpr; cv.height = Hc * dpr; cv.style.width = Wc + 'px'; cv.style.height = Hc + 'px';
      bg.width = trail.width = cv.width; bg.height = trail.height = cv.height;
      sc = cv.width / (2 * rmax); ox = cv.width / 2; oy = cv.height;
      paintBg();
      if (host._onSize) host._onSize();
    }
    host._tank = {
      pt: function (r, z) { return [(ox + r * sc) / dpr, (oy - (z - zmin) * sc) / dpr]; },
      rz: function (x, y) { return [(x * dpr - ox) / sc, zmin + (oy - y * dpr) / sc]; },
      dims: function () { return { g: gutter, w: Wc, h: Hc, s: sc / dpr }; },
      vel: function (r, z) { return sample(Vs[cur], r, z); }, inside: inside, variant: function () { return cur; }, running: function () { return running; }
    };
    function px(r, z) { return [ox + r * sc, oy - (z - zmin) * sc]; }
    function sample(V, r, z) {
      var g = V.g, fr = Math.abs(r) / g.dr, fz = (z - g.z0) / g.dz;
      var i = Math.floor(fr), j = Math.floor(fz);
      if (i < 0 || j < 0 || i >= g.nr - 1 || j >= g.nz - 1) return null;
      var a = fr - i, b = fz - j, k = j * g.nr + i;
      if (V.solid[k] && V.solid[k + 1] && V.solid[k + g.nr] && V.solid[k + g.nr + 1]) return null;
      function L(A) { return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + g.nr] * (1 - a) + A[k + g.nr + 1] * a) * b; }
      var ur = L(V.ur), uz = L(V.uz);
      return [r < 0 ? -ur : ur, uz, V.solid[k]];
    }
    function inside(r, z) {
      var a = Math.abs(r);
      if (z < G.z_pipe) return false; if (z < G.z_d0) return a < G.r_wall;
      if (a < G.r_sp) return z < G.z_sp; if (a < G.r_spo || z > G.z_surf || a > G.r_wall) return false;
      if (a > G.r_lip && z > G.z_tr) return false;
      return true;
    }
    function paintBg() {
      var V = Vs[cur], b = bg.getContext('2d'), img = b.createImageData(bg.width, bg.height), d = img.data;
      var lo = Math.log(0.001), hi = Math.log(0.25);
      for (var y = 0; y < bg.height; y++) for (var x = 0; x < bg.width; x++) {
        var r = (x - ox) / sc, z = zmin + (oy - y) / sc, o = (y * bg.width + x) * 4;
        if (!inside(r, z)) { d[o + 3] = 0; continue; }
        var s = sample(V, r, z); if (!s) { d[o + 3] = 0; continue; }
        var m = Math.hypot(s[0], s[1]), c = ramp((Math.log(Math.max(m, 1e-4)) - lo) / (hi - lo));
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 235;
      }
      b.putImageData(img, 0, 0);
      outline(b);
      trail.getContext('2d').clearRect(0, 0, trail.width, trail.height);
    }
    function outline(b) {
      b.save(); b.strokeStyle = C.ink; b.lineWidth = 1.6 * dpr; b.lineJoin = 'round';
      [1, -1].forEach(function (s) {
        var p; [[[0, G.z_pipe], [G.r_wall, G.z_pipe], [G.r_wall, G.z_surf]], [[G.r_sp, G.z_d0], [G.r_sp, G.z_sp + .65]], [[.225, G.z_out], [.225, G.z_lp]], [[.225, G.z_cf], [G.r_cup, G.z_cf], [G.r_cup, G.z_ct]], [[0, G.z_lp + .14], [.38, G.z_lp + .14], [.38, G.z_stop]]].forEach(function (L2) { b.beginPath(); L2.forEach(function (q, i) { var pp = px(s * q[0], q[1]); b[i ? 'lineTo' : 'moveTo'](pp[0], pp[1]); }); b.stroke(); });
        b.beginPath(); p = px(s * G.r_lip, G.z_lip); b.moveTo(p[0], p[1]); p = px(s * G.r_lip, G.z_tr); b.lineTo(p[0], p[1]); p = px(s * G.r_wall, G.z_tr); b.lineTo(p[0], p[1]); b.stroke();
      });
      b.setLineDash([2 * dpr, 2.5 * dpr]); b.lineWidth = 1.1 * dpr;
      var a = px(-G.r_wall, 0), c = px(G.r_wall, 0); b.beginPath(); b.moveTo(a[0], a[1]); b.lineTo(c[0], c[1]); b.stroke();
      b.setLineDash([]);
      b.restore();
    }
    var N = 1500, P = [], PKT = 1 / Math.tan(Math.PI / 3);   // plate pack: flow along 60-degree channels
    function seed(p) {
      for (var k = 0; k < 40; k++) {
        var r = (Math.random() * 2 - 1) * G.r_wall, z = zmin + Math.random() * (G.z_surf - zmin);
        if (Math.random() < 0.2) { r = (Math.random() * 2 - 1) * G.r_sp; z = Math.random() * G.z_sp; }
        if (inside(r, z) && sample(Vs[cur], r, z)) { p.r = r; p.z = z; p.age = 0; p.life = 80 + Math.random() * 160; return; }
      }
      p.life = 0;
    }
    for (var i = 0; i < N; i++) { var p = {}; seed(p); p.age = Math.random() * p.life; P.push(p); }
    var running = true, last = 0, raf;
    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (!running) return;
      var dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
      var tc = trail.getContext('2d');
      tc.globalCompositeOperation = 'destination-out'; tc.fillStyle = 'rgba(0,0,0,0.08)'; tc.fillRect(0, 0, trail.width, trail.height);
      tc.globalCompositeOperation = 'source-over'; tc.strokeStyle = 'rgba(23,50,79,0.75)'; tc.lineWidth = 1.1 * dpr;
      tc.beginPath();
      var V = Vs[cur];
      for (var i = 0; i < N; i++) {
        var p = P[i];
        if (p.age > p.life) { seed(p); continue; }
        var s = sample(V, p.r, p.z);
        if (!s) { seed(p); continue; }
        var m = Math.hypot(s[0], s[1]);
        if (m < 2e-4) { p.age += 4; }
        var f = 3.6 * Math.sqrt(m) / Math.max(m, 1e-6);          // display speed ~ sqrt(real speed)
        var inPk = D.viewer.variants[cur].plates !== false && p.z > G.z_pk0 && p.z < G.z_pk1;
        var nr = p.r + (inPk ? s[1] * PKT : s[0]) * f * dt, nz = p.z + s[1] * f * dt;
        if (!inside(nr, nz)) { seed(p); continue; }
        var a = px(p.r, p.z), b = px(nr, nz);
        tc.moveTo(a[0], a[1]); tc.lineTo(b[0], b[1]);
        p.r = nr; p.z = nz; p.age += 1;
      }
      tc.stroke();
      ctx.clearRect(0, 0, cv.width, cv.height);
      var ff = fade0 ? Math.min(1, (performance.now() - fade0) / FADE) : 1;
      if (ff < 1) { ctx.drawImage(prev, 0, 0); ctx.globalAlpha = ff * ff * (3 - 2 * ff); ctx.drawImage(bg, 0, 0); ctx.globalAlpha = 1; } else { fade0 = 0; ctx.drawImage(bg, 0, 0); }
      ctx.drawImage(trail, 0, 0);
    }
    var prev = document.createElement('canvas'), fade0 = 0, FADE = 650, firstPaint = true, lastNums = [];
    function countUp(el, txt) {
      var m = /^(-?[\d.,]+)(.*)$/.exec(txt); if (!m) { el.textContent = txt; return; }
      var to = parseFloat(m[1].replace(/,/g, '')), dec = (m[1].split('.')[1] || '').length, suf = m[2], t0 = null;
      function st(t) { if (!t0) t0 = t; var f = Math.min(1, (t - t0) / 600), e = 1 - Math.pow(1 - f, 3); el.textContent = (to * e).toFixed(dec) + suf; if (f < 1) requestAnimationFrame(st); else el.textContent = txt; }
      requestAnimationFrame(st);
    }
    function setVariant(k) {
      if (!firstPaint) { prev.width = bg.width; prev.height = bg.height; prev.getContext('2d').drawImage(bg, 0, 0); fade0 = performance.now(); }
      cur = k;
      Array.prototype.forEach.call(host.querySelectorAll('.tk-v button'), function (b) { b.classList.toggle('on', b.getAttribute('data-k') === k); });
      var v = D.viewer.variants[k];
      host.querySelector('.tk-note').innerHTML = v.note;
      var tb = host.querySelector('.tk-nums'); tb.innerHTML = '';
      v.nums.forEach(function (n) { var d = document.createElement('div'); d.className = 'fact' + (n.bad ? ' bad' : ''); d.innerHTML = '<div class="v"></div><div class="l">' + n.l + '</div>'; tb.appendChild(d); var ve = d.querySelector('.v'); if (firstPaint) ve.textContent = n.v; else countUp(ve, n.v); });
      var nt = host.querySelector('.tk-note');
      [nt, tb].forEach(function (e) { e.classList.remove('tk-in'); void e.offsetWidth; e.classList.add('tk-in'); });
      paintBg(); firstPaint = false;
      if (!running) { ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(bg, 0, 0); }
      P.forEach(function (p) { seed(p); p.age = Math.random() * p.life; });
      if (host._onVariant) host._onVariant();
    }
    Array.prototype.forEach.call(host.querySelectorAll('.tk-v button'), function (b) { b.addEventListener('click', function () { setVariant(b.getAttribute('data-k')); }); });
    var pb = host.querySelector('.tk-pause'); function setPlay() { if (!pb) return; pb.classList.toggle('paused', !running); var sp = pb.querySelector('span'); if (sp) sp.textContent = running ? 'Pause' : 'Play'; pb.setAttribute('aria-label', running ? 'Pause the flow' : 'Play the flow'); } if (pb) pb.addEventListener('click', function () { running = !running; host._paused = !running; setPlay(); });
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { running = false; } setPlay();
    host._setVariant = function (k) { if (k !== cur) setVariant(k); };
    host._onVariant = null;
    size(); setVariant(cur); window.addEventListener('resize', function () { size(); });
    raf = requestAnimationFrame(frame);
  }

  function charts(D) {
    Array.prototype.forEach.call(document.querySelectorAll('#cfd-root [data-chart]'), function (h) {
      if (h.closest && h.closest('.pm-src, .pm')) return;
      var s = D.charts[h.getAttribute('data-chart')]; if (!s) return;
      if (s.type === 'bar') barChart(h, s); else lineChart(h, s);
    });
  }
  function play(panel) {
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    Array.prototype.forEach.call(panel.querySelectorAll('.cc-svg'), function (svg) {
      var r = svg._clip; if (!r) return; var x0 = svg._x0 || 0, W = svg._w;
      if (reduce) { r.setAttribute('width', W); return; }
      var t0 = null; r.setAttribute('width', x0);
      function step(t) { if (!t0) t0 = t; var f = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - f, 3); r.setAttribute('width', x0 + (W - x0) * e); if (f < 1) requestAnimationFrame(step); }
      requestAnimationFrame(step);
    });
  }
  function tv(D) {
    var host = document.getElementById('cfd-tank'); if (!host || !host._tank) return;
    var T = host._tank, G = D.geom, NS = 'http://www.w3.org/2000/svg';
    var tk = host.querySelector('.tv-tank'), cv = tk.querySelector('canvas'), fill = tk.querySelector('.tv-fill'), lines = tk.querySelector('.tv-lines'), tag = tk.querySelector('.tv-tag');
    var panes = {}; Array.prototype.forEach.call(host.querySelectorAll('.tx-pane'), function (p) { panes[p.getAttribute('data-pane')] = p; });
    var lis = Array.prototype.slice.call(host.querySelectorAll('.tv-li'));
    var NAME = {}; lis.forEach(function (b) { NAME[b.getAttribute('data-p')] = b.textContent.replace('\u2192', '').trim(); });
    var mode = 'flow', sel = null, V3 = host._v3 || null;
    // spotlights: [r, z, rx, ry] in metres, two per state (mirror pairs)
    var SP = {
      flow: [[0, 2.4, 7, 9], [0, 2.4, 7, 9]], none: [[0, 2.4, 0, 0], [0, 2.4, 0, 0]],
      'c-pulse': [[0, -1.55, .75, .55], [0, -1.55, .75, .55]], 'c-inlet': [[0, -0.1, 2.3, .75], [0, -0.1, 2.3, .75]],
      'c-bed': [[0, 1.25, 2.4, 1.45], [0, 1.25, 2.4, 1.45]],
      'c-cup': [[0, 5.5, 2.7, .7], [0, 5.5, 2.7, .7]], 'c-siph': [[0, 5.3, .7, .6], [0, 5.3, .7, .6]], 'c-by': [[0, 5.5, 2.7, .7], [0, 5.5, 2.7, .7]], 'c-stand': [[0, 2.2, .9, 2.7], [0, 2.2, .9, 2.7]], 'c-draw': [[1.8, .15, .5, .4], [1.8, .15, .5, .4]], 'c-feed': [[1.8, .45, .5, .4], [1.8, .45, .5, .4]],
      'c-out': [[-2.1, 2.8, .6, .4], [2.1, 2.8, .6, .4]], 'c-outlets': [[-2.1, 2.8, .6, .4], [2.1, 2.8, .6, .4]]
    };
    var TAGAT = { 'c-cup': [1.8, 5.7, 'R'], 'c-siph': [.45, 5.2, 'R'], 'c-stand': [.6, 3.9, 'R'], 'c-inlet': [1.5, .02, 'R'], 'c-draw': [2, .15, 'L'], 'c-feed': [2, .45, 'L'], 'c-bed': [1.5, .8, 'R'], 'c-by': [2, .1, 'L'], 'c-out': [2, 2.8, 'L'], 'c-outlets': [2, 2.8, 'L'] };
    var spot = SP.flow.map(function (a) { return a.slice(); }), anim = null;
    function applyMask() {
      if (V3) return;
      var d = T.dims(), m = spot.map(function (q) {
        var c = T.pt(q[0], q[1]), rx = Math.max(.1, q[2] * d.s), ry = Math.max(.1, q[3] * d.s);
        return 'radial-gradient(ellipse ' + rx.toFixed(1) + 'px ' + ry.toFixed(1) + 'px at ' + c[0].toFixed(1) + 'px ' + c[1].toFixed(1) + 'px, #000 62%, rgba(0,0,0,0) 100%)';
      }).join(',');
      cv.style.webkitMaskImage = m; cv.style.maskImage = m;
    }
    function spotTo(key, ms) {
      var from = spot.map(function (a) { return a.slice(); }), to = SP[key], t0 = performance.now();
      if (anim) cancelAnimationFrame(anim);
      if (!ms) { spot = to.map(function (a) { return a.slice(); }); applyMask(); return; }
      (function st(t) {
        var f = Math.min(1, (t - t0) / ms), e = f < .5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;
        spot = from.map(function (a, i) { return a.map(function (v, k) { return v + (to[i][k] - v) * e; }); });
        applyMask(); if (f < 1) anim = requestAnimationFrame(st);
      })(t0);
    }
    function el(tag, at, cls) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (cls) e.setAttribute('class', cls); return e; }
    function P(r, z) { var p = T.pt(r, z); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }
    function zf(r) { return G.zf0 + (G.r_face - r) * G.slope; }
    function rnd(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
    function draw() {
      if (V3) return;
      while (fill.firstChild) fill.removeChild(fill.firstChild); while (lines.firstChild) lines.removeChild(lines.firstChild);
      var d = T.dims(); fill.setAttribute('width', d.w); fill.setAttribute('height', d.h); lines.setAttribute('width', d.w); lines.setAttribute('height', d.h);
      var body = [[-G.r_wall, G.z_pipe], [-G.r_wall, G.z_surf], [G.r_wall, G.z_surf], [G.r_wall, G.z_pipe]];
      fill.appendChild(el('polygon', { points: body.map(function (q) { return P(q[0], q[1]); }).join(' '), fill: '#fbfcfe', stroke: 'none' }));
      var grd = el('linearGradient', { id: 'tvw', x1: 0, y1: 0, x2: 0, y2: 1 }); grd.appendChild(el('stop', { offset: 0, 'stop-color': '#e9f1fa' })); grd.appendChild(el('stop', { offset: 1, 'stop-color': '#f7f9fc' }));
      var defs = el('defs', {}); defs.appendChild(grd); fill.appendChild(defs);
      fill.appendChild(el('rect', { x: T.pt(-G.r_wall, 0)[0], y: T.pt(0, G.z_surf)[1], width: T.pt(G.r_wall, 0)[0] - T.pt(-G.r_wall, 0)[0], height: T.pt(0, 1.6)[1] - T.pt(0, G.z_surf)[1], fill: 'url(#tvw)' }));
      var hit = el('g', {}, 'tv-hit'), seq = 0;
      function part(id) { var g = el('g', { 'data-p': id }, 'pt'); lines.appendChild(g); return g; }
      function ln(g, pts, cls, delay) { var e = el('polyline', { points: pts.map(function (q) { return P(q[0], q[1]); }).join(' '), pathLength: 1 }, 'ln' + (cls ? ' ' + cls : '')); e.style.setProperty('--d', (delay != null ? delay : seq++ * .06) + 's'); g.appendChild(e); return e; }
      function shape(g, pts) { g.appendChild(el('polygon', { points: pts.map(function (q) { return P(q[0], q[1]); }).join(' ') }, 'sh')); }
      function fx(g, e, delay) { e.setAttribute('class', (e.getAttribute('class') || '') + ' fx'); e.style.setProperty('--d', delay + 's'); g.appendChild(e); return e; }
      function hitbox(id, pts) { var e = el('polygon', { points: pts.map(function (q) { return P(q[0], q[1]); }).join(' '), 'data-p': id }); hit.appendChild(e); }
      var s = d.s;
      // body outline
      var gb = el('g', {}, 'body'); lines.appendChild(gb);
      [1, -1].forEach(function (k) { ln(gb, [[0, G.z_pipe], [k * G.r_wall, G.z_pipe], [k * G.r_wall, G.z_surf + .25]], 'thick', 0); });
      // pulsed inlet
      var g = part('c-cup'); ln(g, [[-G.r_cup, G.z_ct], [-G.r_cup, G.z_cf], [G.r_cup, G.z_cf], [G.r_cup, G.z_ct]], 'thick', .05); hitbox('c-cup', [[-G.r_cup, G.z_cf - .1], [-G.r_cup, G.z_ct], [G.r_cup, G.z_ct], [G.r_cup, G.z_cf - .1]]);
      g = part('c-stand'); [1, -1].forEach(function (k) { ln(g, [[k * G.r_sp, G.z_d0], [k * G.r_sp, G.z_sp + .65]], 'thick', .1); }); hitbox('c-stand', [[-.6, 0], [-.6, 4.9], [.6, 4.9], [.6, 0]]);
      g = part('c-siph'); [1, -1].forEach(function (k) { ln(g, [[k * .225, G.z_out], [k * .225, G.z_lp]], 'thick', .2); }); ln(g, [[-.38, G.z_stop], [-.38, G.z_lp + .14], [.38, G.z_lp + .14], [.38, G.z_stop]], 'thick', .25); hitbox('c-siph', [[-.45, 5.1], [-.45, 5.85], [.45, 5.85], [.45, 5.1]]);
      g = part('c-inlet'); var x0 = T.pt(-G.r_wall, 0)[0], x1 = T.pt(G.r_wall, 0)[0], py = T.pt(0, .02)[1], th = Math.max(3, .06 * s);
      fx(g, el('rect', { x: x0, y: py - th / 2, width: x1 - x0, height: th, rx: 1 }, 'slat'), .3);
      for (var hx = -G.r_wall + .14; hx < G.r_wall - .1; hx += .22) fx(g, el('circle', { cx: T.pt(hx, 0)[0], cy: py, r: Math.max(.8, th * .22), fill: '#fff' }), .55 + Math.abs(hx) * .08);
      hitbox('c-inlet', [[-G.r_wall, -.22], [-G.r_wall, .2], [G.r_wall, .2], [G.r_wall, -.22]]);
      // slag bed: graded grains
      g = part('c-bed'); var R = rnd(7), z = .12;
      shape(g, [[-G.r_wall, .05], [-G.r_wall, 1.6], [G.r_wall, 1.6], [G.r_wall, .05]]);
      while (z < 1.55) {
        var f = z / 1.6, gr = .085 - .055 * f, step = gr * 2.15;
        for (var r = -G.r_wall + gr + R() * step * .5; r < G.r_wall - gr; r += step * (1 + R() * .35)) {
          if (R() < f * .55) continue;
          var p = T.pt(r + (R() - .5) * gr, z + (R() - .5) * gr * .8);
          fx(g, el('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: Math.max(.9, gr * s * (.75 + R() * .4)).toFixed(2) }, 'grain'), .2 + f * .7 + R() * .25);
        }
        z += step * .86;
      }
      ln(g, [[-G.r_wall, 1.6], [G.r_wall, 1.6]], 'ghost thin', .9).setAttribute('stroke-dasharray', '0.012 0.012');
      hitbox('c-bed', [[-G.r_wall, .2], [-G.r_wall, 1.6], [G.r_wall, 1.6], [G.r_wall, .2]]);
      // overflow trough
      g = part('c-out');
      [1, -1].forEach(function (k) {
        var tr = [[k * G.r_lip, G.z_lip], [k * G.r_lip, G.z_tr], [k * G.r_wall, G.z_tr], [k * G.r_wall, G.z_surf + .1]];
        shape(g, tr); ln(g, tr, 'thick', 1.4);
        hitbox('c-out', [[k * 1.8, G.z_surf - .3], [k * 1.8, G.z_surf + .25], [k * 2.45, G.z_surf + .25], [k * 2.45, G.z_surf - .3]]);
      });
      ln(gb, [[-G.r_wall + .02, G.z_surf - .03], [G.r_wall - .02, G.z_surf - .03]], 'ghost thin', 1.3).setAttribute('stroke-dasharray', '0.01 0.012');
      lines.appendChild(hit);
      Array.prototype.forEach.call(hit.childNodes, function (h) {
        var id = h.getAttribute('data-p');
        h.addEventListener('mouseenter', function () { hover(id); }); h.addEventListener('mouseleave', function () { hover(null); });
        h.addEventListener('click', function () { select(id); });
      });
      mark();
    }
    function mark() {
      var on = sel || host.getAttribute('data-hov');
      Array.prototype.forEach.call(lines.querySelectorAll('.pt'), function (g) { g.classList.toggle('hi', g.getAttribute('data-p') === on); });
      lis.forEach(function (b) { b.classList.toggle('hi', b.getAttribute('data-p') === host.getAttribute('data-hov')); });
    }
    function hover(id) { if (mode !== 'parts' || sel) { host.removeAttribute('data-hov'); mark(); if (V3) V3.hover(null); return; } if (id) host.setAttribute('data-hov', id); else host.removeAttribute('data-hov'); mark(); if (V3) V3.hover(id); }
    function placeTag() {
      if (V3) return;
      if (!sel) { tag.classList.remove('on'); return; }
      var a = TAGAT[sel], p = T.pt(a[0], a[1]); tag.textContent = NAME[sel];
      tag.style.top = (p[1] - 15) + 'px';
      if (a[2] === 'R') { tag.style.right = ''; tag.style.left = (p[0] + 10) + 'px'; } else { tag.style.left = ''; tag.style.right = (T.dims().w - p[0] + 10) + 'px'; }
      tag.classList.remove('on'); void tag.offsetWidth; tag.classList.add('on');
    }
    function show(key) {
      Object.keys(panes).forEach(function (k) { panes[k].classList.toggle('on', k === key); });
      var p = panes[key]; if (p) { play(p); Array.prototype.forEach.call(p.querySelectorAll('.tv-list li'), function (li, i) { li.style.animationDelay = (i * .04) + 's'; }); }
    }
    var mb = Array.prototype.slice.call(host.querySelectorAll('.tv-modes button')), bar = host.querySelector('.tv-bar');
    function moveBar() { var b = mb.filter(function (x) { return x.getAttribute('data-mode') === mode; })[0]; if (!b) return; bar.style.width = b.offsetWidth + 'px'; bar.style.transform = 'translateX(' + b.offsetLeft + 'px)'; }
    function setMode(m) {
      if (m === mode && !sel) return;
      mode = m; sel = null; host.removeAttribute('data-sel'); host.removeAttribute('data-hov'); host.setAttribute('data-mode', m);
      mb.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-mode') === m); }); moveBar();
      if (V3) V3.mode(m); else spotTo(m === 'flow' ? 'flow' : 'none', m === 'flow' ? 1100 : 700); placeTag(); mark();
      show(m === 'parts' ? 'parts' : m);
    }
    function select(id) {
      if (!panes[id]) return;
      if (mode !== 'parts') { mode = 'parts'; host.setAttribute('data-mode', 'parts'); mb.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-mode') === 'parts'); }); moveBar(); }
      if (host._setVariant) host._setVariant('d01');
      sel = id; host.setAttribute('data-sel', id); host.removeAttribute('data-hov');
      if (V3) V3.select(id); else spotTo(id, 900); mark(); placeTag(); show(id);
      if (window.innerWidth <= 1100) { var r = host.getBoundingClientRect(); if (r.top < -40 || r.top > 120) window.scrollTo({ top: window.scrollY + r.top - 12, behavior: 'smooth' }); }
    }
    window.cfdSelect = select;
    mb.forEach(function (b) { b.addEventListener('click', function () { setMode(b.getAttribute('data-mode')); }); });
    host.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.tv-seg button'); if (b && mode === 'parts') setTimeout(function () { setMode('flow'); if (b.getAttribute('data-s') !== 'water') setTimeout(function () { b.click(); }, 60); }, 0); }, true);
    Array.prototype.forEach.call(host.querySelectorAll('.tv-cta'), function (b) { b.addEventListener('click', function () { setMode(b.getAttribute('data-mode') || 'parts'); if (b.getAttribute('data-slag') && V3 && V3.slag) setTimeout(function () { V3.slag(true); }, 60); }); });
    lis.forEach(function (b) {
      var id = b.getAttribute('data-p');
      b.addEventListener('mouseenter', function () { hover(id); }); b.addEventListener('mouseleave', function () { hover(null); });
      b.addEventListener('focus', function () { hover(id); }); b.addEventListener('blur', function () { hover(null); });
      b.addEventListener('click', function () { select(id); });
    });
    Array.prototype.forEach.call(host.querySelectorAll('.tx-back'), function (b) { b.addEventListener('click', function () { setMode('parts'); }); });
    Array.prototype.forEach.call(host.querySelectorAll('.tx-go'), function (b) { b.addEventListener('click', function () { select(b.getAttribute('data-go')); }); });
    Array.prototype.forEach.call(host.querySelectorAll('.tx-sub'), function (tb) {
      var pane = tb.parentNode;
      Array.prototype.forEach.call(tb.querySelectorAll('button'), function (b) {
        b.addEventListener('click', function () {
          var k = b.getAttribute('data-sub');
          Array.prototype.forEach.call(tb.querySelectorAll('button'), function (x) { x.classList.toggle('on', x === b); });
          Array.prototype.forEach.call(pane.querySelectorAll('.tx-subp'), function (x) { var on = x.getAttribute('data-subp') === k; x.classList.toggle('on', on); if (on) play(x); });
        });
      });
    });
    document.addEventListener('keydown', function (e) {
      if (!sel) return; var t = e.target && e.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA') return;
      if (e.key === 'Escape') setMode('parts');
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { var g = panes[sel].querySelectorAll('.tx-go'); for (var i = 0; i < g.length; i++) { var dir = g[i].textContent.indexOf('\u2192') >= 0 ? 'ArrowRight' : 'ArrowLeft'; if (dir === e.key) { select(g[i].getAttribute('data-go')); break; } } }
    });
    host._onSize = function () { draw(); applyMask(); placeTag(); moveBar(); if (V3) V3.resize(); };
    if (V3) { host._pick = select; host._hov = hover; window.addEventListener('resize', function () { V3.resize(); moveBar(); }); }
    draw(); applyMask(); moveBar();
  }
  function t3(D, done) {
    var host = document.getElementById('cfd-tank'), L = window.T3, gl = document.getElementById('cfd-glb');
    if (!host || !L || !gl || !host._tank) return done(false);
    var view = host.querySelector('.tv-view'), flowCv = host.querySelector('.tv-tank canvas');
    var renderer;
    try { renderer = new L.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return done(false); }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputColorSpace = L.SRGBColorSpace;
    renderer.toneMapping = L.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
    view.appendChild(renderer.domElement);
    var scene = new L.Scene(), cam = new L.PerspectiveCamera(26, 1, 0.1, 200);
    var pm = new L.PMREMGenerator(renderer); scene.environment = pm.fromScene(new L.RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
    scene.add(new L.HemisphereLight(0xffffff, 0xc9d2dc, 0.55));
    var sun = new L.DirectionalLight(0xfff8ef, 2.4); sun.position.set(-7, 15, 11); scene.add(sun);
    var fill = new L.DirectionalLight(0xdfe9f5, 0.6); fill.position.set(8, 4, 6); scene.add(fill);
    var sh = document.createElement('canvas'); sh.width = sh.height = 256; var shx = sh.getContext('2d'), sg = shx.createRadialGradient(128, 128, 10, 128, 128, 128); sg.addColorStop(0, 'rgba(23,50,79,.28)'); sg.addColorStop(1, 'rgba(23,50,79,0)'); shx.fillStyle = sg; shx.fillRect(0, 0, 256, 256);
    var shadow = new L.Mesh(new L.CircleGeometry(4.8, 48), new L.MeshBasicMaterial({ map: new L.CanvasTexture(sh), transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.005; shadow.scale.set(1, 0.6, 1); scene.add(shadow);
    var root = new L.Group(); var outer = new L.Group(); outer.rotation.y = Math.PI; outer.add(root); scene.add(outer);
    var G = D.geom, YD = 0.40;
    var PART = { cup: 'c-cup', cup_beams: 'c-cup', inlet: 'c-cup', bypass: 'c-by', bypass_valve: 'c-by', float_switch: 'c-draw', siphon_pipe: 'c-siph', siphon_bell: 'c-siph', trim_ring: 'c-siph', standpipe: 'c-stand', distributor: 'c-inlet', plate_props: 'c-inlet', floor_drain: 'c-inlet', hatch: 'c-inlet', floor_draw: 'c-draw', floor_draw_2: 'c-draw', floor_draw_3: 'c-draw', feed_port: 'c-feed', launder: 'c-out', outlet_2: 'c-outlets' };
    var COL = { pad: 0xc9ccd0, floor: 0xd8d0c0, shell: 0xd8d0c0, cup: 0xd8d0c0, rim: 0xc4bba9, legs: 0x6c757f, cup_beams: 0x6c757f, plate_props: 0x8a949e, stays: 0x8a949e, inlet: 0x5f7ea3, bypass: 0x5f7ea3, bypass_valve: 0xb4553a, float_switch: 0xb4553a, standpipe: 0x7f9cc0, siphon_pipe: 0xb4553a, siphon_bell: 0xb4553a, trim_ring: 0x46525e, distributor: 0x46525e, floor_draw: 0xb4553a, floor_draw_2: 0xb4553a, floor_draw_3: 0xb4553a, feed_port: 0xb4553a, floor_drain: 0x7d8a97, hatch: 0x7d8a97, launder: 0x7d8a97, outlet_2: 0x5f7ea3 };
    var meshes = [], byPart = {}, ACC = new L.Color(0x2f5fa3), INK = 0x17324f;
    // BAKED: the picture holds colour and light together; the shader only adds shine and the hover tint
    COL.ctrl = 0xffffff; var MAPT = null;
    function baked() { return new L.ShaderMaterial({ side: L.DoubleSide, uniforms: { map: { value: MAPT }, uHi: { value: new L.Color(1, 1, 1) } },
      vertexShader: 'attribute vec4 ax;varying vec3 vW,vN;varying vec2 vUv;varying float vG;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vUv=uv;vG=ax.r;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: 'uniform sampler2D map;uniform vec3 uHi;varying vec3 vW,vN;varying vec2 vUv;varying float vG;const vec3 SUN=vec3(-.352,.755,.553);vec3 sky(vec3 r){vec3 c=mix(vec3(.80,.86,.92),vec3(.36,.52,.74),pow(clamp(r.y,0.,1.),.55));return mix(vec3(.42,.42,.41),c,smoothstep(-.12,.06,r.y));}void main(){vec3 c=texture2D(map,vUv).rgb,N=normalize(vN),V=normalize(cameraPosition-vW);if(!gl_FrontFacing)N=-N;vec3 R=reflect(-V,N);float f=.05+.95*pow(1.-max(dot(V,N),0.),5.),lit=clamp(dot(c,vec3(.5))*1.6,.25,1.);c=mix(c,sky(R)*lit,clamp(vG*(f*.8+.06),0.,.7));c+=vec3(1.,.95,.86)*pow(max(dot(R,SUN),0.),60.)*vG*.45*lit;gl_FragColor=vec4(c*uHi,1.);\n#include <colorspace_fragment>\n}' }); }
    function addMesh(m, name) {
      if (MAPT) { var pd = PART[name] || null, ga = m.geometry.attributes; if (ga.color) { m.geometry.setAttribute('ax', ga.color); m.geometry.deleteAttribute('color'); } m.material = baked(); m.userData = { pid: pd, map: 1 }; meshes.push(m); if (pd) (byPart[pd] = byPart[pd] || []).push(m); return; }
      var pid = PART[name] || null, c = COL[name] != null ? COL[name] : 0xb0b8c0;
      m.material = new L.MeshStandardMaterial({ color: c, roughness: name === 'floor' || name === 'shell' || name === 'cup' || name === 'pad' || name === 'rim' ? 0.75 : 0.45, metalness: name === 'floor' || name === 'shell' || name === 'cup' || name === 'pad' || name === 'rim' ? 0.0 : 0.35, side: L.DoubleSide });
      m.userData = { pid: pid, base: new L.Color(c) };
      var eg = new L.LineSegments(new L.EdgesGeometry(m.geometry, 28), new L.LineBasicMaterial({ color: INK, transparent: true, opacity: name === 'plate_pack' || name === 'louvred_faces' ? 0.16 : 0.3 }));
      m.add(eg); m.userData.edge = eg;
      meshes.push(m); if (pid) (byPart[pid] = byPart[pid] || []).push(m);
    }
    // slag bed: half cylinder with grain texture on the cut face and the top
    function grainTex(w, h, big, small, seed) {
      var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'); x.fillStyle = '#8f8576'; x.fillRect(0, 0, w, h);
      var r = seed; function R() { r = (r * 16807) % 2147483647; return (r - 1) / 2147483646; }
      for (var i = 0; i < w * h / 26; i++) { var yy = R(), rad = small + (big - small) * Math.pow(yy, 1.6) * (0.7 + R() * 0.5), g = 110 + R() * 70 | 0;
        x.fillStyle = 'rgb(' + (g + 14) + ',' + (g + 6) + ',' + (g - 8) + ')'; x.beginPath(); x.arc(R() * w, yy * h, rad, 0, 6.283); x.fill(); }
      var t = new L.CanvasTexture(c); t.colorSpace = L.SRGBColorSpace; t.anisotropy = 4; return t;
    }
    function halfRing(a, b) { var g = new L.BufferGeometry(), p = [], u = [], ix = []; for (var i = 0; i <= 64; i++) { var t = Math.PI * i / 64, c = Math.cos(t), q = Math.sin(t); p.push(a * c, a * q, 0, b * c, b * q, 0); u.push(.5 + .5 * a / b * c, .5 + .5 * a / b * q, .5 + .5 * c, .5 + .5 * q); if (i < 64) ix.push(2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2); } g.setAttribute('position', new L.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new L.BufferAttribute(new Float32Array(u), 2)); g.setIndex(ix); g.computeVertexNormals(); return g; }
    var FK = D.start || 'slag'; D.bed3 = D.feeds[FK].bed3; D.trips = D.feeds[FK].trips; D.glib = D.feeds[FK].glib;
    var BM = D.bed3, bedZ0 = 0.12, bedH = BM ? 1.5 : 2.45, bedTop = BM ? BM.dense.reduce(function (a, b) { return a + b; }, 0) / BM.dense.length : 2.45, bed = new L.Group(), R0 = G.r_wall - 0.01;
    var ftx = grainTex(1024, 660, 7, 1.6, 11);
    if (BM) { var fcv = ftx.image, fcx = fcv.getContext('2d'), gr = fcx.createLinearGradient(0, fcv.height, 0, 0);
      for (var gi = 0; gi <= 24; gi++) { var zq = bedZ0 + bedH * gi / 24, k = zq / BM.mean_dz, k0 = Math.min(BM.mean.length - 2, k | 0), ph = BM.mean[k0] + (BM.mean[k0 + 1] - BM.mean[k0]) * (k - k0); gr.addColorStop(gi / 24, 'rgba(0,0,0,' + Math.max(0, Math.min(1, ph / 0.4)).toFixed(3) + ')'); }
      fcx.globalCompositeOperation = 'destination-in'; fcx.fillStyle = gr; fcx.fillRect(0, 0, fcv.width, fcv.height); fcx.globalCompositeOperation = 'source-over'; ftx.needsUpdate = true; }
    var FW = R0 - G.r_spo, fg = new L.BufferGeometry(), v0 = G.r_spo; fg.setAttribute('position', new L.BufferAttribute(new Float32Array([-R0, -bedH / 2, 0, -v0, -bedH / 2, 0, -v0, bedH / 2, 0, -R0, bedH / 2, 0, v0, -bedH / 2, 0, R0, -bedH / 2, 0, R0, bedH / 2, 0, v0, bedH / 2, 0]), 3)); fg.setAttribute('uv', new L.BufferAttribute(new Float32Array([0, 0, .38, 0, .38, 1, 0, 1, .62, 0, 1, 0, 1, 1, .62, 1]), 2)); fg.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); fg.computeVertexNormals();
    var face = new L.Mesh(fg, new L.MeshStandardMaterial({ map: ftx, roughness: 0.95, transparent: !!BM, depthWrite: !BM }));
    face.position.set(0, YD + bedZ0 + bedH / 2, -0.004); face.rotation.y = 0; bed.add(face);
    var topT = grainTex(1024, 512, 2.2, 1.2, 5); var top = new L.Mesh(halfRing(G.r_spo, R0), new L.MeshStandardMaterial({ map: topT, roughness: 0.95, side: L.DoubleSide }));
    top.rotation.x = -Math.PI / 2; top.position.set(0, YD + (BM ? bedTop : 0.16 + bedH), 0); bed.add(top);
    face.userData = top.userData = { pid: 'c-bed', base: new L.Color(0xffffff), bed: 1 };
    face.material.color = new L.Color(0xffffff); top.material.color = new L.Color(0xffffff);
    meshes.push(face, top); byPart['c-bed'] = [face, top]; scene.add(bed);
    var LV = D.lev, wm = new L.MeshBasicMaterial({ color: 0x6fa8e0, transparent: true, opacity: 0.42, depthWrite: false, side: L.DoubleSide, toneMapped: false }), wt2 = new L.MeshBasicMaterial({ color: 0x3f7fc6, transparent: true, opacity: 0.5, depthWrite: false, side: L.DoubleSide, toneMapped: false });
    function pool(rw, z0) { var f = new L.Mesh(new L.PlaneGeometry(2 * rw, 1), wm), t = new L.Mesh(new L.CircleGeometry(rw, 64, 0, Math.PI), wt2); f.renderOrder = 2; t.renderOrder = 2; t.rotation.x = -Math.PI / 2; f.position.z = -0.006; scene.add(f); scene.add(t); return function (z) { var h = Math.max(0.01, z - z0); f.scale.y = h; f.position.y = YD + z0 + h / 2; t.position.y = YD + z; }; }
    var poolC = pool(G.r_cup - 0.004, G.z_cf), poolS = pool(G.r_sp - 0.004, G.z_d0), LVs = null;
    function levels(ph, k) { var n = LV.h.length, f = (ph / BM.cycle * n) % n, i = Math.floor(f), j = (i + 1) % n, a = f - i, h = LV.h[i] + (LV.h[j] - LV.h[i]) * a, q = LV.s[i] + (LV.s[j] - LV.s[i]) * a; if (!LVs) LVs = [h, q]; LVs[0] += (h - LVs[0]) * k; LVs[1] += (q - LVs[1]) * k; poolC(LVs[0]); poolS(LVs[1]); }
    // flow plane on the cut face, fed by the 2D flow canvas
    var zmin = G.z_pipe, zmax = G.z_ct, rmax = 2.75;
    var fc = document.createElement('canvas'), fx = fc.getContext('2d'), ftex = new L.CanvasTexture(fc); ftex.colorSpace = L.SRGBColorSpace;
    var plane = new L.Mesh(new L.PlaneGeometry(2 * rmax, zmax - zmin), new L.MeshBasicMaterial({ map: ftex, transparent: true, opacity: 1, depthWrite: false, toneMapped: false }));
    plane.material.side = L.DoubleSide; plane.scale.x = -1; plane.visible = false;
    plane.position.set(0, YD + (zmin + zmax) / 2, 0.012); plane.renderOrder = 5; scene.add(plane);
    var water = { a: 0, to: 0, spots: null };
    // 3D streaks: the axisymmetric field swept around the axis through the kept half of the tank
    var PK3 = 1 / Math.tan(Math.PI / 3), T = host._tank, NP = window.innerWidth < 700 ? 1800 : 2800, TL = 12, REC = 2;
    var P3 = { r: new Float32Array(NP), th: new Float32Array(NP), z: new Float32Array(NP), age: new Float32Array(NP), life: new Float32Array(NP), spd: new Float32Array(NP), m: new Uint8Array(NP), tr: new Float32Array(NP), tz: new Float32Array(NP), tw: new Float32Array(NP), h: new Float32Array(NP * TL * 3) };
    var sgeo = new L.BufferGeometry(), spos = new Float32Array(NP * (TL - 1) * 6), scol = new Float32Array(NP * (TL - 1) * 8);
    sgeo.setAttribute('position', new L.BufferAttribute(spos, 3)); sgeo.setAttribute('color', new L.BufferAttribute(scol, 4));
    var smat = new L.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, opacity: 1, toneMapped: false });
    var streaks = new L.LineSegments(sgeo, smat); streaks.frustumCulled = false; streaks.renderOrder = 4; scene.add(streaks);
    var hgeo = new L.BufferGeometry(), hpos = new Float32Array(NP * 3), hcol = new Float32Array(NP * 4);
    hgeo.setAttribute('position', new L.BufferAttribute(hpos, 3)); hgeo.setAttribute('color', new L.BufferAttribute(hcol, 4));
    var hmat = new L.PointsMaterial({ size: 2.6, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false });
    var heads = new L.Points(hgeo, hmat); heads.frustumCulled = false; heads.renderOrder = 4;
    var flow3 = { a: 1, to: 1 }, frameN = 0, bedA = 1;
    // above the restrictor plate the water follows the resolved 3D flow between the real plates (design case); page x = -CAD x, page z = CAD y
    var TGS = D.topg || {}, TVS = {}, TG = null, TV = null, PLT = D.geom.plates || [], ZPA = G.z_pk0, ZPB = G.z_pk1;
    function b64(t) { var b = atob(t), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
    function useTop() { var k = T.variant ? T.variant() : 'd01'; TG = TGS[k] || null; if (TG && !TVS[k]) TVS[k] = new Int8Array(b64(TG.v).buffer); TV = TVS[k]; return !!TG; }
    function topV(X, zz, z, out) {        // page coordinates in, page velocity out (m/s)
      var fx = (-X - TG.x0) / TG.dx, fy = (Math.abs(zz) - TG.y0) / TG.dy, fz = (z - TG.z0) / TG.dz, nx = TG.n[0], ny = TG.n[1], nz = TG.n[2];
      fx = Math.max(0, Math.min(nx - 1.001, fx)); fy = Math.max(0, Math.min(ny - 1.001, fy)); fz = Math.max(0, Math.min(nz - 1.001, fz));
      var i = fx | 0, j = fy | 0, k = fz | 0, a = fx - i, b = fy - j, c = fz - k;
      for (var m = 0; m < 3; m++) { var q = 0; for (var e = 0; e < 8; e++) { var ii = i + (e & 1), jj = j + (e >> 1 & 1), kk = k + (e >> 2 & 1); q += ((e & 1) ? a : 1 - a) * ((e & 2) ? b : 1 - b) * ((e & 4) ? c : 1 - c) * TV[((ii * ny + jj) * nz + kk) * 3 + m]; } out[m] = (q < 0 ? -1 : 1) * q * q / 16129 * TG.vm; }
      var u = out[0], v = out[1], w = out[2]; if (z > ZPA && z < ZPB) { u = w * plSign(X) / 1.7320508; v = 0; }
      out[0] = -u; out[1] = w; out[2] = zz < 0 ? -v : v; return out;
    }
    function plSign(X) { return PLT.length && PLT[PLT.length - 1][1] < 0 ? (-X < 0 ? 1 : -1) : 1; }
    function inPlate(X, z) { if (z < ZPA || z > ZPB) return false; for (var i = 0; i < PLT.length; i++) { var p = PLT[i], h = p[1] * (-X - p[0]) - (z - ZPA) / 1.7320508; if (Math.abs(h) < 0.019) return true; } return false; }
    // where a line crosses the restrictor slats or the roof rings it is drawn through the nearest slot, as the water goes
    var SLT = D.geom.slots || null;
    function squeeze(h) { return h < 0 ? Math.max(0.15, Math.min(1, -h / 0.09)) : Math.max(0.15, Math.min(1, h / 0.09)); }
    function drawX(r, th, z, o) {
      var x = r * Math.cos(th), zz = r * Math.sin(th);
      if (SLT) { var np = T.variant && T.variant() === 'noplate' && r < 1.5; if (np) { o[0] = x; o[1] = zz; return o; } var h = z - SLT.z - 0.02; if (Math.abs(h) < 0.09) { var g = squeeze(h); if (r < 1.5) { var c = SLT.x0 + Math.round((x - SLT.x0) / SLT.p) * SLT.p; x = c + (x - c) * g; } else { var rc = SLT.r[0]; for (var i = 1; i < SLT.r.length; i++) if (Math.abs(r - SLT.r[i]) < Math.abs(r - rc)) rc = SLT.r[i]; var rn = rc + Math.max(-0.05, Math.min(0.05, r - rc)) * g; x *= rn / r; zz *= rn / r; } } }
      o[0] = x; o[1] = zz; return o;
    }
    var TO = [0, 0, 0], DO = [0, 0];
    function inSpots(r, z) { if (!water.spots) return true; for (var i = 0; i < water.spots.length; i++) { var q = water.spots[i], dr = (r - Math.abs(q[0])) / q[2], dz = (z - q[1]) / q[3]; if (dr * dr + dz * dz < 1) return true; } return false; }
    function seed3(i) {
      for (var k = 0; k < 40; k++) {
        var r = G.r_wall * Math.sqrt(Math.random()), z = zmin + Math.random() * (G.z_surf - zmin), pk = Math.random();
        if (pk < 0.13 && (!water.spots || water.top)) { startTop(i); return; }
        if (pk < 0.18) { r = 0.545 * Math.sqrt(Math.random()); z = Math.random() * (G.z_sp - 0.1); } else if (pk < 0.3) { z = G.z_pipe + 0.03 + Math.random() * 0.2; }
        if (!T.inside(r, z) || !T.vel(r, z) || !inSpots(r, z)) continue;
        var th0 = Math.PI + Math.random() * Math.PI; if (inPlate(r * Math.cos(th0), z)) continue;
        P3.m[i] = 0; P3.r[i] = r; P3.z[i] = z; P3.th[i] = th0; P3.age[i] = 0; P3.life[i] = 90 + Math.random() * 200;
        drawX(r, P3.th[i], z, DO); var x = DO[0], y = YD + z, zz = DO[1];
        for (var j = 0; j < TL; j++) { var o = (i * TL + j) * 3; P3.h[o] = x; P3.h[o + 1] = y; P3.h[o + 2] = zz; }
        return;
      }
      P3.life[i] = 0;
    }
    // the siphon itself is drawn from its own hydraulics (flow divided by area along the path), not from the flow model
    var TPM = 26;
    function startTop(i) { var e = Math.random(); P3.m[i] = 10; P3.tr[i] = 0.4 + 2.05 * Math.sqrt(Math.random()); P3.tz[i] = e; P3.tw[i] = 0; P3.r[i] = P3.tr[i]; P3.z[i] = G.z_cf + 0.03 + 0.38 * e; P3.th[i] = Math.PI + 0.02 + Math.random() * (Math.PI - 0.04); P3.age[i] = 0; P3.life[i] = 1200;
      var x = P3.r[i] * Math.cos(P3.th[i]), y = YD + P3.z[i], zz = P3.r[i] * Math.sin(P3.th[i]); for (var j = 0; j < TL; j++) { var o = (i * TL + j) * 3; P3.h[o] = x; P3.h[o + 1] = y; P3.h[o + 2] = zz; } }
    function goTop(i, dt, rec) {
      var e = P3.tz[i], r = P3.r[i], z = P3.z[i], m = P3.m[i], v, st, ra = 0.25 + 0.11 * e, rd = 0.2 * Math.sqrt(1 - e) + 0.01;
      if (m === 10) { v = 0.25 / (6.283 * r * 0.4); st = Math.max(0.3, 5.2 * Math.sqrt(v)) * dt; r -= st; var k = Math.max(0, Math.min(1, (0.9 - r) / 0.5)), zc = G.z_cf + 0.03 + 0.38 * e, zb = G.z_cf + 0.03 + 0.12 * (1 - e); z = zc + (zb - zc) * k * k * (3 - 2 * k); if (r <= ra) { r = ra; P3.m[i] = 11; } }
      else if (m === 11) { v = 1.0; st = 2.6 * dt; z += st; if (z >= G.z_lp + 0.02 + 0.07 * e) P3.m[i] = 12; }
      else if (m === 12) { v = 1.3; st = 2.6 * dt; r -= st; if (r <= rd) { r = rd; P3.m[i] = 13; } }
      else { v = 1.8; st = 5.2 * Math.sqrt(v) * dt; z -= st; if (z < G.z_out) r = rd + (0.545 * Math.sqrt(1 - e) - rd) * Math.min(1, (G.z_out - z) / 0.45); if (z < G.z_sp - 0.12) { P3.m[i] = 0; P3.life[i] = P3.age[i] + 110 + Math.random() * 220; } }
      P3.r[i] = r; P3.z[i] = z; P3.spd[i] = v; P3.age[i] += 1; var b = i * TL * 3; if (rec) for (var j = TL - 1; j > 0; j--) { var o = b + j * 3; P3.h[o] = P3.h[o - 3]; P3.h[o + 1] = P3.h[o - 2]; P3.h[o + 2] = P3.h[o - 1]; }
      P3.h[b] = r * Math.cos(P3.th[i]); P3.h[b + 1] = YD + z; P3.h[b + 2] = r * Math.sin(P3.th[i]);
    }
    for (var ii = 0; ii < NP; ii++) { seed3(ii); P3.age[ii] = Math.random() * P3.life[ii]; }
    var LO = Math.log(0.001), HI = Math.log(0.25), C0 = [0.42, 0.62, 0.88], C1 = [0.16, 0.34, 0.62], C2 = [0.07, 0.17, 0.28];
    // past the lip the water is drawn from the trough calculation (trough.py), not from the flow model: it falls in, runs to the outlet box and leaves
    var KV = 0.0621 / (Math.PI * 2.311 / 2) / (0.29 * 0.27), HALF = Math.PI * 2.311 / 2, OUTA = 1.5 * Math.PI;
    function overLip(i, dt, rec) {
      var r = P3.r[i], z = P3.z[i], th = P3.th[i], m = P3.m[i], v, f; if (th < Math.PI) th += 2 * Math.PI;
      if (m === 1) { v = 0.5; f = 5.2 / Math.sqrt(v); r = Math.min(P3.tr[i], r + 0.36 * f * dt); z = Math.max(P3.tz[i], z - 0.36 * f * dt); if (r >= P3.tr[i] - 1e-6 && z <= P3.tz[i] + 1e-6) P3.m[i] = 2; }
      else if (m === 2) { var left = Math.abs(OUTA - th) * 2.311; v = Math.max(0.12, KV * Math.max(HALF - left, 0.15)); f = 5.2 / Math.sqrt(v); th += (th < OUTA ? 1 : -1) * Math.min(left, v * f * dt) / 2.311; if (Math.abs(OUTA - th) * 2.311 < P3.tw[i]) P3.m[i] = 3; }
      else { v = 0.7; f = 5.2 / Math.sqrt(v); r += v * f * dt; if (r > 2.52) z = Math.max(z - 0.6 * f * dt, 2.2 + (P3.tz[i] - 2.58)); if (r > 3.27) { P3.age[i] = P3.life[i] + 1; return; } }
      P3.r[i] = r; P3.z[i] = z; P3.th[i] = th; P3.spd[i] = v; P3.age[i] += 1;
      var b = i * TL * 3; if (rec) for (var j = TL - 1; j > 0; j--) { var o = b + j * 3; P3.h[o] = P3.h[o - 3]; P3.h[o + 1] = P3.h[o - 2]; P3.h[o + 2] = P3.h[o - 1]; }
      P3.h[b] = r * Math.cos(th); P3.h[b + 1] = YD + z; P3.h[b + 2] = r * Math.sin(th);
    }
    function stepStreaks(dt) {
      var rec = (frameN++ % REC) === 0, ci = 0, pi = 0; useTop();
      for (var i = 0; i < NP; i++) {
        if (P3.life[i] <= 0 || P3.age[i] > P3.life[i]) seed3(i);
        if (P3.m[i] > 9) { goTop(i, dt, rec); continue; }
        if (P3.m[i]) { overLip(i, dt, rec); continue; }
        var r = P3.r[i], z = P3.z[i], v = T.vel(r, z);
        if (!v) { seed3(i); v = T.vel(P3.r[i], P3.z[i]); if (!v) continue; r = P3.r[i]; z = P3.z[i]; }
        var m = Math.hypot(v[0], v[1]); P3.spd[i] = m;
        var f = 5.2 * Math.sqrt(m) / Math.max(m, 1e-6), nr, nz = z + v[1] * f * dt;
        if (TG && z > TG.z0) {
          var X0 = r * Math.cos(P3.th[i]), Y0 = r * Math.sin(P3.th[i]); topV(X0, Y0, z, TO); m = Math.hypot(TO[0], TO[1], TO[2]); P3.spd[i] = m; f = 5.2 * Math.sqrt(m) / Math.max(m, 1e-6);
          var X1 = X0 + TO[0] * f * dt, Y1 = Y0 + TO[2] * f * dt; nz = z + TO[1] * f * dt; if (Y1 > -0.002) Y1 = -0.002; nr = Math.hypot(X1, Y1);
          if (nr > G.r_wall - 0.015) { if (nz > ZPB) { P3.age[i] = P3.life[i] + 1; continue; } X1 *= (G.r_wall - 0.015) / nr; Y1 *= (G.r_wall - 0.015) / nr; nr = G.r_wall - 0.015; }
          if (inPlate(X1, nz) || nz > G.z_surf - 0.02) { P3.age[i] = P3.life[i] + 1; continue; }
          P3.th[i] = Math.atan2(Y1, X1) + 2 * Math.PI;
        } else if (z > G.z_pk0 && z < G.z_pk1) {
          var cx = r * Math.cos(P3.th[i]) - v[1] * PK3 * f * dt, cz = r * Math.sin(P3.th[i]);
          nr = Math.hypot(cx, cz); P3.th[i] = Math.atan2(cz, cx); if (P3.th[i] > 0) P3.th[i] -= 2 * Math.PI; if (P3.th[i] < -Math.PI) P3.th[i] += 2 * Math.PI; P3.th[i] += 2 * Math.PI;
        } else nr = r + v[0] * f * dt;
        if (nr < 0) nr = -nr;
        if (z > -0.03) { if (r > G.r_sp && nr < G.r_spo + 0.01) nr = G.r_spo + 0.01; else if (r <= G.r_sp && nr > G.r_sp - 0.01) nr = G.r_sp - 0.01; }
        if (nr > G.r_lip - 0.012 && nz > G.z_lip - 0.03) { P3.m[i] = 1; P3.tr[i] = 2.21 + 0.2 * Math.random(); P3.tz[i] = 2.58 + 0.23 * Math.random(); P3.tw[i] = 0.03 + 0.24 * Math.random(); P3.r[i] = nr; P3.z[i] = Math.max(nz, G.z_lip + 0.01); P3.life[i] = P3.age[i] + 420; overLip(i, dt, rec); continue; }
        if (r > G.r_sp && z < -0.04 && nz >= -0.04) { P3.age[i] = P3.life[i] + 1; continue; }   // the plate spreads the water: lines below it end there, lines above start evenly
        if (!T.inside(nr, nz) || (water.spots && !inSpots(nr, nz))) { P3.age[i] = P3.life[i] + 1; continue; }
        if (m < 2e-4) P3.age[i] += 3;
        P3.r[i] = nr; P3.z[i] = nz; P3.age[i] += 1;
        drawX(nr, P3.th[i], nz, DO); var b = i * TL * 3, x = DO[0], y = YD + nz, zz = DO[1];
        if (rec) { for (var j = TL - 1; j > 0; j--) { var o = b + j * 3; P3.h[o] = P3.h[o - 3]; P3.h[o + 1] = P3.h[o - 2]; P3.h[o + 2] = P3.h[o - 1]; } }
        P3.h[b] = x; P3.h[b + 1] = y; P3.h[b + 2] = zz;
      }
      for (var i2 = 0; i2 < NP; i2++) {
        var bb = i2 * TL * 3, t = Math.max(0, Math.min(1, (Math.log(Math.max(P3.spd[i2], 1e-4)) - LO) / (HI - LO))), c;
        c = t < .55 ? [C0[0] + (C1[0] - C0[0]) * t / .55, C0[1] + (C1[1] - C0[1]) * t / .55, C0[2] + (C1[2] - C0[2]) * t / .55] : [C1[0] + (C2[0] - C1[0]) * (t - .55) / .45, C1[1] + (C2[1] - C1[1]) * (t - .55) / .45, C1[2] + (C2[2] - C1[2]) * (t - .55) / .45];
        var life = P3.life[i2], ag = P3.age[i2], fa = life > 0 ? Math.min(1, ag / 12, (life - ag) / 20) : 0; if (fa < 0) fa = 0;
        for (var k2 = 0; k2 < TL - 1; k2++) {
          var a0 = fa * (1 - k2 / (TL - 1)), a1 = fa * (1 - (k2 + 1) / (TL - 1)), o0 = bb + k2 * 3, o1 = o0 + 3;
          spos[pi++] = P3.h[o0]; spos[pi++] = P3.h[o0 + 1]; spos[pi++] = P3.h[o0 + 2]; spos[pi++] = P3.h[o1]; spos[pi++] = P3.h[o1 + 1]; spos[pi++] = P3.h[o1 + 2];
          scol[ci++] = c[0]; scol[ci++] = c[1]; scol[ci++] = c[2]; scol[ci++] = a0; scol[ci++] = c[0]; scol[ci++] = c[1]; scol[ci++] = c[2]; scol[ci++] = a1;
        }
        var hp = i2 * 3, hc = i2 * 4; hpos[hp] = P3.h[bb]; hpos[hp + 1] = P3.h[bb + 1]; hpos[hp + 2] = P3.h[bb + 2]; hcol[hc] = c[0]; hcol[hc + 1] = c[1]; hcol[hc + 2] = c[2]; hcol[hc + 3] = fa;
      }
      sgeo.attributes.position.needsUpdate = true; sgeo.attributes.color.needsUpdate = true; hgeo.attributes.position.needsUpdate = true; hgeo.attributes.color.needsUpdate = true;
    }
    function reseedAll() { for (var i = 0; i < NP; i++) { seed3(i); P3.age[i] = Math.random() * P3.life[i] * 0.6; } }
    var SPOT = { 'c-cup': [[0, 5.45, 3, .7]], 'c-siph': [[0, 5.3, .9, .7]], 'c-stand': [[0, 2.2, 1.2, 3]], 'c-inlet': [[0, -0.05, 2.7, .6]], 'c-draw': [[0, .55, 2.7, .9]], 'c-feed': [[0, .5, 2.7, .7]], 'c-bed': [[0, .9, 2.8, 1.2]], 'c-by': [[0, 5.45, 3, .7]],
      'c-out': [[-2.1, 2.8, 1.0, .7], [2.1, 2.8, 1.0, .7]], 'c-outlets': [[-2.1, 2.8, 1.0, .7], [2.1, 2.8, 1.0, .7]] };
    function paintFlow() {
      if (fc.width !== flowCv.width || fc.height !== flowCv.height) { fc.width = flowCv.width; fc.height = flowCv.height; }
      fx.globalCompositeOperation = 'source-over'; fx.clearRect(0, 0, fc.width, fc.height); fx.drawImage(flowCv, 0, 0);
      if (water.spots) {
        var m = document.createElement('canvas'); m.width = fc.width; m.height = fc.height; var mx = m.getContext('2d'), sx = fc.width / (2 * rmax);
        water.spots.forEach(function (q) { var cx = fc.width / 2 + q[0] * sx, cy = fc.height - (q[1] - zmin) * sx, rx = q[2] * sx, ry = q[3] * sx;
          mx.save(); mx.translate(cx, cy); mx.scale(rx, ry); var g = mx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, '#000'); g.addColorStop(.62, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); mx.fillStyle = g; mx.beginPath(); mx.arc(0, 0, 1, 0, 6.283); mx.fill(); mx.restore(); });
        fx.globalCompositeOperation = 'destination-in'; fx.drawImage(m, 0, 0); fx.globalCompositeOperation = 'source-over';
      }
      ftex.needsUpdate = true;
    }
    // slag bed: parcels of grains placed where the 1D bed model puts each size, through one pulse cycle.
    // Water off: the bed lies settled. Water on: the pulse valve opens 60 s / shuts 30 s (shown 3x faster), the bed lifts and settles with it.
    var BD = D.bed3, slag3 = { a: 0, to: 0 }, SL = null;
    function dotTex(ring) {
      var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'); x.beginPath(); x.arc(32, 32, ring ? 25 : 29, 0, 6.283);
      if (ring) { x.lineWidth = 7; x.strokeStyle = '#fff'; x.stroke(); } else { var g = x.createRadialGradient(23, 21, 3, 32, 32, 30); g.addColorStop(0, '#ffffff'); g.addColorStop(.7, '#c9c9c9'); g.addColorStop(1, '#8a8a8a'); x.fillStyle = g; x.fill(); }
      return new L.CanvasTexture(c);
    }
    if (BD) (function () {
      var NC = BD.d.length, NU = BD.u.length, NF = BD.q.length, NPS = window.innerWidth < 700 ? 4500 : 8000, RW = G.r_wall - 0.05, RI = G.r_spo + 0.04, Z0 = 0.13, PHM = 0.58;
      var tex = dotTex(false), rtex = dotTex(true), PS = 1 / Math.tan(cam.fov * Math.PI / 360);
      var FC = { slag: [[0.70, 0.69, 0.66], [0.50, 0.24, 0.18]], limestone: [[0.90, 0.85, 0.72], [0.60, 0.46, 0.28]], dolomite: [[0.86, 0.74, 0.66], [0.60, 0.46, 0.28]], concrete: [[0.60, 0.65, 0.69], [0.74, 0.60, 0.38]], shells: [[0.95, 0.91, 0.87], [0.60, 0.46, 0.28]] };
      var CS = FC[FK][0], CI = FC[FK][1], CT = [0.36, 0.27, 0.19];
      function qz(f, c, k, a) { var q = BD.q[f][c]; return (q[k] + (q[k + 1] - q[k]) * a) / 1000; }
      // settled bed: same order of grains, packed to the bed model's packed fraction
      var cum; function mkCum() { cum = [0]; for (var ci = 0; ci < BD.mean.length; ci++) cum.push(cum[ci] + BD.mean[ci] * BD.mean_dz); } mkCum();
      function zSet(z) { var k = z / BD.mean_dz, k0 = Math.max(0, Math.min(cum.length - 2, k | 0)), s = cum[k0] + (cum[k0 + 1] - cum[k0]) * Math.min(1, k - k0); return Math.max(Z0, s / PHM); }
      var setTop = zSet(BD.top[0] + 0.3);
      var SZ = [[0, 140, 0.026, 0.06, 2.8], [140, 210, 0.036, 0.05, 2.5], [210, 320, 0.05, 0.04, 2.1], [320, 470, 0.068, 0.03, 1.8], [470, 680, 0.09, 0.022, 1.5], [680, 9999, 0.118, 0.016, 1.3]], groups = [], wsum = 0;
      function mkGroups() { groups.forEach(function (q) { scene.remove(q.p); q.g.dispose(); q.m.dispose(); }); groups.length = 0; NC = BD.d.length; wsum = 0; BD.w.forEach(function (w) { wsum += w; });
      SZ.forEach(function (s) {
        var ids = []; for (var c = 0; c < NC; c++) if (BD.d[c] >= s[0] && BD.d[c] < s[1]) ids.push(c);
        var tot = 0; ids.forEach(function (c) { tot += BD.w[c]; }); if (!ids.length) return;
        var n = Math.round(NPS * tot / wsum), cls = new Uint8Array(n), k0 = new Uint8Array(n), fr = new Float32Array(n), x = new Float32Array(n), zz = new Float32Array(n), zs = new Float32Array(n), ph = new Float32Array(n * 3);
        var pos = new Float32Array(n * 3), col = new Float32Array(n * 3), i = 0;
        ids.forEach(function (c) { var m = Math.round(n * BD.w[c] / tot); for (var j = 0; j < m && i < n; j++, i++) cls[i] = c; });
        for (; i < n; i++) cls[i] = ids[ids.length - 1];
        for (i = 0; i < n; i++) {
          var uu = Math.random() * (NU - 1); k0[i] = Math.min(NU - 2, uu | 0); fr[i] = uu - k0[i]; zs[i] = zSet(qz(0, cls[i], k0[i], fr[i]));
          var r = Math.sqrt(RI * RI + (RW * RW - RI * RI) * Math.random()), th = Math.PI + Math.random() * Math.PI; x[i] = r * Math.cos(th); zz[i] = r * Math.sin(th);
          ph[i * 3] = Math.random() * 6.283; ph[i * 3 + 1] = Math.random() * 6.283; ph[i * 3 + 2] = 0.7 + Math.random() * 0.6;
          var b = BD.kind[cls[i]] === 1 ? CI : BD.kind[cls[i]] === 2 ? CT : CS, j2 = 0.86 + Math.random() * 0.24; col[i * 3] = b[0] * j2; col[i * 3 + 1] = b[1] * j2; col[i * 3 + 2] = b[2] * j2;
        }
        var g = new L.BufferGeometry(); g.setAttribute('position', new L.BufferAttribute(pos, 3)); g.setAttribute('color', new L.BufferAttribute(col, 3));
        var mt = new L.PointsMaterial({ size: s[2] * PS, map: tex, vertexColors: true, alphaTest: 0.5, transparent: true, opacity: 0, sizeAttenuation: true });
        var p = new L.Points(g, mt); p.frustumCulled = false; p.renderOrder = 3; p.visible = false; scene.add(p);
        groups.push({ n: n, cls: cls, k0: k0, fr: fr, x: x, zz: zz, zs: zs, ph: ph, amp: s[3], fq: s[4], pos: pos, g: g, m: mt, p: p });
      });
      }
      mkGroups();
      // small grains in the water: tracked trips (3D, plates and every other part solid), repeated in step with the pulse
      var LB3 = D.glib || null, NFN = LB3 ? LB3.n.length : 0, LP = LB3 ? new Int16Array(b64(LB3.p).buffer) : null, fnp = new Float32Array(Math.max(1, NFN) * 3), fnc = new Float32Array(Math.max(1, NFN) * 3), fng = new L.BufferGeometry(); fng.setAttribute('position', new L.BufferAttribute(fnp, 3)); fng.setAttribute('color', new L.BufferAttribute(fnc, 3));
      var fnm = new L.PointsMaterial({ size: 0.026 * PS, map: tex, vertexColors: true, alphaTest: 0.5, transparent: true, opacity: 0, sizeAttenuation: true });
      var fnP = new L.Points(fng, fnm); fnP.frustumCulled = false; fnP.renderOrder = 3; fnP.visible = false; scene.add(fnP);
      var LO3; function mkLib() { LB3 = D.glib; NFN = LB3.n.length; LP = new Int16Array(b64(LB3.p).buffer); LO3 = [0]; LB3.n.forEach(function (n, k) { LO3.push(LO3[k] + n); var cc = LB3.k[k] ? CI : CS; fnc[k * 3] = cc[0]; fnc[k * 3 + 1] = cc[1]; fnc[k * 3 + 2] = cc[2]; }); fng.attributes.color.needsUpdate = true; }
      function libStep(tr, up) {     // tr = real seconds on the timeline
        for (var k = 0; k < NFN; k++) {
          var cy = LB3.c[k], n = LB3.n[k], per = cy * BD.cycle, q = ((tr + LB3.o[k] * BD.cycle) % per) / LB3.dt, i0 = Math.floor(q), f = q - i0, j = LO3[k] * 3;
          if (i0 >= n - 1 || !up) { fnp[k * 3 + 1] = -99; continue; }
          var a = j + i0 * 3; for (var m = 0; m < 3; m++) fnp[k * 3 + m] = (LP[a + m] + (LP[a + 3 + m] - LP[a + m]) * f) / 1000; fnp[k * 3 + 1] += YD;
        }
        fng.attributes.position.needsUpdate = true;
      }
      // followed grains: one Points each so the dot can shrink with the grain
      var SC = [], IC = -1; for (var c2 = 0; c2 < NC; c2++) { if (BD.kind[c2] === 0) SC.push(c2); else if (BD.d[c2] === 490) IC = c2; }
      mkLib(); function mkSC() { SC = []; for (var c3 = 0; c3 < NC; c3++) if (BD.kind[c3] === 0) SC.push(c3); SC.sort(function (a, b) { return BD.d[a] - BD.d[b]; }); } mkSC();
      var DAY = 40, SHR = 350, CYS = BD.cycle / 8, tlGo = null, TRK = [{ s: 1, main: 1, zone: 'left' }, { s: 1, zone: 'centre' }, { s: 1, zone: 'right' }], TH0 = Math.PI + 0.12, T_IN = 2, T_SH = 3 * BD.cycle / 8, DTT = 1 / 60, TRIP = null, TT = 60, tlRun = true, SL_setZone = null;
      var drawXZ = [-RW, -0.4];
      TRK.forEach(function (T2) {
        var g1 = new L.BufferGeometry(); g1.setAttribute('position', new L.BufferAttribute(new Float32Array(3), 3));
        T2.fm = new L.PointsMaterial({ size: 0.1, map: tex, color: new L.Color(0xece7dd), transparent: true, opacity: 0, depthTest: true, depthWrite: false, sizeAttenuation: true });
        T2.rm = new L.PointsMaterial({ size: 0.2, map: rtex, color: new L.Color(T2.main ? 0x2f5fa3 : 0x6f9fd8), transparent: true, opacity: 0, depthTest: false, depthWrite: false, sizeAttenuation: true, toneMapped: false });
        T2.fp = new L.Points(g1, T2.fm); T2.rp = new L.Points(g1, T2.rm); [T2.fp, T2.rp].forEach(function (o) { o.frustumCulled = false; o.renderOrder = 6; o.visible = false; scene.add(o); });
        T2.g = g1; T2.st = 'bed'; T2.al = 1; T2.d = 610;
        var hb = document.createElement('button'); hb.type = 'button'; hb.className = 'tv-gh'; hb.innerHTML = '<i></i><span></span>'; view.appendChild(hb); T2.hb = hb; T2.hs = hb.querySelector('span'); hb.querySelector('i').style.animationDelay = (TRK.indexOf(T2) * 1.0).toFixed(1) + 's';
        ['pointerdown', 'mousedown', 'touchstart'].forEach(function (ev) { hb.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });
        hb.addEventListener('click', function (e) { e.stopPropagation(); if (T2.zone !== zone) setZone(T2.zone); });
      });
      var ZNF = { slag: 'the iron oxide', limestone: 'the quartz grit', dolomite: 'the quartz grit', concrete: 'the old sand', shells: 'the sand' }, ZN = { left: 'the grain that dissolves', centre: 'the grain that crusts over', right: ZNF[FK] };
      var arc = []; for (var a = 0; a <= 48; a++) { var th = Math.PI + Math.PI * a / 48; arc.push(new L.Vector3(G.r_wall * 0.985 * Math.cos(th), 0, G.r_wall * 0.985 * Math.sin(th))); }
      var seg = []; for (var a2 = 0; a2 < arc.length - 1; a2++) seg.push(arc[a2], arc[a2 + 1]);
      var lm = new L.LineBasicMaterial({ color: 0x2f5fa3, transparent: true, opacity: 0, depthTest: false, toneMapped: false }), topLine = new L.LineSegments(new L.BufferGeometry().setFromPoints(seg), lm); topLine.renderOrder = 6; topLine.visible = false; scene.add(topLine);
      function mk(cl) { var e = document.createElement('div'); e.className = cl; view.appendChild(e); return e; }
      var badge = mk('tv-pbadge'), btTag = mk('tv-bt'), NS = 'http://www.w3.org/2000/svg', lead = document.createElementNS(NS, 'svg'); lead.setAttribute('class', 'tv-lead'); view.appendChild(lead);
      var btLn = document.createElementNS(NS, 'path'); btLn.setAttribute('class', 'ln2'); lead.appendChild(btLn);
      btTag.innerHTML = '<small>Bed top</small><b></b>'; var btB = btTag.querySelector('b');
      badge.innerHTML = '<svg viewBox="0 0 22 22"><circle cx="11" cy="11" r="8.5" class="bg"/><circle cx="11" cy="11" r="8.5" class="fg"/></svg><div><small></small><span></span></div>';
      var bRing = badge.querySelector('.fg'), bCap = badge.querySelector('small'), bTxt = badge.querySelector('span'), RC = 2 * Math.PI * 8.5; bRing.style.strokeDasharray = RC.toFixed(2);
      var clock = BD.open - 2, fl = 0, op = 0, wt = 0, spawn = 0, lastTxt = '';
      function med(c, f0, f1, a) { var z0 = qz(f0, c, 12, 0), z1 = qz(f1, c, 12, 0); return z0 + (z1 - z0) * a; }
      function slagZ(d, f0, f1, a) {
        if (d >= BD.d[SC[SC.length - 1]]) return med(SC[SC.length - 1], f0, f1, a);
        for (var i = SC.length - 1; i > 0; i--) { var lo = SC[i - 1], hi = SC[i]; if (d >= BD.d[lo]) { var t = Math.log(d / BD.d[lo]) / Math.log(BD.d[hi] / BD.d[lo]); return med(lo, f0, f1, a) + (med(hi, f0, f1, a) - med(lo, f0, f1, a)) * t; } }
        return med(SC[0], f0, f1, a);
      }
      function blend(zm, z0) { return zSet(z0) + (zm - zSet(z0)) * fl; }
      function sizeOf(d) { return (0.05 + 0.13 * Math.min(1, d / 760)) * PS; }
      function phaseAt(t) { return (t * 8) % BD.cycle; }
      function openAt(t) { return phaseAt(t) < BD.open; }
      function frameAt(t) { var f = phaseAt(t) / BD.dt, f0 = Math.floor(f) % NF; return [f0, (f0 + 1) % NF, f - Math.floor(f)]; }
      function topAt(f0, f1, a) { return BD.top[f0] + (BD.top[f1] - BD.top[f0]) * a; }
      // ---- followed grains: tracked trips in the cut plane, worked out and checked offline (every part solid), one per start place.
      // Positions in mm on the page's axes, one point every dt real seconds, from a valve opening to the end of the purge.
      var TW = D.trips || null, SPD = 8, ZONES = ['left', 'centre', 'right'], zone = 'left';
      // a life: x, y, z in mm and size in um, 16 points a screen second; the loop is padded to whole pulses so every grain keeps step with the valve
      function buildZone(zn) { var w = TW[zn], P = new Int16Array(b64(w.p).buffer), n = P.length / 4, t0 = Math.ceil(n / 16 / CYS) * CYS;
        var V = [], S = [], cnt = 0, win = 45, j, i, m, a; for (i = 0; i < n; i += 4) { a = [0, 0, 0]; m = 0; var lim = P[i * 4 + 1] < 2300 && i > 40 ? win : 3; for (j = Math.max(0, i - lim); j <= Math.min(n - 1, i + lim); j += 3) { a[0] += P[j * 4]; a[1] += P[j * 4 + 1]; a[2] += P[j * 4 + 2]; m++; } S.push(new L.Vector3(a[0] / m / 1000, YD + a[1] / m / 1000, a[2] / m / 1000)); }
        for (i = 1; i < S.length; i++) V.push(S[i - 1], S[i]);
        var ln = new L.LineSegments(new L.BufferGeometry().setFromPoints(V), new L.LineBasicMaterial({ color: LC[w.kind], transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false })); ln.renderOrder = 5; ln.visible = false; ln.frustumCulled = false; scene.add(ln);
        return { P: P, n: n, s: w.s, kind: w.kind, ln: ln, C: w.C.map(function (c) { return [c[0] + (c[0] ? 0.002 : 0), c[1]]; }), TT: t0, tEnd: n / 16 }; }
      var LC = { used: 0x2f5fa3, coated: 0x8a5a2b, oxide: 0xa8321f }, GC = { used: new L.Color(0xf4d58a), coated: new L.Color(0x6e5236), oxide: new L.Color(0xb23a24) };
      function stAt(tr, i) { var S = tr.s, k = 0; while (k + 1 < S.length && S[k + 1][0] <= i) k++; return S[k][1]; }
      var TRIPS = {};
      function buildTrip() {
        if (!TW) return;
        ZONES.forEach(function (zn) { if (TW[zn]) TRIPS[zn] = buildZone(zn); });
        TRIP = TRIPS[zone]; TT = TRIP.TT; SL.chapters = TRIP.C; tlBuild(); zonePaint();
      }
      function setZone(zn) { if (!TRIPS[zn]) return; hintBye(); zone = zn; TRIP = TRIPS[zn]; TT = TRIP.TT; SL.tl = Math.min(SL.tl, TT - 0.05); tlGo = null; lastCh = -1; SL.chapters = TRIP.C; tlBuild(); zonePaint(); }
      SL_setZone = setZone;
      function grainAt(T2, tg, top) {
        var tr = TRIPS[T2.zone], fr = frameAt(tg);
        if (!tr) return { x: 0, y: 0, z: 0, d: 90, st: 'gone', al: 0 };
        var t = tg % tr.TT, P = tr.P, q = t * 16, i = Math.min(tr.n - 2, Math.floor(q)), f = Math.min(1, q - i), a = i * 4, s = stAt(tr, i);
        function m(k) { return P[a + k] + (P[a + 4 + k] - P[a + k]) * f; }
        var y = m(1) / 1000, inb = s === 'bed' || s === 'rise' || s === 'coat' || s === 'sink' || s === 'floor'; if (inb) y = blend(y, y);
        return { x: m(0) / 1000, y: y, z: m(2) / 1000, d: m(3), st: s, i: i, tr: tr, al: q > tr.n ? 0 : Math.max(0, Math.min(1, t * 3, (tr.tEnd - t) / 0.5)) };
      }
      // zone chooser and the numbers for each start zone
      var zbox = host.querySelector('.tv-zone'), zstat = host.querySelector('.bz');
      function zonePaint() {
        if (zbox) Array.prototype.forEach.call(zbox.querySelectorAll('button'), function (b) { var on = b.getAttribute('data-z') === zone; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        if (zstat) Array.prototype.forEach.call(zstat.querySelectorAll('[data-z]'), function (e) { e.classList.toggle('on', e.getAttribute('data-z') === zone); });
      }
      if (zbox) Array.prototype.forEach.call(zbox.querySelectorAll('button'), function (b) { b.addEventListener('click', function () { setZone(b.getAttribute('data-z')); }); });
      if (zstat) Array.prototype.forEach.call(zstat.querySelectorAll('[data-z]'), function (e) { e.setAttribute('role', 'button'); e.setAttribute('tabindex', '0'); e.addEventListener('click', function () { setZone(e.getAttribute('data-z')); }); e.addEventListener('keydown', function (k) { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); setZone(e.getAttribute('data-z')); } }); });
      // timeline under the tank
      var tlD = view.querySelector('.tl-d'), tl = view.querySelector('.tv-tl'), tlTrack = tl && tl.querySelector('.tl-track'), tlFill = tl && tl.querySelector('.tl-fill'), tlKnob = tl && tl.querySelector('.tl-knob'), tlNow = tl && tl.querySelector('.tl-now'), tlSz = tl && tl.querySelector('.tl-t'), tlBtn = tl && tl.querySelector('.tl-play'), tlCh = tl && tl.querySelector('.tl-ch'), tlI = tl && tl.querySelector('.tl-i'), tlN = tl && tl.querySelector('.tl-n'), tlDot = tl && tl.querySelector('.tl-dot'), drag = false, lastCh = -1;
      var lifeEl = host.querySelector('.lifec');
      function tlBuild() {
        if (!tl) return; tlCh.innerHTML = '';
        SL.chapters.forEach(function (c, k) { var nx = k + 1 < SL.chapters.length ? SL.chapters[k + 1][0] : TT, b = document.createElement('div'); b.className = 'tl-s'; b.style.flexGrow = Math.max(0.6, nx - c[0]).toFixed(2); b.title = c[1];
          b.innerHTML = '<i></i>'; tlCh.appendChild(b); });
        tlN.textContent = '/ ' + SL.chapters.length;
        if (lifeEl) { lifeEl.innerHTML = ''; SL.chapters.forEach(function (c, k) { var li = document.createElement('li'), bt = document.createElement('button'); bt.type = 'button'; bt.textContent = c[1]; bt.addEventListener('click', function () { if (scn !== 'pulse') setScene('pulse'); tlGo = c[0] + 0.01; }); li.appendChild(bt); lifeEl.appendChild(li); }); }
      }
      function tlPaint() {
        if (!tl || !SL.chapters) return; var ci = 0; SL.chapters.forEach(function (c, k) { if (SL.tl >= c[0]) ci = k; });
        Array.prototype.forEach.call(tlCh.children, function (b, k) { var c0 = SL.chapters[k][0], c1 = k + 1 < SL.chapters.length ? SL.chapters[k + 1][0] : TT, f = Math.max(0, Math.min(1, (SL.tl - c0) / (c1 - c0)));
          b.firstChild.style.width = (f * 100).toFixed(1) + '%'; if (k === ci) { var r = b.getBoundingClientRect(), rt = tlTrack.getBoundingClientRect(); tlKnob.style.left = (r.left - rt.left + f * r.width).toFixed(1) + 'px'; } b.classList.toggle('on', k === ci); b.classList.toggle('done', k < ci); });
        if (ci !== lastCh) { if (lifeEl) Array.prototype.forEach.call(lifeEl.children, function (e, k) { e.className = k === ci ? 'on' : k < ci ? 'done' : ''; }); lastCh = ci; tlNow.textContent = SL.chapters[ci][1]; tlI.textContent = ci + 1; tlNow.classList.remove('in'); void tlNow.offsetWidth; tlNow.classList.add('in'); }
        var Tz = TRK.filter(function (q) { return q.zone === zone; })[0] || TRK[0], d = Tz.d, sz = Math.round(d / 10) * 10 + ' \u00b5m'; if (tlSz.textContent !== sz) { tlSz.textContent = sz; tlDot.style.transform = 'scale(' + (0.35 + 0.65 * d / 760).toFixed(2) + ')'; }
      }
      if (tl) {
        var seek = function (e) { var r = tlTrack.getBoundingClientRect(); var px = e.clientX - r.left, segs = tlCh.children; for (var k = 0; k < segs.length; k++) { var b = segs[k].getBoundingClientRect(), x0 = b.left - r.left, x1 = x0 + b.width; if (px <= x1 + 2 || k === segs.length - 1) { var c0 = SL.chapters[k][0], c1 = k + 1 < SL.chapters.length ? SL.chapters[k + 1][0] : TT; tlGo = Math.max(0, Math.min(TT - 0.01, c0 + Math.max(0, Math.min(1, (px - x0) / b.width)) * (c1 - c0))); return; } } };
        tlTrack.addEventListener('pointerdown', function (e) { drag = true; tl.classList.add('drag'); try { tlTrack.setPointerCapture(e.pointerId); } catch (x) {} seek(e); });
        tlTrack.addEventListener('pointermove', function (e) { if (drag) seek(e); });
        var up = function (e) { drag = false; try { tlTrack.releasePointerCapture(e.pointerId); } catch (x) {} tl.classList.remove('drag'); }; tlTrack.addEventListener('pointerup', up); tlTrack.addEventListener('pointercancel', up);
        tlBtn.addEventListener('click', function () { tlRun = !tlRun; tl.classList.toggle('paused', !tlRun); tlBtn.setAttribute('aria-label', tlRun ? 'Pause the trip' : 'Play the trip'); });
      }
      SL = {
        setFeed: function (k) {
          FK = k; var F = D.feeds[k]; BD = BM = D.bed3 = F.bed3; D.trips = TW = F.trips; D.glib = F.glib; NF = BD.q.length; NU = BD.u.length; CS = FC[k][0]; CI = FC[k][1]; ZN.right = ZNF[k];
          mkCum(); setTop = zSet(BD.top[0] + 0.3); mkGroups(); mkLib(); mkSC(); recol(); GC.used.setRGB(CS[0], CS[1], CS[2]); GC.oxide.setRGB(CI[0], CI[1], CI[2]);
          Object.keys(TRIPS).forEach(function (z) { scene.remove(TRIPS[z].ln); TRIPS[z].ln.geometry.dispose(); }); buildTrip(); setZone(zone); face.material.color.setRGB(CS[0] * 1.35, CS[1] * 1.35, CS[2] * 1.35); top.material.color.copy(face.material.color); face.userData.base = top.userData.base = face.material.color.clone();
        },
        flowK: 0,
        step: function (dt, run, waterOn, pulseOn, vis) {
          if (!run) dt = 0;
          if (!TRIP && T.vel(0.5, 1)) buildTrip();
          wt = waterOn ? 1 : 0;
          fl += ((waterOn ? 1 : 0) - fl) * (1 - Math.exp(-dt * (waterOn ? 0.9 : 0.45)));
          if (tlGo !== null) { var gd = tlGo - SL.tl; SL.tl += gd * (1 - Math.exp(-0.016 * (drag ? 22 : 9) * Math.max(1, dt / 0.016))); if (Math.abs(tlGo - SL.tl) < 0.05 && !drag) { SL.tl = tlGo; tlGo = null; } }
          else if (waterOn && pulseOn && tlRun && !drag) SL.tl = (SL.tl + dt) % TT;
          clock = pulseOn ? phaseAt(SL.tl) : BD.open - 2;                                   // the pulse follows the timeline
          var ph = clock % BD.cycle, f = ph / BD.dt, f0 = Math.floor(f) % NF, f1 = (f0 + 1) % NF, a = f - Math.floor(f), open = waterOn && (!pulseOn || ph < BD.open);
          levels(!waterOn ? 99 : pulseOn ? ph : 22, pulseOn && waterOn && !drag ? 0.5 : 1 - Math.exp(-Math.max(dt, 0.016) * 3));
          op += ((open ? 1 : 0) - op) * (1 - Math.exp(-dt * 4)); SL.flowK = op;
          var cap = !waterOn ? 'Water off' : !pulseOn ? 'Siphon held running' : open ? 'Siphon running' : 'Cup filling';
          var txt = !waterOn ? (!vis ? 'No flow' : fl < 0.05 ? 'The bed lies settled' : 'The bed settles back') : !pulseOn ? (vis ? 'The bed stays lifted' : 'Steady flow') : open ? (vis ? 'The water lifts the bed' : 'The water flows') : (vis ? 'The bed settles' : 'The water stops');
          if (txt + cap !== lastTxt) { bTxt.textContent = txt; bCap.textContent = cap; lastTxt = txt + cap; badge.className = 'tv-pbadge ' + (open ? 'op' : waterOn ? 'sh' : 'off'); }
          bRing.style.strokeDashoffset = (RC * (1 - (waterOn ? (pulseOn ? ph / BD.cycle : 1) : 0))).toFixed(2);
          if (!vis) return;
          var tt = performance.now() / 1000, ag = fl * (0.2 + 0.8 * op);
          groups.forEach(function (G2) {
            var A = G2.amp * ag, P = G2.pos;
            for (var i = 0; i < G2.n; i++) {
              var c = G2.cls[i], k = G2.k0[i], b = G2.fr[i], zm = qz(f0, c, k, b) + (qz(f1, c, k, b) - qz(f0, c, k, b)) * a, z = G2.zs[i] + (zm - G2.zs[i]) * fl, x = G2.x[i], y2 = G2.zz[i];
              if (A > 0.001) { var p0 = G2.ph[i * 3], p1 = G2.ph[i * 3 + 1], w = G2.fq * G2.ph[i * 3 + 2] * tt; x += A * Math.sin(w + p0); y2 += A * Math.sin(w * 1.27 + p1); z += A * 0.8 * Math.sin(w * 0.83 + p0 + p1);
                var rr = Math.hypot(x, y2); if (rr > RW) { x *= RW / rr; y2 *= RW / rr; } else if (rr < RI) { x *= RI / rr; y2 *= RI / rr; } if (y2 > -0.01) y2 = -0.01; }
              if (z < Z0) z = Z0; P[i * 3] = x; P[i * 3 + 1] = YD + z; P[i * 3 + 2] = y2;
            }
            G2.g.attributes.position.needsUpdate = true;
          });
          var topM = BD.top[f0] + (BD.top[f1] - BD.top[f0]) * a, top = setTop + (topM - setTop) * fl; topLine.position.y = YD + top; SL.top = top;
          libStep(SL.tl * SPD, waterOn && pulseOn);
          // the grains: their whole trips are worked out once, so the timeline can jump to any moment
          TRK.forEach(function (T2) {
            T2.main = T2.zone === zone ? 1 : 0; 
            var g2 = grainAt(T2, SL.tl, top), y = Math.max(Z0, g2.y);
            T2.fm.depthTest = g2.st === 'trough' || g2.st === 'out' || g2.st === 'lip'; T2.st = g2.st;
            if (g2.tr) { var kc = g2.tr.kind, C0 = kc === 'coated' && (g2.st === 'in' || g2.st === 'bed') ? GC.used : GC[kc]; T2.fm.color.lerp(C0, 0.12); T2.rm.color.set(LC[kc]); T2.lnm = g2.tr.ln; g2.tr.ln.geometry.setDrawRange(0, Math.max(0, Math.floor(g2.i / 4) * 2)); } T2.d = g2.d; T2.al = g2.al * (T2.main ? 1 : 0.7);
            var pa = T2.g.attributes.position.array; pa[0] = g2.x; pa[1] = YD + y; pa[2] = g2.z; T2.g.attributes.position.needsUpdate = true;
            var sz = sizeOf(T2.d) * (T2.main ? 1 : 0.8); T2.fm.size = sz; T2.rm.size = sz * 1.7 + (T2.main ? 0.06 : 0.035) * PS; T2.p = [g2.x, YD + y, g2.z];
          });
          tlPaint();
        },
        show: function (o, ob) {
          groups.forEach(function (G2) { G2.m.opacity = o; G2.p.visible = o > 0.01; }); fnm.opacity = o; fnP.visible = o > 0.01;
          TRK.forEach(function (T2) { T2.fm.opacity = o * T2.al; T2.rm.opacity = o * T2.al; T2.fp.visible = T2.rp.visible = o > 0.01; if (T2.lnm) { T2.lnm.material.opacity = o * (T2.main ? 0.75 : 0); T2.lnm.visible = T2.main && o > 0.01 && pulseOn; } });
          lm.opacity = o * 0.85; topLine.visible = o > 0.01; btTag.style.opacity = o; badge.style.opacity = ob; lead.style.opacity = o;
        },
        place: function () {
          if (slag3.a < 0.02) { TRK.forEach(function (T2) { T2.hb.style.display = 'none'; }); return; }
          function scr(p) { var v = new L.Vector3(p[0], p[1], p[2]).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }
          var openNow = openAt(SL.tl), T0 = TRK.filter(function (q) { return q.zone === zone; })[0] || TRK[0], dd = Math.round(T0.d / 10) * 10 + ' \u00b5m', LB = {
            'in': ['', 'Pumped in through the feed port, near the bottom of the bed'], bed: ['', wt ? 'It gives up alkalinity to the water, and gets smaller' : 'Waiting for the water'], rise: ['', wt ? 'Smaller grains sink more slowly, so it rides higher in the bed' : 'Waiting for the water'],
            hover: ['', openNow ? 'The water carries it up' : 'Sinking; the cup is filling'], lip: ['', 'Over the lip with the water'], trough: ['', 'Carried round the trough to an outlet'], out: ['', 'On to the aeration tank, which uses it up'],
            coat: ['', 'Iron or gypsum has sealed its surface. It stops shrinking, so it can no longer float out'], sink: ['', 'It does not react or shrink, so it stays low'], floor: ['', 'It stays near the nozzle plate, away from the overflow'],
            draw: ['', 'The draw-off opens near the end of a pulse, while the bed still flows'], pipe: ['', 'On to the check tank: spent goes to the truck, unspent goes back in'] }[T0.st] || ['', ''], cn = tlNow ? tlNow.textContent : '';
          var bt2 = SL.top.toFixed(1) + ' m'; if (btB.textContent !== bt2) btB.textContent = bt2;
          var qb = scr([G.r_wall, YD + SL.top, 0]), bw = btTag.offsetWidth || 70, bh = btTag.offsetHeight || 40, bx = qb[0] + 16, by = qb[1] - bh / 2, lp;
          if (bx + bw > W - 8) { bx = Math.min(W - bw - 8, qb[0] - bw + 6); by = qb[1] - bh - 12; lp = 'M' + (qb[0] - 6).toFixed(1) + ' ' + qb[1].toFixed(1) + 'L' + (qb[0] - 6).toFixed(1) + ' ' + (by + bh).toFixed(1); } else lp = 'M' + (qb[0] - 4).toFixed(1) + ' ' + qb[1].toFixed(1) + 'L' + bx.toFixed(1) + ' ' + qb[1].toFixed(1);
          var off = qb[1] > H - 96; btTag.style.visibility = lead.style.visibility = off ? 'hidden' : '';
          btTag.style.transform = 'translate(' + bx.toFixed(1) + 'px,' + by.toFixed(1) + 'px)'; btLn.setAttribute('d', lp);
          if (tlD && tlD.textContent !== LB[1]) tlD.textContent = LB[1];
          // the three ringed grains are buttons: tap one to follow it
          TRK.forEach(function (T2) {
            var q = scr(T2.p), vis = slag3.a > 0.3 && T2.al > 0.15 && q[0] > 0 && q[0] < W && q[1] > 0 && q[1] < H - 60;
            T2.hb.classList.toggle('on', T2.zone === zone); T2.hb.style.display = vis ? '' : 'none'; if (!vis) return;
            T2.hb.style.transform = 'translate(' + (q[0] - 18).toFixed(1) + 'px,' + (q[1] - 18).toFixed(1) + 'px)';
            var on = T2.zone === zone; T2.hb.classList.toggle('on', on);
            var tip = (on ? 'Following ' : 'Follow ') + ZN[T2.zone]; if (T2.hs.textContent !== tip) { T2.hs.textContent = tip; T2.hb.setAttribute('aria-label', tip); }
            T2.hb.classList.toggle('tl', q[0] > W - 190);
          });
        }
      };
      var NI = 110, NO = 270, ip = new Float32Array(NI * 3), op2 = new Float32Array(NO * 3), oc = new Float32Array(NO * 3), is = [], os = [], VX = -2.318, VZ = -0.621;
      for (var q1 = 0; q1 < NI; q1++) is.push([Math.random(), Math.random() - 0.5, Math.random() - 0.5, Math.random()]);
      for (q1 = 0; q1 < NO; q1++) { var rr2 = 0.72 + 1.55 * Math.random(), aa = Math.PI * (1.02 + 0.45 * Math.random()), sx = rr2 * Math.cos(aa), sz = Math.min(-0.03, rr2 * Math.sin(aa)), ox = Math.random() < [0.6, 0.12, 0.08][q1 % 3], k9 = ox ? CI : CT; os.push([Math.random(), sx, sz, 0.13 + 0.12 * Math.random(), Math.random() - 0.5, Math.random() - 0.5, q1 % 3, ox]); oc[q1 * 3] = k9[0]; oc[q1 * 3 + 1] = k9[1]; oc[q1 * 3 + 2] = k9[2]; }
      function pts(arr, col, size, hex) { var g = new L.BufferGeometry(); g.setAttribute('position', new L.BufferAttribute(arr, 3)); if (col) g.setAttribute('color', new L.BufferAttribute(col, 3)); var m = new L.PointsMaterial({ size: size * PS, map: tex, vertexColors: !!col, color: new L.Color(hex || 0xffffff), alphaTest: 0.5, transparent: true, opacity: 0, sizeAttenuation: true }), p = new L.Points(g, m); p.frustumCulled = false; p.renderOrder = 4; p.visible = false; scene.add(p); return { g: g, m: m, p: p }; }
      var GI = pts(ip, null, 0.045, 0xffffff), GO = pts(op2, oc, 0.055), ioA = 0, drA = 0;
      function recol() { for (var i = 0; i < NO; i++) { var k = os[i][7] ? CI : CT; oc[i * 3] = k[0]; oc[i * 3 + 1] = k[1]; oc[i * 3 + 2] = k[2]; } GO.g.attributes.color.needsUpdate = true; GI.m.color.setRGB(CS[0] * 1.05, CS[1] * 1.05, CS[2] * 1.05); } recol();
      function pill(t) { var e = mk('tv-io'); e.innerHTML = '<i></i><span>' + t + '</span>'; return e; }
      var tagI = pill('Fresh stone in'), tagO = pill('Spent grains out');
      SL.io = function (dt, on, always) {
        var ph = always ? 35 : clock % BD.cycle, dr = on && ph > 23 && ph < BD.open; ioA += ((on ? 1 : 0) - ioA) * (1 - Math.exp(-dt * 5)); drA += ((dr ? 1 : 0) - drA) * (1 - Math.exp(-dt * 9)); SL.ioA = ioA; SL.drA = drA;
        GI.m.opacity = ioA; GI.p.visible = ioA > 0.02; GO.m.opacity = drA; GO.p.visible = drA > 0.02; tagI.classList.toggle('live', ioA > 0.5); tagO.classList.toggle('live', drA > 0.5); if (ioA < 0.02) return;
        for (var i = 0; i < NI; i++) { var s = is[i]; s[0] += dt * 0.42; if (s[0] > 1) { s[0] -= 1; s[1] = Math.random() - 0.5; s[2] = Math.random() - 0.5; s[3] = Math.random(); } var a = s[0], o = i * 3;
          if (a < 0.5) { ip[o] = 2.75 - 0.7 * a; ip[o + 1] = YD + 0.45 + s[1] * 0.035; ip[o + 2] = -Math.abs(s[2]) * 0.035 - 0.004; } else { var b = (a - 0.5) * 2, e = 1 - (1 - b) * (1 - b); ip[o] = 2.4 - e * (0.3 + 0.7 * s[3]); ip[o + 1] = YD + 0.45 + s[1] * (0.035 + 0.5 * e) - 0.12 * e * s[3]; ip[o + 2] = -0.015 - Math.abs(s[2]) * (0.02 + 0.9 * e); } }
        GI.g.attributes.position.needsUpdate = true; if (drA < 0.02) return;
        for (i = 0; i < NO; i++) { s = os[i]; s[0] += dt * 0.5; if (s[0] > 1) s[0] -= 1; a = s[0]; o = i * 3; var r, hv = [0, 0.4, 0.9][s[6]], yv = 0.15 + hv;
          if (a < 0.6) { b = Math.pow(a / 0.6, 1.9); op2[o] = s[1] + (VX * 0.98 - s[1]) * b; op2[o + 1] = YD + hv + s[3] + (0.15 - s[3]) * b; op2[o + 2] = s[2] + (VZ * 0.98 - s[2]) * b; }
          else if (a < 0.8) { r = 2.36 + 0.52 * (a - 0.6) / 0.2; op2[o] = VX / 2.4 * r; op2[o + 1] = YD + yv; op2[o + 2] = VZ / 2.4 * r; }
          else { b = (a - 0.8) / 0.2; r = 2.88 + 0.3 * b; op2[o] = VX / 2.4 * r + s[4] * 0.05; op2[o + 1] = YD + yv - 1.1 * b * b + s[5] * 0.04; op2[o + 2] = VZ / 2.4 * r + s[5] * 0.05; } }
        GO.g.attributes.position.needsUpdate = true;
      };
      SL.ioTags = function () {
        [[tagI, [2.67, YD + 0.62, 0], ioA, -1], [tagO, [-2.95, YD - 0.05, -0.75], ioA, 1]].forEach(function (k) { var e = k[0]; if (k[2] < 0.05 || sel) { e.style.opacity = 0; return; } var v = new L.Vector3(k[1][0], k[1][1], k[1][2]).project(cam), w = e.offsetWidth, x = Math.min(W - w - 8, (v.x + 1) / 2 * W - w * 0.55), y = (1 - v.y) / 2 * H + (k[3] < 0 ? -30 : 8); e.style.opacity = y > H - 96 ? 0 : k[2]; e.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; });
      };
      SL.focus = function () {
        if (!TRIP || !TRIP.C) return null; var a = 1e9, b = 1e9; TRIP.C.forEach(function (c) { if (c[1] === 'Swept to the wall') a = Math.min(a, c[0]); if (c[1] === 'Out to the next tank') b = c[0] + 9; });
        if (SL.tl < a - 0.6 || SL.tl > b + 0.4) return null; var q = TRK.filter(function (T2) { return T2.zone === zone; })[0]; return q && q.p;
      };
      SL.setDraw = function (x, z) { var r = Math.hypot(x, z) || 1; drawXZ = [x / r * RW, z / r * RW]; };
      SL.tl = 0; SL.step(0, false, false, false, true); SL.show(0, 0);
    })();
    var ctr = new L.OrbitControls(cam, renderer.domElement); ctr.enableZoom = false; ctr.enablePan = false; ctr.enableDamping = true; ctr.dampingFactor = 0.08; ctr.rotateSpeed = 0.6;
    ctr.minAzimuthAngle = -1.2; ctr.maxAzimuthAngle = 1.2; ctr.minPolarAngle = 0.75; ctr.maxPolarAngle = 1.85;
    var interacting = false, lastUser = 0; ctr.addEventListener('start', function () { interacting = true; tw = null; }); ctr.addEventListener('end', function () { interacting = false; lastUser = performance.now(); });
    var W = 1, H = 1, t0 = performance.now();
    var SHOT = { slag: [0, 2.6, -0.5, 9.2, 22, 9], flat: [0, 3.2, 0, 7.4, 0, 0], flow: [0, 3.2, -0.6, 8.9, 24, 10], parts: [-.4, 3.2, -0.6, 9.2, 26, 10],
      'c-cup': [0, 6.05, -0.6, 3.5, 24, 24], 'c-siph': [0, 5.95, -0.1, 1.8, 14, 8], 'c-stand': [0, 3.1, -0.3, 6.8, 20, 7], 'c-inlet': [0, 0.45, -0.7, 2.9, 22, 18], 'c-draw': [-2.5, 1.0, -0.7, 2.6, -66, 8], 'c-feed': [2.4, 0.85, -0.2, 2.0, 44, 12], 'c-by': [-3.7, 0.75, -0.6, 2.5, -34, 16],
      'c-bed': [1.45, 1.15, -0.55, 2.5, 20, 13], 'c-out': [-1.75, 3.2, -0.55, 1.75, 34, 26], 'c-outlets': [0, 3.0, -2.95, 1.9, 66, 14] };
    var TAG = { 'c-cup': [1.8, 6.6, 0], 'c-siph': [0.4, 6.2, 0], 'c-stand': [0.57, 4.4, 0], 'c-inlet': [1.3, 0.42, 0], 'c-draw': [-2.9, 1.1, -0.7], 'c-feed': [2.6, 0.95, 0], 'c-by': [-3.9, 1.2, -0.75], 'c-bed': [1.0, 1.5, 0], 'c-out': [-2.2, 3.4, 0], 'c-outlets': [0.1, 3.5, -3.1] };
    function frameFor(k) {
      var s = SHOT[k], tg = new L.Vector3(s[0], s[1], s[2]), h = s[3], fov = cam.fov * Math.PI / 180, asp = W / H;
      var d = Math.max(h / 2 / Math.tan(fov / 2), (h * 0.62) / 2 / Math.tan(fov / 2) / asp) * (k === 'flow' || k === 'parts' ? 1 : k === 'slag' ? 1.05 : 1.25);
      var az = s[4] * Math.PI / 180, el = s[5] * Math.PI / 180;
      return { t: tg, p: new L.Vector3(tg.x + d * Math.sin(az) * Math.cos(el), tg.y + d * Math.sin(el), tg.z + d * Math.cos(az) * Math.cos(el)) };
    }
    var tw = null, shot = 'flow', swPrev = 0, YA = new L.Vector3(0, 1, 0);
    function fly(k, ms) { shot = k; swPrev = Math.sin((performance.now() - t0) / 5200) * (k === 'flat' ? 0.04 : 0.1); var f = frameFor(k); if (!ms) { cam.position.copy(f.p); ctr.target.copy(f.t); ctr.update(); tw = null; return; } tw = { p0: cam.position.clone(), t0: ctr.target.clone(), p1: f.p, t1: f.t, s: performance.now(), ms: ms }; }
    function ease(f) { return f < .5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2; }
    var hov = null, sel = null, tagEl = host.querySelector('.tv-tag'); view.appendChild(tagEl);
    function paint() {
      meshes.forEach(function (m) {
        var u = m.userData; if (!u || u.core) return; var on = u.pid && (u.pid === sel || (!sel && u.pid === hov)), mat = m.material;
        if (u.bed) { mat.emissive = new L.Color(on ? 0x2f5fa3 : 0); mat.emissiveIntensity = on ? (sel ? .22 : .15) : 0; return; }
        if (u.map) { if (on && !sel) mat.uniforms.uHi.value.setRGB(1.16, 1.22, 1.34); else mat.uniforms.uHi.value.setRGB(1, 1, 1); return; }
        mat.color.copy(u.base); if (on) mat.color.lerp(new L.Color(0x9cc0ea), sel ? .55 : .35);
        mat.emissive.set(on ? 0x2f5fa3 : 0); mat.emissiveIntensity = on ? (sel ? .38 : .22) : 0;
        if (u.edge) { u.edge.material.color.set(on ? 0x2f5fa3 : INK); u.edge.material.opacity = on ? .75 : (sel ? .12 : .3); }
      });
    }
    var mode = 'flow', want = { flow: 1 }, flat = false, pulseOn = false, pulseA = 0, scn = 'water', flatBtn = host.querySelector('.tv-cf'), waterChip = null;
    var segBtns = Array.prototype.slice.call(host.querySelectorAll('.tv-seg button')), segBar = host.querySelector('.tv-segbar');
    function chip(b, on) { if (!b) return; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    function setFlat(on) { flat = on; if (on && scn !== 'water') setScene('water', 1); if (flatBtn) { flatBtn.classList.toggle('on', on); flatBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); var sp = flatBtn.querySelector('span'); if (sp) sp.textContent = on ? 'Back to 3D' : 'Cut face'; } water.to = mode === 'flow' && on ? 1 : 0; if (mode === 'flow') fly(on ? 'flat' : 'flow', 1100); }
    if (flatBtn) flatBtn.addEventListener('click', function () { setFlat(!flat); });
    function setSlag(on) { if (!SL) on = false; slag3.to = on ? 1 : 0; host.classList.toggle('slag-on', on); }
    function setPulse(on) { if (!SL) on = false; pulseOn = on; }
    function nudge() {}
    function segMove() { var b = segBtns.filter(function (x) { return x.classList.contains('on'); })[0]; if (b && segBar && b.offsetWidth) { segBar.style.width = b.offsetWidth + 'px'; segBar.style.transform = 'translateX(' + (b.offsetLeft - 4 + 4) + 'px)'; } }
    // the note about the three grains shows once, for 4 seconds, or until a grain is picked
    function hintShow() { var e = host.querySelector('.tv-ghint'); if (!e || e._done) return; e._done = 1; setTimeout(function () { e.classList.add('show'); e._t = setTimeout(hintBye, 4000); }, 1400); }
    function hintBye() { var e = host.querySelector('.tv-ghint'); if (!e) return; e._done = 1; clearTimeout(e._t); e.classList.add('bye'); setTimeout(function () { e.classList.remove('show'); }, 1000); }
    // three scenes: the water alone, the bed at rest (no flow), the bed pulsing (water on, valve 60 s open / 30 s shut)
    function setScene(k, quiet) {
      if (!SL) k = 'water'; scn = k; host.setAttribute('data-scene', k);
      segBtns.forEach(function (b) { var on = b.getAttribute('data-s') === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); }); segMove();
      if (k === 'water') { setSlag(false); setPulse(false); if (mode === 'flow') setWater(true); }
      else { if (flat) { flat = false; chip(flatBtn, false); water.to = 0; } setSlag(true); setPulse(k === 'pulse'); setWater(k === 'pulse'); }
      if (k === 'pulse') hintShow();
      if (!quiet && mode === 'flow') fly(k === 'water' ? (flat ? 'flat' : 'flow') : 'slag', 1300);
    }
    segBtns.forEach(function (b) { b.addEventListener('click', function () { if (b.getAttribute('data-s') !== scn) setScene(b.getAttribute('data-s')); }); });
    Array.prototype.forEach.call(host.querySelectorAll('.bj-go'), function (b) { b.addEventListener('click', function () { setScene('pulse'); }); });
    if (!BD) segBtns.forEach(function (b) { if (b.getAttribute('data-s') !== 'water') b.style.display = 'none'; });
    var waterBtn = host.querySelector('.tv-water');
    function setWater(on) { var sp0 = water.spots; water.spots = sel && mode !== 'flow' ? SPOT[sel] : null; water.top = sel === 'c-cup' || sel === 'c-siph'; flow3.to = on ? 1 : 0; water.to = (mode === 'flow' && flat) ? 1 : 0; if (sp0 !== water.spots) reseedAll(); if (waterBtn) { waterBtn.classList.toggle('on', on); waterBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); var sp = waterBtn.querySelector('span'); if (sp) sp.textContent = on ? 'Hide the water' : 'Show the water'; } chip(waterChip, on); host.classList.toggle('water-on', on); if (typeof nudge === 'function') nudge(); }
    if (waterBtn) waterBtn.addEventListener('click', function () { setWater(flow3.to < .5); });
    host._onVariant = function () { reseedAll(); };
    var V3 = {
      mode: function (m) { mode = m; sel = null; hov = null; paint(); if (m !== 'flow') flat = false; setFlat(flat && m === 'flow'); setScene('water', 1); fly(m === 'flow' ? (flat ? 'flat' : 'flow') : 'parts', 1300); setWater(m === 'flow'); tagEl.classList.remove('on'); },
      select: function (id) { mode = 'parts'; setScene('water', 1); sel = id; hov = null; paint(); fly(id, 1400); setWater(id === 'c-out' || id === 'c-inlet'); tagEl.textContent = (host.querySelector('.tv-li[data-p="' + id + '"] span') || {}).textContent || ''; tagEl.classList.remove('on'); void tagEl.offsetWidth; setTimeout(function () { if (sel === id) tagEl.classList.add('on'); }, 900); },
      hover: function (id) { hov = id; paint(); },
      slag: function (on) { setScene(on ? 'pulse' : 'water'); }, feed: function (k) { if (SL) SL.setFeed(k); },
      resize: resize
    };
    function resize() {
      var stk = window.innerWidth <= 1100; W = view.clientWidth || 600; H = Math.round(stk ? Math.min(window.innerHeight * 0.62, 640) : Math.min(window.innerHeight - 150, 800)); H = Math.max(H, 380);
      view.style.height = H + 'px'; renderer.setSize(W, H); segMove(); cam.aspect = W / H; cam.updateProjectionMatrix(); if (!tw) fly(shot, 0);
    }
    // picking
    var ray = new L.Raycaster(), ptr = new L.Vector2(), down = null;
    function pick(e) {
      var r = renderer.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam);
      var hit = ray.intersectObjects(meshes, false); for (var i = 0; i < hit.length; i++) { var u = hit[i].object.userData; if (u && u.pid) return u.pid; if (u && !u.pid) return null; } return null;
    }
    renderer.domElement.addEventListener('pointerdown', function (e) { down = [e.clientX, e.clientY]; });
    renderer.domElement.addEventListener('pointerup', function (e) { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; down = null; if (mode !== 'parts') return; var id = pick(e); if (id && host._pick) host._pick(id); });
    renderer.domElement.addEventListener('pointermove', function (e) { if (mode !== 'parts' || sel || interacting || e.pointerType === 'touch') return; var id = pick(e); renderer.domElement.style.cursor = id ? 'pointer' : 'grab'; if (id !== hov && host._hov) host._hov(id); });
    renderer.domElement.addEventListener('pointerleave', function () { if (host._hov && !sel) host._hov(null); });
    var visible = true; if (window.IntersectionObserver) new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; }).observe(view);
    // while the followed grain is up at the plates and the hopper, the camera moves in on it, then back out for the purge
    var zk = 0, zT = new L.Vector3(), zO = new L.Vector3(), calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function closeUp(dt) {
      var on = 0, g = null; if (scn === 'pulse' && mode === 'flow' && shot === 'slag' && SL && SL.focus) { g = SL.focus(); on = g && !calm ? 1 : 0; }
      if (!on && zk < 0.001) { zk = 0; return; }
      if (tw || shot !== 'slag') { if (tw) zk = 0; return; }
      zk += (on - zk) * (1 - Math.exp(-dt * 1.5)); if (zk < 0.001) zk = 0;
      var f = frameFor('slag'), d0 = f.p.distanceTo(f.t), d1 = d0 * 0.42, e = zk * zk * (3 - 2 * zk);
      if (g) closeUp.x = (closeUp.x || 0) + (g[0] * 0.62 - (closeUp.x || 0)) * (1 - Math.exp(-dt * 2));
      zT.set((closeUp.x || 0), 3.1, -0.7); zT.sub(f.t).multiplyScalar(e).add(f.t);
      zO.copy(cam.position).sub(ctr.target); var sph = new L.Spherical().setFromVector3(zO), ph0 = Math.acos((f.p.y - f.t.y) / d0); sph.phi = ph0 + (0.9 - ph0) * e; sph.radius = d0 + (d1 - d0) * e; zO.setFromSpherical(sph); ctr.target.copy(zT); cam.position.copy(zT).add(zO);
    }
    function loop(t) {
      requestAnimationFrame(loop); if (!visible) return;
      if (tw) { var f = Math.min(1, (t - tw.s) / tw.ms), e = ease(f); cam.position.lerpVectors(tw.p0, tw.p1, e); ctr.target.lerpVectors(tw.t0, tw.t1, e); if (f >= 1) tw = null; }
      else if (!interacting && t - lastUser > 2500 && !host._paused) { var sw = Math.sin((t - t0) / 5200) * (shot === 'flat' ? 0.04 : 0.1), off = cam.position.clone().sub(ctr.target); off.applyAxisAngle(YA, sw - swPrev); cam.position.copy(ctr.target).add(off); swPrev = sw; }
      var dtl = Math.min(0.1, (t - (loop._t || t)) / 1000 || 0.016), kf = 1 - Math.exp(-dtl * 5);
      closeUp(dtl);
      water.a += (water.to - water.a) * kf; plane.material.opacity = water.a; plane.visible = water.a > 0.01;
      flow3.a += (flow3.to * (flat ? 0 : 1) - flow3.a) * kf; var sk = (mode === 'flow' && pulseOn && SL) ? SL.flowK : 1; var sd = 1 - 0.45 * slag3.a; smat.opacity = flow3.a * (0.25 + 0.75 * sk) * sd; hmat.opacity = smat.opacity; streaks.visible = heads.visible = flow3.a > 0.01;
      var bt = slag3.to > 0.5 ? 0 : (mode === 'flow' && !flat) ? 0.3 : (flow3.to > 0 && (sel === 'c-bed' || sel === 'c-inlet')) ? 0.35 : 1; bedA += (bt - bedA) * kf; face.material.opacity = top.material.opacity = bedA; face.material.transparent = !!BM || bedA < 0.99; top.material.transparent = bedA < 0.99; face.material.depthWrite = !BM && bedA > 0.99; top.material.depthWrite = bedA > 0.99; face.visible = top.visible = bedA > 0.01;
      if (SL) { slag3.a += (slag3.to - slag3.a) * kf; if (Math.abs(slag3.a - slag3.to) < 0.003) slag3.a = slag3.to; pulseA += ((mode === 'flow' && (pulseOn || slag3.to > 0.5) ? 1 : 0) - pulseA) * kf; SL.step(dtl, T.running(), flow3.to > 0.5, pulseOn, slag3.a > 0.01); SL.show(slag3.a, pulseA); var ioP = sel === 'c-feed' || sel === 'c-draw'; SL.io(T.running() ? dtl : 0, ioP || (mode === 'flow' && scn === 'pulse' && slag3.a > 0.3), ioP); }
      if (streaks.visible && T.running() && sk > 0.03) stepStreaks(Math.min(0.05, dtl) * sk); loop._t = t;
      if (plane.visible) paintFlow();
      ctr.enabled = !tw; ctr.update(); renderer.render(scene, cam); if (SL) { SL.place(); SL.ioTags(); }
      if (sel && tagEl.classList.contains('on')) { var a = TAG[sel], v = new L.Vector3(a[0], a[1], a[2]).project(cam); var tw2 = tagEl.offsetWidth || 120; tagEl.style.left = Math.max(10, Math.min(W - tw2 - 10, (v.x + 1) / 2 * W + 14)) + 'px'; tagEl.style.top = Math.max(10, Math.min(H - 40, (1 - v.y) / 2 * H - 14)) + 'px'; }
    }
    // load model
    var bin = atob(gl.textContent.trim()), buf = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    var ld = new L.GLTFLoader(); ld.setMeshoptDecoder(L.MeshoptDecoder);
    function parse3() { ld.parse(buf.buffer, '', function (g) {
      g.scene.traverse(function (o) { if (o.isMesh) { var n = o, nm = ''; while (n && !nm) { if (n.name && COL[n.name] != null) nm = n.name; n = n.parent; } addMesh(o, nm); } });
      root.add(g.scene); g.scene.updateMatrixWorld(true); if (SL) g.scene.traverse(function (o) { var n = o, nm = ''; while (n && !nm) { if (n.name === 'floor_draw') nm = 1; n = n.parent; } if (o.isMesh && nm && !SL._d) { var bx = new L.Box3().setFromObject(o), cc = bx.getCenter(new L.Vector3()); if (cc.z < 0.05) { SL._d = 1; } } });
      Array.prototype.forEach.call(document.querySelectorAll('#cfd-root .fsw'), function (w) { var bs = Array.prototype.slice.call(w.querySelectorAll('button')), ln = w.querySelector('i');
        function mv() { var b = w.querySelector('button.on'); if (b) { ln.style.width = b.offsetWidth + 'px'; ln.style.transform = 'translate(' + b.offsetLeft + 'px,' + (b.offsetTop + b.offsetHeight) + 'px)'; } }
        function facts(k) { var F = D.feeds[k].facts; Array.prototype.forEach.call(document.querySelectorAll('#cfd-root [data-f]'), function (e) { var v = F[e.getAttribute('data-f')]; if (v != null) e.innerHTML = v; }); }
        bs.forEach(function (b) { b.addEventListener('click', function () { bs.forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b ? 'true' : 'false'); }); mv(); facts(b.getAttribute('data-k')); V3.feed(b.getAttribute('data-k')); }); }); mv(); facts(FK); window.addEventListener('resize', mv); setTimeout(mv, 400); });
      host.classList.add('is3d'); resize(); fly('flow', 0); paint(); setWater(true); requestAnimationFrame(loop); done(V3);
    }, function (err) { if (window.console) console.error(err); done(false); }); }
    var mp = document.getElementById('cfd-map'); if (!mp) return parse3(); var mi = new Image(); mi.onload = function () { MAPT = new L.CanvasTexture(mi); MAPT.colorSpace = L.SRGBColorSpace; MAPT.flipY = false; MAPT.anisotropy = 8; parse3(); }; mi.onerror = parse3; mi.src = 'data:image/webp;base64,' + mp.textContent.trim();
  }
  function init() {
    var root = document.getElementById('cfd-root'); if (!root || root._init) return; root._init = 1;
    var D = JSON.parse(document.getElementById('cfd-data').textContent);
    try { charts(D); } catch (e) { if (window.console) console.error(e); }
    try { tank(D); } catch (e) { if (window.console) console.error(e); }
    var host = document.getElementById('cfd-tank'), go2d = function () { try { tv(D); } catch (e) { if (window.console) console.error(e); } };
    var ok3d = false; try { var tc = document.createElement('canvas'); ok3d = !!(window.WebGLRenderingContext && (tc.getContext('webgl2') || tc.getContext('webgl'))); } catch (e) {}
    if (!ok3d || !host || !document.getElementById('cfd-glb')) return go2d();
    host.classList.add('loading3d');
    var start3 = function () { try { t3(D, function (v) { host.classList.remove('loading3d'); if (v) host._v3 = v; go2d(); }); } catch (e) { if (window.console) console.error(e); host.classList.remove('loading3d'); go2d(); } };
    if (window.T3) return start3();
    var sc = document.createElement('script'); sc.src = 'assets/tank3d.js?v=20261226t'; sc.onload = start3;
    sc.onerror = function () { host.classList.remove('loading3d'); go2d(); };
    document.head.appendChild(sc);
  }
  document.addEventListener('olx:unlocked', function () { setTimeout(init, 30); });
  if (document.getElementById('cfd-root')) init();
})();
/* the stone-in-water film on the "what was tested" tab */
(function(){function go(){var c=document.getElementById('bedfilm'),s=document.getElementById('bedfilm-d');if(!c||!s||c._on)return;c._on=1;var D=JSON.parse(s.textContent),b=atob(D.d),n=D.n,nx=D.nx,nz=D.nz,x=c.getContext('2d'),t=document.createElement('canvas');t.width=nx;t.height=nz;var g=t.getContext('2d'),im=g.createImageData(nx,nz),cap=document.getElementById('bedfilm-c'),st=performance.now(),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
function draw(f){var i=Math.floor(f)%n,j=(i+1)%n,a=f-Math.floor(f),A=i*nx*nz,B=j*nx*nz;for(var k=0;k<nx*nz;k++){var r=nz-1-Math.floor(k/nx),q=r*nx+k%nx,v=(b.charCodeAt(A+q)*(1-a)+b.charCodeAt(B+q)*a)/255,o=k*4;im.data[o]=234-v*200;im.data[o+1]=241-v*180;im.data[o+2]=249-v*150;im.data[o+3]=255;}g.putImageData(im,0,0);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(t,0,0,c.width,c.height);var sec=((f+1)%n)*5;cap.textContent=Math.round(sec)+' s: '+(sec<45?'the siphon is running':'the cup is filling again')+'. A slice 1.9 m wide and 1.7 m tall.';}
if(calm){draw(7);return;}(function loop(){if(!c.isConnected)return;if(c.offsetParent)draw(((performance.now()-st)/1000*8/5)%n);requestAnimationFrame(loop);})();}
document.addEventListener('olx:unlocked',function(){setTimeout(go,60);});if(document.getElementById('bedfilm'))go();})();
