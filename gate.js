/* One password for every locked section on the site.
   The detail is stored encrypted (AES-256-GCM, key from PBKDF2-SHA256). It is decrypted
   in the visitor's browser, and the phrase is remembered for the browser tab only. */
(function () {
  var SALT = '3598214d77d838ac23028e921d1ed057';
  var KEY = 'olx', BV15 = ((document.currentScript || {}).src || '').split('?')[1]; BV15 = BV15 ? '?' + BV15 : '';
  var blocks = Array.prototype.slice.call(document.querySelectorAll('.locked[data-src]'));
  if (!blocks.length) return;

  function norm(s) { return s.trim().toLowerCase().replace(/\s+/g, ' '); }
  function sget() { try { return sessionStorage.getItem(KEY); } catch (e) { return null; } }
  function sset(v) { try { if (v === null) sessionStorage.removeItem(KEY); else sessionStorage.setItem(KEY, v); } catch (e) {} }
  function unhex(h) { var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16); return a; }
  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }

  var keyP = null, cache = {};
  function deriveKey(pass) {
    if (!window.crypto || !crypto.subtle) return Promise.reject(new Error('nocrypto'));
    return crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey'])
      .then(function (km) {
        return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unhex(SALT), iterations: 600000, hash: 'SHA-256' },
          km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      });
  }
  var PARTS = {"assets/x-3d.enc": 2, "assets/x-basin3d.enc": 2, "assets/x-cold3d.enc": 3, "assets/x-oliv.enc": 2};
  function load(src) {
    if (!cache[src]) {
      cache[src] = (function go(tries) {
        var n = PARTS[src] || 0, u = []; for (var i = 1; i <= n; i++) u.push(src.replace('.enc', '-' + i + '.enc')); if (!n) u = [src];
        return Promise.all(u.map(function (x) { return fetch(x + BV15, tries ? { cache: 'reload' } : {}).then(function (r) { if (!r.ok) throw new Error('fetch'); return r.text(); }); })).then(function (a) { return a.join(''); })
          .catch(function (e) { if (tries > 3) { delete cache[src]; throw e; } return new Promise(function (ok) { setTimeout(ok, 700 * (tries + 1)); }).then(function () { return go(tries + 1); }); });
      })(0);
    }
    return cache[src];
  }
  function raw(key, src) {
    return load(src).then(function (txt) {
      var r = unb64(txt.trim());
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: r.slice(0, 12) }, key, r.slice(12));
    });
  }
  function decrypt(key, src) { return raw(key, src).then(function (pt) { return new TextDecoder().decode(pt); }); }

  function mountFrame(el, html) {
    el.classList.add('open');
    var vhtml = '<div class="viewer on"><div class="vbar"><span>' + (el.getAttribute('data-cap') || 'Drag to turn, scroll to zoom, click a part to read about it.') + '</span>' +
      '<span><button type="button" class="vfs">Full screen</button></span></div>' +
      '<iframe title="Interactive model" sandbox="allow-scripts"></iframe></div>';
    var teaser = el.querySelector('.lb-quiet, .lb-3d');
    if (teaser) { teaser.outerHTML = vhtml; el.classList.add('inpage'); } else el.innerHTML = vhtml;
    var v = el.querySelector('.viewer'), f = el.querySelector('iframe'), btn = el.querySelector('.vfs');
    var sc = el.getAttribute('data-scene');
    if (sc) html = html.replace('<head>', '<head><script>window.OLSCENE=' + JSON.stringify(sc) + '</script>');
    f.addEventListener('load', function () { var q = el.getAttribute('data-view'); if (q) f.contentWindow.postMessage({ olview: q }, '*'); tell(); });
    f.srcdoc = html;
    function tell() { if (f.contentWindow) f.contentWindow.postMessage({ olfs: inFs() }, '*'); }
    window.addEventListener('message', function (e) { if (e.source !== f.contentWindow || !e.data || !e.data.olfull) return; if (inFs()) leave(); else enter(); setTimeout(tell, 60); });
    /* Full screen lays the viewer over the whole page. Where the browser can, the page itself also goes full screen (an iPhone cannot).
       Anything around the viewer that moves or clips would trap it, so that is switched off while it is open. */
    function inFs() { return v.classList.contains('fs'); }
    var trap = [], y0 = 0, skb = null, skh = null, ro = null, want = 0;
    function setLabel() { btn.textContent = inFs() ? 'Exit full screen' : 'Full screen'; }
    function hid() { return document.fullscreenElement || document.webkitFullscreenElement; }
    function lay() {
      y0 = window.pageYOffset;
      for (var p = v.parentElement; p && p !== document.documentElement; p = p.parentElement) { trap.push([p, p.getAttribute('style'), getComputedStyle(p).animationName !== 'none']); ['transform', 'filter', 'backdrop-filter', '-webkit-backdrop-filter', 'perspective', 'mask-image', '-webkit-mask-image', 'clip-path', 'animation', 'transition', 'contain'].forEach(function (k) { p.style.setProperty(k, 'none', 'important'); }); p.style.setProperty('will-change', 'auto', 'important'); p.style.setProperty('opacity', '1', 'important'); if (getComputedStyle(p).position !== 'static') p.style.setProperty('z-index', '2147483000', 'important'); }
      document.documentElement.classList.add('olfs'); v.classList.add('fs');
      /* the Skip button sits beside the viewer on the page; it comes along */
      var pn = v.closest('.dpanel'); skb = pn && pn.querySelector('.rd-k'); if (skb) { skh = skb.parentNode; v.appendChild(skb); }
      if (window.ResizeObserver) { ro = new ResizeObserver(function () { if (inFs() && !v.offsetWidth) pass(); }); ro.observe(v); }
      setLabel(); tell();
    }
    function lift() {
      if (ro) { ro.disconnect(); ro = null; }
      v.classList.remove('fs'); document.documentElement.classList.remove('olfs');
      if (skb) { skh.appendChild(skb); skb = null; }
      trap.forEach(function (q) { if (q[1] == null) q[0].removeAttribute('style'); else q[0].setAttribute('style', q[1]); if (q[0].classList.contains('d3d')) { q[0].style.opacity = ''; q[0].style.transition = ''; } if (q[2]) q[0].style.animation = 'none'; }); trap = [];
      window.scrollTo(0, y0); setLabel(); tell();
    }
    /* the page can swap this view for the next one, as at the end of the zoom: full screen moves over to it */
    function pass() {
      lift(); var n = 0;
      (function look() {
        var c = [].slice.call(document.querySelectorAll('.locked .viewer')).filter(function (q) { return q.offsetWidth && q._lay; })[0];
        if (c) return c._lay();
        if (n++ < 40) return setTimeout(look, 100);
        if (hid()) out();
      })();
    }
    function out() { var ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex) try { ex.call(document); } catch (e) {} }
    v._lay = lay;
    function enter() {
      var d = document.documentElement, rq = d.requestFullscreen || d.webkitRequestFullscreen;
      want = 1; lay();
      if (rq) try { var r = rq.call(d); if (r && r.then) r.then(function () { if (!want) out(); }, function () {}); } catch (e) {}
    }
    function leave() { want = 0; lift(); if (hid()) out(); }
    function gone() { if (!hid() && inFs()) lift(); }
    btn.addEventListener('click', function () { if (inFs()) leave(); else enter(); });
    document.addEventListener('fullscreenchange', gone);
    document.addEventListener('webkitfullscreenchange', gone);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && v.classList.contains('fs')) leave(); });
  }

  /* The unlocked design is one block: tabs, and a 2D / 3D switch that shares one space.
     The 3D model is decrypted and started only when the visitor first asks for it,
     because a 3D view started in a hidden tab has no size. */
  var curKey = null;
  function wire3d(el) {
    Array.prototype.forEach.call(el.querySelectorAll('.d3d[data-scene]'), function (c) {
      c._mount = function () {
        if (c._done || !curKey) return; c._done = true;
        c.innerHTML = '<p class="d3d-wait">Loading</p>';
        decrypt(curKey, c.getAttribute('data-src') || 'assets/x-3d.enc').then(function (h) { c.innerHTML = ''; mountFrame(c, h); })
          .catch(function () { c._done = false; c.innerHTML = '<p class="d3d-wait">Could not load the 3D model. Please try again.</p>'; });
      };
    });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.dtabs button, .dmode button');
    if (!t) return;
    var root = t.closest('.vgrp') || t.closest('.locked'); if (!root) return;
    var par = t.parentNode;
    Array.prototype.forEach.call(par.children, function (b) { b.classList.toggle('on', b === t); });
    if (par.classList.contains('dtabs')) {
      var k = t.getAttribute('data-t');
      Array.prototype.forEach.call(root.querySelectorAll('.dpanel'), function (p) { var on = (' ' + p.getAttribute('data-p') + ' ').indexOf(' ' + k + ' ') >= 0; p.classList.toggle('on', on); if (on) { var c3 = p.querySelector('.d3d'); if (c3) { c3.setAttribute('data-view', k); if (c3._mount) c3._mount(); var fr = c3.querySelector('iframe'); if (fr && fr.contentWindow) fr.contentWindow.postMessage({ olview: k }, '*'); } } });
      window.dispatchEvent(new Event('resize'));
    } else {
      var m = t.getAttribute('data-m');
      Array.prototype.forEach.call(root.querySelectorAll('.dview'), function (p) { p.classList.toggle('on', p.getAttribute('data-v') === m); });
      if (m === '3d') { var c = root.querySelector('.d3d'); if (c && c._mount) c._mount(); }
    }
  });

  /* start the 3D of whichever version is on screen; the other one waits until it is picked */
  function auto() { Array.prototype.forEach.call(document.querySelectorAll('.locked .dpanel.on .d3d[data-auto]'), function (c) { if (!c.offsetParent || !c._mount) return; if (!window.IntersectionObserver) return c._mount(); var io = new IntersectionObserver(function (e) { if (e[e.length - 1].isIntersecting) { io.disconnect(); c._mount(); } }, { rootMargin: '-80px' }); io.observe(c); }); }
  document.addEventListener('olver', function () { setTimeout(auto, 0); });
  /* the tour is locked too: it is fetched and opened only when someone presses play */
  function wireVid(el) {
    Array.prototype.forEach.call(el.querySelectorAll('.dvid'), function (d) {
      var b = d.querySelector('button'), was = b.textContent;
      b.addEventListener('click', function () {
        b.disabled = true; b.textContent = 'Loading the tour...';
        raw(curKey, d.getAttribute('data-src')).then(function (buf) {
          var v = document.createElement('video'); v.controls = true; v.playsInline = true; v.setAttribute('aria-label', d.getAttribute('data-label') || 'Tour'); v.src = URL.createObjectURL(new Blob([buf], { type: 'video/mp4' }));
          var st = +d.getAttribute('data-start') || 0; if (st) v.addEventListener('loadedmetadata', function () { v.currentTime = st; }, { once: true }); d.innerHTML = ''; d.appendChild(v); var p = v.play(); if (p && p.catch) p.catch(function () {}); v.focus();
        }).catch(function () { b.disabled = false; b.textContent = was; d.setAttribute('data-err', '1'); });
      });
    });
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.dtabs button, .vb button')) Array.prototype.forEach.call(document.querySelectorAll('.dvid video'), function (v) { if (!v.offsetParent) v.pause(); }); });
  }
  /*tour2*/ function wireTour(el) {
    var sec = el.querySelector('.tr'); if (!sec) return;
    var q = function (c) { return sec.querySelector(c); }, all = function (c) { return Array.prototype.slice.call(sec.querySelectorAll(c)); }, d = q('.tr-v'), ui = q('.tr-ui'), bi = q('.tr-i'), bs = q('.tr-s'), bp = all('.tr-p'), bf = q('.tr-f'), bn = q('.tr-n'), ln = q('.tr-l'), w = q('.tr-w'), tm = q('.tm'), bb = q('.bb'), root = document.documentElement, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    var touch = matchMedia('(pointer:coarse)').matches, small = touch || matchMedia('(max-width:900px)').matches, R = null, au = null, busy = false, ended = false, dg = false, was = false, rot = false, hideT = 0, at = function (n) { return d.getAttribute(n); };
    function views(off) { Array.prototype.forEach.call(el.querySelectorAll('.viewer iframe'), function (f) { if (small) { if (off && f.srcdoc) { f._sd = f.srcdoc; f.srcdoc = ''; } else if (!off && f._sd) { f.srcdoc = f._sd; f._sd = ''; } } else f.style.display = off ? 'none' : ''; }); }
    function clock(t) { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ':' + ('0' + t % 60).slice(-2); }
    // the controls come up when you touch or move, and leave again while it plays
    function lift() { if (R && R.ui) { var b = q('.tr-b'), px = ui.classList.contains('show') && !dg || dg ? b.offsetHeight + (parseFloat(getComputedStyle(b).bottom) || 0) - 14 : 0; if (px !== lift.p) { lift.p = px; R.ui(px); } } }
    function show(keep) { ui.classList.add('show'); lift(); clearTimeout(hideT); if (!keep) hideT = setTimeout(function () { if (R && R.playing() && !dg) hide(); }, isFs() ? 4500 : 3000); }
    function hide() { clearTimeout(hideT); ui.classList.remove('show'); lift(); }
    function lab() { var m = !!(au && au.muted), p = ended ? 'again' : (dg ? was : R && R.playing()) ? 'pause' : 'play'; bs.setAttribute('data-s', m ? 'off' : 'on'); bs.setAttribute('aria-label', m ? 'Unmute' : 'Mute'); bp.forEach(function (b) { b.setAttribute('data-s', p); b.setAttribute('aria-label', { again: 'Watch again', play: 'Play', pause: 'Pause' }[p]); }); bf.setAttribute('aria-label', isFs() ? 'Leave full screen' : 'Full screen'); }
    function bar(t, n) { var k = n ? t / n * 100 : 0; ln.style.setProperty('--k', k.toFixed(2) + '%'); ln.setAttribute('aria-valuenow', Math.round(k)); if (R) { var c = clock(k / 100 * R.total()); if (bb.textContent !== c || !tm._d) { tm._d = 1; bb.textContent = c; tm.textContent = c + ' / ' + clock(R.total()); ln.setAttribute('aria-valuetext', tm.textContent); } } }
    function play() { ended = false; views(true); R.play(); lab(); show(); }
    function rest() { if (!small) views(false); }
    function stop() { if (R) R.pause(); rest(); lab(); show(true); }
    function tog() { if (!R) return; if (R.playing()) stop(); else play(); }
    function skip(n) { if (!R) return; var p = R.playing(); ended = false; R.seek(R.at() + n); bar(R.at(), R.total()); if (p && !R.playing()) play(); lab(); }
    function open() {
      sec.classList.add('open'); lab();
      if (!au) { au = new Audio(); au.preload = 'auto'; au.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; try { var p0 = au.play(); if (p0 && p0.catch) p0.catch(function () {}); } catch (e) {} }
      if (R) { R.seek(0); play(); }
      else if (!busy) {
        busy = true; w.textContent = 'Loading the tour'; views(true); var k = curKey, two = at('data-b') !== at('data-a');
        Promise.all([decrypt(k, at('data-pack')), decrypt(k, at('data-a')), two ? decrypt(k, at('data-b')) : null, raw(k, at('data-snd'))]).then(function (r) {
          var f = document.createElement('iframe'); f.className = 'tl'; f.title = 'Guided tour'; f.allow = 'autoplay'; f.onload = function () {
            var T = f.contentWindow.TOUR; if (!T) return; f.onload = null; au.src = URL.createObjectURL(new Blob([r[3]], { type: 'audio/mp4' })); au.load();
            T.start({ a: r[1], b: r[2] || r[1], audio: au }).then(function () { R = T; busy = false; d.classList.add('on'); bar(0, 1); R.on('time', bar); R.on('end', function () { ended = true; bar(1, 1); rest(); lab(); show(true); }); if (sec.classList.contains('open')) play(); }).catch(fail);
          }; f.srcdoc = r[0]; d.insertBefore(f, ui);
        }).catch(fail);
        if (window.IntersectionObserver) new IntersectionObserver(function (e) { var k = e[e.length - 1].intersectionRatio; if (isFs() || !R) return; if (R.playing() && k < .12) stop(); if (small && !R.playing() && k < .02) views(false); }, { threshold: [0, .02, .12, .5] }).observe(d);
      }
      home();
    }
    function home() { var r = sec.getBoundingClientRect(); window.scrollTo({ top: window.pageYOffset + r.top - 10, behavior: calm ? 'auto' : 'smooth' }); }
    function fail() { busy = false; views(false); var f = d.querySelector('.tl'); if (f) f.remove(); w.textContent = 'The tour did not load. Refresh to try again.'; }
    function shut() { if (isFs()) leave(); stop(); views(false); sec.classList.remove('open'); bi.focus({ preventScroll: true }); }
    // full screen. On a phone it covers the screen and turns sideways by itself; the same button, the X, or Esc brings you back
    var y0 = 0; function isFs() { return sec.classList.contains('fs'); }
    function fit() { if (!isFs()) return; var W = window.innerWidth, H = window.innerHeight, t = parseFloat(getComputedStyle(root).getPropertyValue('--hdr')) || 0, s = sec.style; if (W >= H || !touch) t = Math.min(t, W < H ? t : 0); rot = touch && H > W; if (rot) { s.setProperty('--w', (H - t) + 'px'); s.setProperty('--h', W + 'px'); s.setProperty('--x', W + 'px'); s.setProperty('--y', t + 'px'); s.setProperty('--t', 'rotate(90deg)'); } else { s.setProperty('--w', W + 'px'); s.setProperty('--h', H + 'px'); s.setProperty('--x', '0px'); s.setProperty('--y', '0px'); s.setProperty('--t', 'none'); } }
    function enter() { y0 = window.pageYOffset; root.classList.add('tourfs'); sec.classList.add('fs'); fit(); if (!touch) { var f = sec.requestFullscreen || sec.webkitRequestFullscreen; if (f) try { var p = f.call(sec); if (p && p.catch) p.catch(function () {}); } catch (e) {} } lab(); show(); }
    function leave() { if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document); rot = false; sec.classList.remove('fs'); root.classList.remove('tourfs'); window.scrollTo(0, y0); lab(); show(R && !R.playing()); setTimeout(function () { var r = sec.getBoundingClientRect(); if (r.top < -40 || r.top > window.innerHeight * .5) home(); }, 60); }
    function full() { if (isFs()) leave(); else enter(); }
    window.addEventListener('resize', fit); ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (n) { document.addEventListener(n, function () { if (!touch && isFs() && !(document.fullscreenElement || document.webkitFullscreenElement)) leave(); else fit(); }); });
    bi.addEventListener('click', open); var on = function (b, f) { b.addEventListener('click', function (e) { e.stopPropagation(); f(e); }); };
    on(bn, function () { if (isFs()) leave(); else shut(); }); on(bf, full); on(bs, function () { if (au) { au.muted = !au.muted; lab(); show(); } }); bp.forEach(function (b) { on(b, tog); }); all('.tr-k').forEach(function (b) { on(b, function () { skip(+b.getAttribute('data-k')); show(R && !R.playing()); }); });
    // drag anywhere on the bar: the picture follows, the voice picks up where you let go
    function along(e, n) { var r = n.getBoundingClientRect(); return Math.max(0, Math.min(1, rot ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width)); }
    function to(e) { var t = along(e, ln) * R.total(); R.scrub(t); bar(t, R.total()); }
    ln.addEventListener('pointerdown', function (e) { if (!R || e.button > 0) return; e.preventDefault(); e.stopPropagation(); was = R.playing() || ended; dg = true; ended = false; ui.classList.add('dg'); show(true); try { ln.setPointerCapture(e.pointerId); } catch (x) {} views(true); to(e); lab(); });
    ln.addEventListener('pointermove', function (e) { if (dg) to(e); }); ln.addEventListener('click', function (e) { e.stopPropagation(); });
    function drop() { if (!dg) return; dg = false; ui.classList.remove('dg'); R.seek(R.at()); if (was) play(); else { rest(); show(true); } lab(); } ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { ln.addEventListener(n, drop); });
    // touch: one tap shows or hides the controls, two taps at a side jump ten seconds. mouse: click plays or pauses, double click fills the screen
    var tap = 0, ti = -1, sk = ['l', 'r'].map(function (c) { var e = document.createElement('div'); e.className = 'sk ' + c; e.textContent = c === 'l' ? '\u2212 10 s' : '+ 10 s'; d.appendChild(e); return e; }), tt = 0;
    d.addEventListener('click', function (e) {
      if (!R) return; var n = Date.now(), x = along(e, ui), i = x < .36 ? 0 : x > .64 ? 1 : -1;
      if (!touch) { if (n - tap < 320) { tap = 0; tog(); full(); return; } tap = n; tog(); return; }
      if (n - tap < 340 && i >= 0 && i === ti) { clearTimeout(tt); tap = n; skip(i ? 10 : -10); hide(); sk[i].classList.add('go'); clearTimeout(sk[i]._t); sk[i]._t = setTimeout(function () { sk[i].classList.remove('go'); }, 480); return; }
      tap = n; ti = i; clearTimeout(tt); if (!ui.classList.contains('show')) show(!R.playing()); else tt = setTimeout(hide, i < 0 ? 0 : 260);
    });
    if (!touch) { d.addEventListener('mousemove', function () { if (R) show(!R.playing()); }); d.addEventListener('mouseleave', function () { if (R && R.playing() && !dg) hide(); }); }
    function key(e) { if (!R || !sec.classList.contains('open') || e.metaKey || e.ctrlKey || e.altKey) return; var inside = sec.contains(document.activeElement) || isFs(); if (!inside) return; var k = e.key, n = { ArrowRight: 5, ArrowLeft: -5, l: 10, j: -10, L: 10, J: -10 }[k]; if (n) skip(n); else if (k === 'Escape' && isFs()) leave(); else if (k === 'k' || k === 'K' || (k === ' ' && !(document.activeElement && document.activeElement.tagName === 'BUTTON'))) tog(); else if (k === 'f' || k === 'F') full(); else if (k === 'm' || k === 'M') { au.muted = !au.muted; lab(); } else if (k === 'Home') { R.seek(0); bar(0, 1); } else return; show(!R.playing()); e.preventDefault(); }
    document.addEventListener('keydown', key); lab();
  }
  // the pull-back shot sits right after the 3D and the tour once the page is open
  function moveBig(el) { var t = el.querySelector('.tr'), p = el.querySelector('.ppr'); if (!t || !p) return; p = p.closest('section'); ['#how', '#after', '#stones', '#compare', '#try-it', '.bigw'].forEach(function (q) { var b = document.querySelector(q); if (b) p.parentNode.insertBefore(b, p); }); }
  function rise(el) { var a = el.getAttribute('data-to'), t = a && document.querySelector(a); if (t && !el.contains(t)) t.parentNode.insertBefore(el, t); }
  // the circle grows until it fills the screen, then clears
  function bloom() { var o = document.querySelector('.pw-o'); if (!o || matchMedia('(prefers-reduced-motion:reduce)').matches) return Promise.resolve(); var r = o.getBoundingClientRect(), z = document.createElement('div'), cx = r.left + r.width / 2, cy = r.top + r.height / 2, k = 2.1 * Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) / r.width; z.className = 'pw-z'; z.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.width + 'px'; document.body.appendChild(z); z.getBoundingClientRect(); z.style.transform = 'scale(' + k + ')'; return new Promise(function (ok) { setTimeout(function () { ok(); setTimeout(function () { z.style.opacity = 0; setTimeout(function () { z.remove(); }, 1200); }, 650); }, 980); }); }
  function fill(el, html) {
    var kind = el.getAttribute('data-kind') || 'html';
    if (kind === 'frame') mountFrame(el, html);
    else {
      rise(el); el.classList.add('open');
      el.innerHTML = html;
      Array.prototype.forEach.call(el.querySelectorAll('script[data-run]'), function (c) { var q = document.createElement('script'); q.textContent = c.textContent; c.remove(); document.body.appendChild(q); });
      Array.prototype.forEach.call(el.querySelectorAll('.reveal'), function (n) { n.classList.add('in'); });
      wire3d(el);
      wireVid(el); wireTour(el); moveBig(el); auto();
    }
  }

  function addIndicator() {
    var top = document.querySelector('.top-row');
    if (!top || top.querySelector('.unlocked-tag')) return;
    var s = document.createElement('button');
    s.type = 'button'; s.className = 'unlocked-tag';
    s.innerHTML = '<span class="dot"></span>Detail unlocked &middot; <u>lock</u>';
    s.addEventListener('click', function () { sset(null); location.reload(); });
    top.appendChild(s);
  }

  var busy = false;
  function attempt(raw, silent, ui) {
    var pass = norm(raw);
    if (!pass) { if (ui) ui.err.textContent = 'Please enter the password.'; return; }
    if (busy) return; busy = true;
    if (ui) { ui.btn.disabled = true; ui.btn.firstChild.textContent = 'Checking'; ui.err.textContent = ''; }
    deriveKey(pass).then(function (key) {
      curKey = key;
      return Promise.all(blocks.map(function (b) { return decrypt(key, b.getAttribute('data-src')); }));
    }).then(function (htmls) { return silent ? htmls : bloom().then(function () { return htmls; }); }).then(function (htmls) {
      sset(pass); document.documentElement.classList.add('olx');
      if (!silent && document.activeElement) document.activeElement.blur();
      blocks.forEach(function (b, i) { b.classList.add('olcalm'); fill(b, htmls[i]); });
      if (!silent) setTimeout(function () { var st = document.querySelector('.locked .rds') || document.querySelector('.locked.open'); if (st) window.scrollTo({ top: window.pageYOffset + st.getBoundingClientRect().top - 12, behavior: 'auto' }); }, 60);
      addIndicator();
      document.dispatchEvent(new Event('olx:unlocked'));
    }).catch(function (e) {
      sset(null); document.documentElement.classList.remove('olx');
      if (!silent && ui) {
        ui.err.textContent = (e && e.message === 'nocrypto') ? 'This browser cannot unlock the detail. Please try a current Chrome, Safari or Firefox.'
          : (e && e.message === 'fetch') ? 'Could not load the detail. Please try again.'
          : 'That is not the password. Try again, or email me to ask.';
      }
    }).then(function () {
      busy = false;
      if (ui) { ui.btn.disabled = false; ui.btn.firstChild.textContent = 'Open'; }
    });
  }

  blocks.forEach(function (b) {
    var form = b.querySelector('form'); if (!form) return;
    var ui = { err: b.querySelector('.err'), btn: form.querySelector('button'), pw: form.querySelector('input') };
    form.addEventListener('submit', function (e) { e.preventDefault(); attempt(ui.pw.value, false, ui); });
  });

  var s = sget();
  if (s) attempt(s, true, null);
})();
