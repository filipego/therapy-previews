/* Enlightened Interventions, Version 2: phone menu, dropdowns, slideshow, team filter, bio pop-up, one map that follows the
   chosen address, a concept contact form and sign-up (nothing is sent). */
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

  // team: filter pills, "show all", bio pop-up
  var pills = document.querySelectorAll('.team-filter button'), groups = document.querySelectorAll('#people [data-group]');
  var more = document.getElementById('show-all'), filter = 'all', expanded = false;
  function apply() {
    var short = filter === 'all' && !expanded;
    groups.forEach(function (g) {
      var any = false;
      g.querySelectorAll('li').forEach(function (p) {
        var hit = filter === 'all' || p.dataset.g.split(' ').indexOf(filter) > -1;
        if (short && (p.hasAttribute('data-later') || /body|spirit|yoga/.test(g.dataset.group))) hit = false;
        p.hidden = !hit; any = any || hit;
      });
      g.hidden = !any;
    });
    more.parentNode.hidden = !short;
    document.getElementById('people').classList.toggle('short', short);   // five across shows two full Mind rows (styles.css)
  }
  apply();
  pills.forEach(function (b) { b.addEventListener('click', function () {
    filter = b.dataset.f;
    pills.forEach(function (i) { i.setAttribute('aria-pressed', i === b); });
    apply();
  }); });
  more.addEventListener('click', function () {
    var unseen = [].filter.call(document.querySelectorAll('#people li'), function (p) { return !p.offsetParent; });
    expanded = true; apply();
    var first = unseen[0];
    if (first) first.querySelector('button').focus({ preventScroll: true });
  });

  var dlg = document.getElementById('bio'), last = null;
  document.querySelectorAll('#people li').forEach(function (p) {
    p.querySelector('.p-open').addEventListener('click', function () {
      var t = p.querySelector('template'); last = this;
      dlg.querySelector('#bio-name').textContent = p.querySelector('.p-name').textContent;
      dlg.querySelector('.bio-cred').textContent = t.dataset.role;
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
    // the offices sit under the map: bring it back when most of it has scrolled away
    var box = map.parentNode.getBoundingClientRect(), seen = Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0);
    if (seen < box.height * .6) map.parentNode.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if (b.getAttribute('aria-pressed') === 'true') return;
    map.src = 'https://www.google.com/maps?q=' + b.dataset.q + '&z=15&output=embed';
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

  // concept forms: nothing is sent
  var note = 'This form is a design concept and does not send messages.';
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
    sent.textContent = ok ? note : '';
  });
  var sf = document.querySelector('.signup-form'), field = sf.querySelector('input[type=email]'), say = sf.querySelector('.form-note');
  sf.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = /^\S+@\S+\.\S+$/.test(field.value);
    field.setAttribute('aria-invalid', !ok);
    say.textContent = ok ? note : 'Please enter a valid email address.';
    if (!ok) field.focus();
  });
  field.addEventListener('input', function () { say.textContent = ''; field.removeAttribute('aria-invalid'); });
})();
