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
  function load(src) {
    if (!cache[src]) {
      cache[src] = (function go(tries) {
        return fetch(src + BV15, tries ? { cache: 'reload' } : {}).then(function (r) { if (!r.ok) throw new Error('fetch'); return r.text(); })
          .catch(function (e) { if (tries > 3) { delete cache[src]; throw e; } return new Promise(function (ok) { setTimeout(ok, 700 * (tries + 1)); }).then(function () { return go(tries + 1); }); });
      })(0);
    }
    return cache[src];
  }
  function decrypt(key, src) {
    return load(src).then(function (txt) {
      var raw = unb64(txt.trim());
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, key, raw.slice(12));
    }).then(function (pt) { return new TextDecoder().decode(pt); });
  }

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
    f.addEventListener('load', function () { var q = el.getAttribute('data-view'); if (q) f.contentWindow.postMessage({ olview: q }, '*'); });
    f.srcdoc = html;
    function inFs() { return v.classList.contains('fs') || document.fullscreenElement === v || document.webkitFullscreenElement === v; }
    function setLabel() { btn.textContent = inFs() ? 'Exit full screen' : 'Full screen'; }
    function enter() {
      var rq = v.requestFullscreen || v.webkitRequestFullscreen;
      if (rq) { try { var r = rq.call(v); if (r && r.catch) r.catch(function () { v.classList.add('fs'); setLabel(); }); } catch (e) { v.classList.add('fs'); } }
      else v.classList.add('fs');
      setLabel();
    }
    function leave() {
      v.classList.remove('fs');
      var ex = document.exitFullscreen || document.webkitExitFullscreen;
      if (ex && (document.fullscreenElement || document.webkitFullscreenElement)) { try { ex.call(document); } catch (e) {} }
      setLabel();
    }
    btn.addEventListener('click', function () { if (inFs()) leave(); else enter(); });
    document.addEventListener('fullscreenchange', setLabel);
    document.addEventListener('webkitfullscreenchange', setLabel);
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
        c.innerHTML = '<p class="d3d-wait">Loading the 3D model...</p>';
        decrypt(curKey, c.getAttribute('data-src') || 'assets/x-3d.enc').then(function (h) { c.innerHTML = ''; mountFrame(c, h); })
          .catch(function () { c._done = false; c.innerHTML = '<p class="d3d-wait">Could not load the 3D model. Please try again.</p>'; });
      };
    });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.dtabs button, .dmode button');
    if (!t) return;
    var root = t.closest('.locked'); if (!root) return;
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

  function fill(el, html) {
    var kind = el.getAttribute('data-kind') || 'html';
    if (kind === 'frame') mountFrame(el, html);
    else {
      el.classList.add('open');
      el.innerHTML = html;
      Array.prototype.forEach.call(el.querySelectorAll('script[data-run]'), function (c) { var q = document.createElement('script'); q.textContent = c.textContent; c.remove(); document.body.appendChild(q); });
      Array.prototype.forEach.call(el.querySelectorAll('.reveal'), function (n) { n.classList.add('in'); });
      wire3d(el);
      Array.prototype.forEach.call(el.querySelectorAll('.d3d[data-auto]'), function (c) { if (c._mount) c._mount(); });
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
    if (ui) { ui.btn.disabled = true; ui.btn.textContent = 'Checking...'; ui.err.textContent = ''; }
    deriveKey(pass).then(function (key) {
      curKey = key;
      return Promise.all(blocks.map(function (b) { return decrypt(key, b.getAttribute('data-src')); }));
    }).then(function (htmls) {
      sset(pass);
      blocks.forEach(function (b, i) { fill(b, htmls[i]); });
      addIndicator();
      document.dispatchEvent(new Event('olx:unlocked'));
    }).catch(function (e) {
      sset(null);
      if (!silent && ui) {
        ui.err.textContent = (e && e.message === 'nocrypto') ? 'This browser cannot unlock the detail. Please try a current Chrome, Safari or Firefox.'
          : (e && e.message === 'fetch') ? 'Could not load the detail. Please try again.'
          : 'That is not the password. Try again, or email me to ask.';
      }
    }).then(function () {
      busy = false;
      if (ui) { ui.btn.disabled = false; ui.btn.textContent = 'Unlock'; }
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
