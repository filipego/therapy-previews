/* Everlasting Wellness, Version 2: phone menu, slideshow, team filters with name search, bio pop-up, one map that follows
   the chosen address, concept forms (nothing is sent). */
(function () {
  var btn = document.querySelector('.menu-toggle'), nav = document.getElementById('main-nav');
  btn.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a') && nav.classList.contains('is-open')) btn.click(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (nav.classList.contains('is-open')) { btn.click(); btn.focus(); }
    else if (document.activeElement && document.activeElement.closest('.dd')) document.activeElement.blur();
  });

  // slideshow: no controls, fades on its own; stays on slide 1 with reduced motion, stops in a background tab
  var show = document.querySelector('.slides');
  if (show && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var slides = show.querySelectorAll('.slide'), cur = 0, timer = null;
    var every = parseFloat(getComputedStyle(show).getPropertyValue('--slide-every')) || 6000;
    var next = function () {
      slides[cur].classList.remove('is-on'); slides[cur].setAttribute('aria-hidden', 'true');
      cur = (cur + 1) % slides.length;
      slides[cur].classList.add('is-on'); slides[cur].removeAttribute('aria-hidden');
    };
    var run = function () { clearInterval(timer); if (!document.hidden) timer = setInterval(next, every); };
    document.addEventListener('visibilitychange', run);
    window.addEventListener('load', function () { slides.forEach(function (s) { s.querySelector('img').loading = 'eager'; }); });
    run();
  }

  // team: with "All" and no search the first 15 show until "Show all"; every other filter shows every match
  var pills = document.querySelectorAll('.choices button'), people = document.querySelectorAll('#people li'),
      search = document.getElementById('p-search'), more = document.querySelector('.show-all'), none = document.querySelector('.none'),
      filter = 'all', expanded = false;
  function fold(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function apply() {
    var q = fold(search.value.trim()), short = filter === 'all' && !q && !expanded, total = 0;
    people.forEach(function (p) {
      var hit = (filter === 'all' || p.dataset.g.split(' ').indexOf(filter) > -1) && fold(p.querySelector('.p-name').textContent).indexOf(q) > -1;
      if (short && p.hasAttribute('data-later')) hit = false;
      p.hidden = !hit; if (hit) total++;
    });
    more.hidden = !short; none.hidden = total > 0;
  }
  pills.forEach(function (b) { b.addEventListener('click', function () {
    filter = b.dataset.f;
    pills.forEach(function (i) { i.setAttribute('aria-pressed', i === b); });
    apply();
  }); });
  search.addEventListener('input', apply);
  document.getElementById('show-all').addEventListener('click', function () {
    var first = document.querySelector('#people li[data-later]');
    expanded = true; apply();
    if (first) first.querySelector('button').focus({ preventScroll: true });
  });
  apply();

  var dlg = document.getElementById('bio'), last = null;
  function open(card, from) {
    var t = card.querySelector('template'); last = from;
    dlg.querySelector('#bio-name').textContent = card.querySelector('.p-name').textContent;
    var sub = dlg.querySelector('.bio-cred'), tmp = document.createElement('div');
    tmp.innerHTML = t.dataset.sub; sub.replaceChildren.apply(sub, Array.from(tmp.childNodes));
    var ph = dlg.querySelector('.bio-photo'); ph.innerHTML = '';
    var img = new Image(); img.src = t.dataset.photo; img.alt = ''; ph.appendChild(img);
    var body = dlg.querySelector('.bio-body'); body.innerHTML = ''; body.appendChild(t.content.cloneNode(true));
    dlg.showModal(); dlg.scrollTop = 0;
  }
  people.forEach(function (p) { p.querySelector('.p-open').addEventListener('click', function () { open(p, this); }); });
  document.getElementById('am-more').addEventListener('click', function () {
    open(document.querySelector('.p-open[data-id="' + this.dataset.open + '"]').parentNode, this);
  });
  dlg.querySelector('.bio-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { if (last) last.focus({ preventScroll: true }); });

  // one map for every office: the map, its title and the directions link follow the chosen address
  var map = document.getElementById('office-map'), dir = document.getElementById('directions'), picks = document.querySelectorAll('.map-pick');
  picks.forEach(function (b) { b.addEventListener('click', function () {
    if (b.getAttribute('aria-pressed') === 'true') return;
    map.src = 'https://www.google.com/maps?q=' + b.dataset.q + '&z=15&output=embed';
    map.title = b.dataset.title;
    dir.href = 'https://www.google.com/maps/search/?api=1&query=' + b.dataset.q;
    dir.setAttribute('aria-label', b.dataset.to);
    var box = map.parentNode.getBoundingClientRect();
    if (box.top < 0 || box.bottom > window.innerHeight)
      map.parentNode.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    picks.forEach(function (o) {
      var on = o === b, text = on ? 'Shown on map' : 'Show on map';
      o.setAttribute('aria-pressed', on);
      o.querySelector('.mp-label').textContent = text;
      o.setAttribute('aria-label', o.getAttribute('aria-label').replace(/^[^,]+/, text));
    });
  }); });

  // concept forms: nothing is sent
  function invalid(f) { return f.type === 'checkbox' ? !f.checked : !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value)); }
  [['.contact-form', '.send-note', 'This form is a design concept and does not send messages.', 'Please fill in the highlighted fields.'],
   ['.signup', '.form-note', 'This form is a design concept, so nothing was sent.', 'Please enter a valid email address.']].forEach(function (c) {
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
