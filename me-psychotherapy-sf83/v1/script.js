/* ME Psychotherapy, Version 1: phone menu, dropdowns, team filter, bio pop-up, a concept contact form and sign-up (nothing is sent). */
(function () {
  var btn = document.querySelector('.menu-toggle'), nav = document.getElementById('main-nav');
  btn.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a') && nav.classList.contains('is-open')) btn.click(); });
  function closeAll(except) {
    document.querySelectorAll('.dd.is-open').forEach(function (d) { if (d !== except) { d.classList.remove('is-open'); d.firstElementChild.setAttribute('aria-expanded', false); } });
  }
  document.querySelectorAll('.dd > button').forEach(function (b) {
    b.addEventListener('click', function () { closeAll(b.parentNode); b.setAttribute('aria-expanded', b.parentNode.classList.toggle('is-open')); });
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.dd')) closeAll(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    closeAll();
    if (nav.classList.contains('is-open')) { btn.click(); btn.focus(); }
  });

  var form = document.querySelector('.signup-form'), note = form.querySelector('.form-note'), keep = note.textContent, field = form.querySelector('input');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = /^\S+@\S+\.\S+$/.test(field.value);
    field.setAttribute('aria-invalid', !ok);
    note.textContent = ok ? note.dataset.thanks : 'Please enter a valid email address.';
    if (!ok) field.focus();
  });
  form.addEventListener('input', function () { note.textContent = keep; field.removeAttribute('aria-invalid'); });

  // contact form: our addition, a concept only, never sends
  var cf = document.getElementById('contact-form'), sent = document.getElementById('send-note');
  cf.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    cf.querySelectorAll('[required]').forEach(function (f) {
      var bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute('aria-invalid', bad);
      document.getElementById(f.id + '-error').hidden = !bad;
      if (bad && ok) { f.focus(); ok = false; }
    });
    sent.textContent = ok ? 'This form is a design concept and does not send messages.' : '';
  });

  // one map for both offices: the map, its title and the directions link follow the chosen address
  var map = document.getElementById('office-map'), dir = document.getElementById('directions'), picks = document.querySelectorAll('.map-pick');
  picks.forEach(function (b) { b.addEventListener('click', function () {
    if (b.getAttribute('aria-pressed') === 'true') return;
    map.src = 'https://www.google.com/maps?q=' + b.dataset.q + '&z=15&output=embed';
    map.title = b.dataset.title;
    dir.href = 'https://www.google.com/maps/search/?api=1&query=' + b.dataset.q;
    dir.setAttribute('aria-label', b.dataset.to);
    picks.forEach(function (o) {
      o.setAttribute('aria-pressed', o === b);
      o.querySelector('.mp-label').textContent = o === b ? 'Shown on map' : 'Show on map';
    });
  }); });

  var pills = document.querySelectorAll('.team-filter button'), groups = document.querySelectorAll('#people [data-group]');
  pills.forEach(function (b) { b.addEventListener('click', function () {
    var f = b.dataset.f;
    pills.forEach(function (i) { i.setAttribute('aria-pressed', i === b); });
    groups.forEach(function (g) {
      var any = false;
      g.querySelectorAll('li').forEach(function (p) { var hit = f === 'all' || p.dataset.g.split(' ').indexOf(f) > -1; p.hidden = !hit; any = any || hit; });
      g.hidden = !any;
    });
    document.querySelector('.group.admin').hidden = f !== 'all';
  }); });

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
