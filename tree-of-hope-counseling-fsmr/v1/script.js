/* Tree of Hope Counseling, Version 1: phone menu, provider filters and name search, bio pop-up, concept forms (nothing is sent). */
(function () {
  var btn = document.querySelector('.menu-toggle'), nav = document.getElementById('main-nav');
  btn.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a') && nav.classList.contains('is-open')) btn.click(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { btn.click(); btn.focus(); } });

  // providers: with "All" and no search, the leadership team and the first 10 affiliates show until "Show all"
  var pills = document.querySelectorAll('.choices button'), search = document.getElementById('p-search'),
      groups = document.querySelectorAll('#people .group'), more = document.querySelector('.more'), none = document.querySelector('.none'),
      filter = 'all', all = false,
      narrow = matchMedia('(min-width: 621px) and (max-width: 899px)');   // three per row: 9 affiliates fill whole rows
  function limit() { return narrow.matches ? 9 : 10; }
  function fold(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function show() {
    var q = fold(search.value.trim()), short = filter === 'all' && !q && !all, total = 0;
    groups.forEach(function (g) {
      var shown = 0;
      g.querySelectorAll('li').forEach(function (li, i) {
        var hit = (filter === 'all' || li.dataset.g.split(' ').indexOf(filter) > -1) && fold(li.querySelector('.p-name').textContent).indexOf(q) > -1;
        if (short && (g.dataset.group === 'int' || (g.dataset.group === 'aff' && i >= limit()))) hit = false;
        li.hidden = !hit; if (hit) shown++;
      });
      g.hidden = !shown; total += shown;
    });
    more.hidden = !short; none.hidden = !!total;
  }
  pills.forEach(function (b) { b.addEventListener('click', function () {
    filter = b.dataset.f;
    pills.forEach(function (i) { i.setAttribute('aria-pressed', i === b); });
    show();
  }); });
  search.addEventListener('input', show);
  search.addEventListener('pointerdown', function () { search.classList.add('by-mouse'); });   // the focus ring is for keyboard users
  search.addEventListener('blur', function () { search.classList.remove('by-mouse'); });
  document.getElementById('show-all').addEventListener('click', function () {
    var next = document.querySelectorAll('[data-group="aff"] li')[limit()];
    all = true; show();
    next.querySelector('button').focus({ preventScroll: true });
  });
  narrow.addEventListener('change', show);
  show();

  var dlg = document.getElementById('bio'), last = null;
  document.querySelectorAll('#people li').forEach(function (p) {
    p.querySelector('.p-open').addEventListener('click', function () {
      var t = p.querySelector('template'); last = this;
      dlg.querySelector('#bio-name').textContent = p.querySelector('.p-name').textContent;
      dlg.querySelector('.bio-cred').textContent = t.dataset.cred;
      var ph = dlg.querySelector('.bio-photo'); ph.innerHTML = '';
      var img = new Image(); img.src = t.dataset.photo; img.alt = ''; ph.appendChild(img);
      var body = dlg.querySelector('.bio-body'); body.innerHTML = ''; body.appendChild(t.content.cloneNode(true));
      dlg.showModal(); dlg.scrollTop = 0;
    });
  });
  dlg.querySelector('.bio-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { if (last) last.focus(); });

  function invalid(f) { return f.type === 'checkbox' ? !f.checked : !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value)); }
  [['.contact-form', '.send-note', 'This form is a design concept and does not send messages.', 'Please fill in the highlighted fields.'],
   ['.signup-form', '.form-note', 'Thanks. This form is a design concept, so nothing was sent.', 'Please enter a valid email address and check the box.']].forEach(function (c) {
    var form = document.querySelector(c[0]), note = form.querySelector(c[1]);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      form.querySelectorAll('[required]').forEach(function (f) {
        var bad = invalid(f); f.setAttribute('aria-invalid', bad);
        if (bad && ok) { f.focus(); ok = false; }
      });
      note.textContent = ok ? c[2] : c[3];
    });
    form.addEventListener('input', function (e) { note.textContent = ''; e.target.removeAttribute('aria-invalid'); });
  });
})();
