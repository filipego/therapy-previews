/* A Better Tomorrow, Version 2: phone menu, slideshow, team filters and name search, bio pop-up, one map that follows the
   chosen address, a concept contact form (nothing is sent). */
(function () {
  var btn = document.querySelector('.menu-toggle'), nav = document.getElementById('main-nav');
  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  btn.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); btn.focus(); }
  });

  // slideshow: no controls, fades on its own; stays on slide 1 with reduced motion, stops in a background tab
  var show = document.querySelector('.slides');
  if (show && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var slides = show.querySelectorAll('.slide'), cur = 0, timer = null;
    var next = function () {
      slides[cur].classList.remove('is-on'); slides[cur].setAttribute('aria-hidden', 'true');
      cur = (cur + 1) % slides.length;
      slides[cur].classList.add('is-on'); slides[cur].removeAttribute('aria-hidden');
    };
    var run = function () { clearInterval(timer); if (!document.hidden) timer = setInterval(next, 6000); };
    document.addEventListener('visibilitychange', run);
    window.addEventListener('load', function () { slides.forEach(function (s) { s.querySelector('img').loading = 'eager'; }); });
    run();
  }

  // team: filter pills, name search, "show all"
  var pills = document.querySelectorAll('.choices button'), search = document.getElementById('p-search'),
      groups = document.querySelectorAll('#people [data-group]'), more = document.getElementById('show-all'),
      none = document.querySelector('.no-match'), filter = 'all', expanded = false;
  function fold(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  // at the start the team fills whole rows: two rows of five on wide screens, otherwise 12 (4, 3 or 2 across)
  var wide = window.matchMedia('(min-width: 1200px)');
  function mark() {
    document.querySelectorAll('#people [data-group=all] li[data-n]').forEach(function (p, i) { p.toggleAttribute('data-later', i >= (wide.matches ? 10 : 12)); });
  }
  mark();
  wide.addEventListener('change', function () { mark(); apply(); });
  function apply() {
    var q = fold(search.value.trim()), short = filter === 'all' && !q && !expanded, total = 0;
    groups.forEach(function (g) {
      var any = 0;
      g.querySelectorAll('li[data-n]').forEach(function (p) {
        var hit = (filter === 'all' || p.dataset.g.split(' ').indexOf(filter) > -1) && fold(p.dataset.n).indexOf(q) > -1;
        if (short && p.hasAttribute('data-later')) hit = false;
        p.hidden = !hit; if (hit) any++;
      });
      g.hidden = !any; total += any;
    });
    more.parentNode.hidden = !short;
    none.hidden = !!total;
  }
  apply();
  pills.forEach(function (b) { b.addEventListener('click', function () {
    filter = b.dataset.f;
    pills.forEach(function (i) { i.setAttribute('aria-pressed', i === b); });
    apply();
  }); });
  search.addEventListener('input', apply);
  more.addEventListener('click', function () {
    var first = document.querySelector('#people li[data-later]');
    expanded = true; apply();
    if (first) first.querySelector('button').focus({ preventScroll: true });
  });

  var dlg = document.getElementById('bio'), last = null;
  document.querySelectorAll('#people li[data-n]').forEach(function (p) {
    p.querySelector('.p-open').addEventListener('click', function () {
      var t = p.querySelector('template'); last = this;
      dlg.querySelector('#bio-name').textContent = p.dataset.n;
      dlg.querySelector('.bio-cred').textContent = t.dataset.role;
      var st = dlg.querySelector('.bio-status'); st.textContent = t.dataset.status; st.hidden = !t.dataset.status;
      var ph = dlg.querySelector('.bio-photo'); ph.innerHTML = '';
      ph.classList.toggle('p-none', !t.dataset.photo);
      var img = new Image(); img.src = t.dataset.photo || 'assets/lotus.png'; img.alt = ''; ph.appendChild(img);
      var body = dlg.querySelector('.bio-body'); body.innerHTML = ''; body.appendChild(t.content.cloneNode(true));
      dlg.showModal(); dlg.scrollTop = 0;
    });
  });
  dlg.querySelector('.bio-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { if (last) last.focus(); });

  // one map for every office: the map, its title and the directions link follow the chosen address
  var map = document.getElementById('office-map'), dir = document.getElementById('directions'), picks = document.querySelectorAll('.map-pick');
  picks.forEach(function (b) { b.addEventListener('click', function () {
    if (b.getAttribute('aria-pressed') === 'true') return;
    map.src = 'https://www.google.com/maps?q=' + b.dataset.q + '&z=15&output=embed';
    var box = map.parentNode.getBoundingClientRect();
    if (box.top < 0 || box.bottom > window.innerHeight)
      map.parentNode.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    map.title = b.dataset.title;
    dir.href = 'https://www.google.com/maps/search/?api=1&query=' + b.dataset.q;
    dir.setAttribute('aria-label', b.dataset.to);
    picks.forEach(function (o) {
      var on = o === b, text = on ? 'Shown on map' : 'Show on map';
      o.setAttribute('aria-pressed', on);
      o.querySelector('.mp-label').textContent = text;
      o.setAttribute('aria-label', o.getAttribute('aria-label').replace(/^[^,]+/, text));
    });
  }); });

  // concept form: nothing is sent
  var cf = document.getElementById('contact-form'), sent = document.getElementById('send-note');
  cf.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    cf.querySelectorAll('[required]').forEach(function (f) {
      var bad = f.type === 'checkbox' ? !f.checked : !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute('aria-invalid', bad);
      document.getElementById(f.id + '-error').hidden = !bad;
      if (bad && ok) { f.focus(); ok = false; }
    });
    sent.textContent = ok ? 'This form is a design concept and does not send messages.' : '';
  });
})();
