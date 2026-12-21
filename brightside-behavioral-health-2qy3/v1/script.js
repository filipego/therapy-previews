/* Brightside Behavioral Health, Version 1: phone menu, dropdowns, team filter, bio pop-up, office map switcher and a
   concept form that never sends anything. */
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
    document.querySelectorAll('.dd.is-open').forEach(function (d) { if (!d.contains(e.target)) { d.classList.remove('is-open'); d.firstChild.setAttribute('aria-expanded', false); } });
  });

  var tf = document.querySelector('.team-filter');
  var tbs = tf.querySelectorAll('button'), people = document.querySelectorAll('#people li[data-g]'), st = tf.querySelector('.tf-status');
  tbs.forEach(function (b) { b.addEventListener('click', function () {
    var f = b.dataset.f, n = 0;
    tbs.forEach(function (i) { i.setAttribute('aria-pressed', i === b); });
    people.forEach(function (p) { var hit = f === 'all' || p.dataset.g.split(' ').indexOf(f) > -1; p.hidden = !hit; if (hit) n++; });
    st.textContent = f === 'all' ? '' : 'Showing ' + n + ' of ' + people.length + '.';
  }); });

  var dlg = document.getElementById('bio'), last = null;
  people.forEach(function (p) {
    p.querySelector('.p-open').addEventListener('click', function () {
      var t = p.querySelector('template'); last = this;
      dlg.querySelector('#bio-name').textContent = p.querySelector('.p-name').textContent;
      dlg.querySelector('.bio-cred').textContent = t.dataset.role;
      var ph = dlg.querySelector('.bio-photo'); ph.innerHTML = '';
      var img = new Image(); img.src = t.dataset.photo; img.alt = ''; ph.appendChild(img);
      var body = dlg.querySelector('.bio-body'); body.innerHTML = ''; body.appendChild(t.content.cloneNode(true));
      dlg.showModal(); dlg.scrollTop = 0;
    });
  });
  dlg.querySelector('.bio-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { if (last) last.focus(); });

  var map = document.getElementById('office-map'), picks = document.querySelectorAll('.map-pick');
  picks.forEach(function (b) { b.addEventListener('click', function () {
    if (b.getAttribute('aria-pressed') === 'true') return;
    map.src = b.dataset.src; map.title = b.dataset.title;
    picks.forEach(function (o) {
      o.setAttribute('aria-pressed', o === b);
      o.querySelector('.mp-label').textContent = o === b ? 'Shown on map' : 'Show on map';
    });
  }); });

  var form = document.querySelector('.concept-form'), note = form.querySelector('.form-note');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    form.querySelectorAll('[required]').forEach(function (f) {
      var bad = f.type === 'checkbox' ? !f.checked : !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute('aria-invalid', bad);
      if (bad && ok) { f.focus(); ok = false; }
    });
    note.textContent = ok ? 'Thanks. This form is a design concept, so nothing was sent.' : 'Please fill in the highlighted fields.';
  });
  form.addEventListener('input', function () { note.textContent = ''; });
})();
