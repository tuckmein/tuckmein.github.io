// Page motion and behaviour: the night sky, parallax, scroll reveals, the expanding "try a level" panel,
// the language choice and the mail forms.
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nav = document.querySelector('.nav');
  var hero = document.querySelector('.hero');
  var heroCopy = document.querySelector('.hero-copy');
  var layers = Array.prototype.slice.call(document.querySelectorAll('[data-depth]'));
  var dene = document.querySelector('.dene');
  var panel = document.querySelector('.dene-panel');
  var phone = document.querySelector('.phone');
  var lightSections = Array.prototype.slice.call(document.querySelectorAll('[data-light]'));

  /* ---------- Language: remember the visitor's choice ---------- */
  document.querySelectorAll('[data-lang]').forEach(function (a) {
    a.addEventListener('click', function () { try { localStorage.setItem('tmi-lang', a.getAttribute('data-lang')); } catch (e) { /* this visit only */ } });
  });

  /* ---------- Stars: twinkling at their own pace, now and then a shooting star ---------- */
  function sky(canvas, count) {
    if (!canvas) return;
    var c = canvas.getContext('2d'), stars = [], shoot = null, w = 0, h = 0, dpr = 1, nextShoot = 2500;
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2); w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      stars = [];
      var n = Math.round(count * Math.min(1, w / 1440) + 20);
      for (var i = 0; i < n; i++) stars.push({ x: Math.random() * w, y: Math.random() * h * 0.78, r: Math.random() * 1.6 + 0.4, p: Math.random() * 6.28, s: 0.6 + Math.random() * 1.8, star: Math.random() < 0.12 });
    }
    size(); window.addEventListener('resize', size);
    function draw(t) {
      requestAnimationFrame(draw);
      if (canvas.getBoundingClientRect().bottom < 0) return;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i], a = reduce ? 0.8 : 0.45 + 0.55 * Math.abs(Math.sin(t / 1000 * s.s * 0.6 + s.p));
        c.fillStyle = 'rgba(255,241,201,' + a + ')';
        if (s.star) {
          var r = s.r * 2.6; c.beginPath();
          for (var k = 0; k < 8; k++) { var ang = -Math.PI / 2 + k * Math.PI / 4, len = k % 2 ? r * 0.38 : r; c.lineTo(s.x + Math.cos(ang) * len, s.y + Math.sin(ang) * len); }
          c.fill();
        } else { c.beginPath(); c.arc(s.x, s.y, s.r, 0, 6.29); c.fill(); }
      }
      if (!reduce) {
        if (!shoot && t > nextShoot) { shoot = { x: Math.random() * w * 0.6 + w * 0.2, y: Math.random() * h * 0.3, t: t }; nextShoot = t + 6000 + Math.random() * 6000; }
        if (shoot) {
          var k2 = (t - shoot.t) / 900;
          if (k2 > 1) shoot = null;
          else {
            var x = shoot.x + k2 * 260, y = shoot.y + k2 * 110, g = c.createLinearGradient(x, y, x - 120, y - 50);
            g.addColorStop(0, 'rgba(255,245,215,' + (1 - k2) + ')'); g.addColorStop(1, 'rgba(255,245,215,0)');
            c.strokeStyle = g; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 120, y - 50); c.stroke();
          }
        }
      }
    }
    requestAnimationFrame(draw);
  }
  sky(document.querySelector('.hero .stars'), 140);
  sky(document.querySelector('.dene-stars'), 70);

  /* ---------- Mouse parallax on the hero (three depths, at most 12 px) ---------- */
  var mx = 0, my = 0, tx = 0, ty = 0;
  if (hero && !reduce) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5;
    });
    hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; });
  }

  /* ---------- Scroll ---------- */
  var scrollY = 0, ticking = false;
  function onScroll() { scrollY = window.scrollY; if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  function update() {
    ticking = false;
    var vh = window.innerHeight;
    // Nav: transparent on the sky, frosted after it, light on cream sections.
    if (nav) {
      nav.classList.toggle('is-solid', scrollY > 40);
      var light = false;
      lightSections.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top < 60 && r.bottom > 60) light = true; });
      nav.classList.toggle('is-light', light);
    }
    // Hero: the copy drifts up and fades while the cream sheet slides over it.
    if (hero && !reduce) {
      var p = Math.min(1, scrollY / (vh * 0.9));
      if (heroCopy) { heroCopy.style.transform = 'translateY(' + (-p * 120) + 'px) scale(' + (1 - p * 0.06) + ')'; heroCopy.style.opacity = String(1 - p * 1.1); }
      hero.style.setProperty('--sp', p);
    }
    // The "try a level" panel grows from a card to the whole screen, then the phone settles.
    if (dene && panel) {
      var r = dene.getBoundingClientRect(), total = dene.offsetHeight - vh;
      var q = Math.max(0, Math.min(1, -r.top / (total * 0.55)));
      var e = reduce ? 1 : 1 - Math.pow(1 - q, 3);
      var maxX = Math.max(20, (window.innerWidth - Math.min(1120, window.innerWidth - 40)) / 2);
      panel.style.setProperty('--ix', ((1 - e) * maxX) + 'px');
      panel.style.setProperty('--iy', ((1 - e) * vh * 0.1) + 'px');
      panel.style.setProperty('--r', ((1 - e) * 48) + 'px');
      if (phone) phone.style.setProperty('--ps', String(0.9 + 0.1 * e));
      panel.style.setProperty('--hy', ((1 - e) * 24) + 'px');
    }
  }
  function loop() {
    requestAnimationFrame(loop);
    if (reduce || !layers.length) return;
    mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
    var sp = parseFloat(hero ? hero.style.getPropertyValue('--sp') || 0 : 0);
    layers.forEach(function (l) {
      var d = parseFloat(l.getAttribute('data-depth'));
      l.style.transform = 'translate3d(' + (mx * d * 24) + 'px,' + (my * d * 16 + sp * d * 140) + 'px,0)';
    });
  }
  requestAnimationFrame(loop);
  update();

  /* ---------- Reveal on scroll, children one after another ---------- */
  document.querySelectorAll('[data-stagger]').forEach(function (g) {
    Array.prototype.forEach.call(g.children, function (c, i) { if (!c.hasAttribute('data-reveal')) c.setAttribute('data-reveal', g.getAttribute('data-stagger') || ''); c.style.setProperty('--i', i); });
  });
  var items = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.01 });
    items.forEach(function (el) { io.observe(el); });
  } else items.forEach(function (el) { el.classList.add('in'); });

  /* ---------- Book cards lean toward the mouse ---------- */
  if (!reduce) document.querySelectorAll('.book-card').forEach(function (card) {
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = 'perspective(900px) rotateY(' + x * 6 + 'deg) rotateX(' + -y * 6 + 'deg) translateY(-4px)';
    });
    card.addEventListener('pointerleave', function () { card.style.transform = ''; });
  });

  /* ---------- Table of contents follows the reading ---------- */
  var toc = document.querySelectorAll('.toc a');
  if (toc.length && 'IntersectionObserver' in window) {
    var map = {};
    toc.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var tio = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { toc.forEach(function (a) { a.classList.remove('is-on'); }); if (map[x.target.id]) map[x.target.id].classList.add('is-on'); } });
    }, { rootMargin: '-20% 0px -70% 0px' });
    document.querySelectorAll('.doc h2[id]').forEach(function (h) { tio.observe(h); });
  }

  /* ---------- Forms: open the visitor's mail app with everything filled in ---------- */
  var toast = document.querySelector('.toast');
  function say(text) { if (!toast) return; toast.textContent = text; toast.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(function () { toast.classList.remove('show'); }, 3600); }
  document.querySelectorAll('.chips').forEach(function (g) {
    g.addEventListener('click', function (e) {
      var b = e.target.closest('.chip-option'); if (!b) return;
      g.querySelectorAll('.chip-option').forEach(function (x) { x.classList.remove('is-on'); x.setAttribute('aria-pressed', 'false'); });
      b.classList.add('is-on'); b.setAttribute('aria-pressed', 'true');
    });
  });
  document.querySelectorAll('form[data-mail]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true, msg = f.getAttribute('data-bad');
      f.querySelectorAll('[required]').forEach(function (inp) {
        var fld = inp.closest('.field') || inp.closest('.check'), bad = inp.type === 'checkbox' ? !inp.checked : !inp.value.trim();
        if (inp.type === 'email' && inp.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inp.value)) bad = true;
        if (fld) fld.classList.toggle('bad', bad);
        if (bad) ok = false;
      });
      if (!ok) { say(msg); if (window.TMIAudio) window.TMIAudio.play('error'); return; }
      var lines = [], subject = f.getAttribute('data-subject');
      var chip = f.querySelector('.chip-option.is-on');
      if (chip) subject += ' · ' + chip.textContent.trim();
      f.querySelectorAll('[data-line]').forEach(function (inp) { if (inp.value.trim()) lines.push(inp.getAttribute('data-line') + ': ' + inp.value.trim()); });
      var body = f.querySelector('textarea');
      var text = lines.join('\n') + (body && body.value.trim() ? '\n\n' + body.value.trim() : '');
      window.location.href = 'mailto:tuckmeinpuzzle@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
      say(f.getAttribute('data-sent'));
      if (window.TMIAudio) window.TMIAudio.play('reward');
    });
  });
})();
