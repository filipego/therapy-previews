/* New York Psychological Practice PC, Version 1: phone menu, dropdowns, pill switchers, calm hero slider with pause,
   and concept forms (they never send anything). */
(function () {
  var btn = document.querySelector('.menu-toggle'), nav = document.getElementById('main-nav');
  btn.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a') && nav.classList.contains('is-open')) btn.click(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { btn.click(); btn.focus(); } });
  document.querySelectorAll('.dd > button').forEach(function (b) {
    b.addEventListener('click', function () {
      var dd = b.parentNode, o = dd.classList.toggle('is-open'); b.setAttribute('aria-expanded', o);
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.dd')) document.querySelectorAll('.dd.is-open').forEach(function (d) { d.classList.remove('is-open'); });
  });

  document.querySelectorAll('.chooser').forEach(function (c) {
    var bs = c.querySelectorAll('.choices button');
    bs.forEach(function (b) { b.addEventListener('click', function () {
      bs.forEach(function (i) { i.setAttribute('aria-pressed', i === b); document.getElementById(i.getAttribute('aria-controls')).hidden = i !== b; });
    }); });
  });

  document.querySelectorAll('.concept-form').forEach(function (form) {
    var note = form.querySelector('.form-note'), keep = note.textContent;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      form.querySelectorAll('[required]').forEach(function (f) {
        var bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
        f.setAttribute('aria-invalid', bad);
        if (bad && ok) { f.focus(); ok = false; }
      });
      note.textContent = ok ? 'Thanks. This form is a design concept, so nothing was sent.' : 'Please fill in the highlighted fields.';
    });
    form.addEventListener('input', function () { note.textContent = keep; });
  });

  // hero: the four messages and their photos change together every 7 seconds, no controls (owner). The old message fades
  // out before the new one fades in, so text never overlaps. Stops in a background tab; reduced motion stays on slide 1.
  var titles = document.querySelectorAll('.slide-title'), slides = document.querySelectorAll('.hero-photo .slide');
  var cur = 0, timer = null;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function show(n) {
    [titles[cur], slides[cur]].forEach(function (el) { el.classList.remove('is-on'); el.setAttribute('aria-hidden', 'true'); });
    cur = (n + slides.length) % slides.length;
    slides[cur].querySelector('img').loading = 'eager';
    [titles[cur], slides[cur]].forEach(function (el) { el.classList.add('is-on'); el.removeAttribute('aria-hidden'); });
  }
  function run() {
    clearInterval(timer); timer = null;
    if (calm.matches) { if (cur) show(0); return; }
    if (!document.hidden) timer = setInterval(function () { show(cur + 1); }, 7000);
  }
  document.addEventListener('visibilitychange', run);
  calm.addEventListener('change', run);
  window.addEventListener('load', function () { slides.forEach(function (s) { s.querySelector('img').loading = 'eager'; }); });
  run();

  // team filter: All first; one pill per credential group from their team page
  var tf = document.querySelector('.team-filter');
  if (tf) {
    var tbs = tf.querySelectorAll('button'), people = document.querySelectorAll('#people li'), st = tf.querySelector('.tf-status');
    tbs.forEach(function (b) { b.addEventListener('click', function () {
      var f = b.dataset.f, n = 0;
      tbs.forEach(function (i) { i.setAttribute('aria-pressed', i === b); });
      people.forEach(function (p) { var hit = f === 'all' || p.dataset.g === f; p.hidden = !hit; if (hit) n++; });
      var more = document.querySelector('.people-more'); more.hidden = !more.querySelector('li:not([hidden])');
      st.textContent = f === 'all' ? '' : 'Showing ' + n + ' of ' + people.length + '.';
    }); });
  }

  // bio pop-up: photo, name, credentials and their full bio from the card's template; Esc, backdrop and Close shut it
  var dlg = document.getElementById('bio'), last = null;
  document.querySelectorAll('#people li').forEach(function (p) {
    p.querySelector('.p-open').addEventListener('click', function () {
      var t = p.querySelector('template'); last = this;
      dlg.querySelector('#bio-name').textContent = p.querySelector('.p-name').textContent;
      dlg.querySelector('.bio-cred').textContent = t.dataset.role;
      var ph = dlg.querySelector('.bio-photo'); ph.innerHTML = '';
      dlg.querySelector('.bio-top').classList.toggle('no-photo', !t.dataset.photo);
      if (t.dataset.photo) { var img = new Image(); img.src = t.dataset.photo; img.alt = ''; img.width = 240; img.height = 240; ph.appendChild(img); }
      var body = dlg.querySelector('.bio-body'); body.innerHTML = ''; body.appendChild(t.content.cloneNode(true));
      dlg.showModal(); dlg.scrollTop = 0;
    });
  });
  dlg.querySelector('.bio-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { if (last) last.focus(); });
})();
