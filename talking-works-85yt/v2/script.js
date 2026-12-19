/* Talking Works, Version 2 (same behavior as Version 1): phone menu and the concept appointment form (from f-v1 via Tri-Meta v1). */
(function () {
  var btn = document.querySelector('.menu-toggle');
  var nav = document.getElementById('main-nav');
  btn.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a') && nav.classList.contains('is-open')) btn.click();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { btn.click(); btn.focus(); }
  });

  // booking form: concept only, never sends
  var form = document.getElementById('contact-form');
  var note = document.getElementById('form-note');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    form.querySelectorAll('[required]').forEach(function (f) {
      var bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute('aria-invalid', bad);
      document.getElementById(f.id + '-error').hidden = !bad;
      if (bad && ok) { f.focus(); ok = false; }
    });
    note.textContent = 'This form is a design concept and does not send messages.';
  });
})();
/* Owner: one map for their four offices. Each address switches the map to that office. */
(function () {
  var map = document.getElementById('office-map');
  var picks = document.querySelectorAll('.map-pick');
  if (!map || !picks.length) return;
  picks.forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.getAttribute('aria-pressed') === 'true') return;
      map.src = 'https://www.google.com/maps?q=' + b.dataset.q + '&z=15&output=embed';
      map.title = 'Map showing ' + b.dataset.q.split('%2C')[0].replace(/\+/g, ' ');
      picks.forEach(function (o) {
        var on = o === b;
        o.setAttribute('aria-pressed', on ? 'true' : 'false');
        o.querySelector('.mp-label').textContent = on ? 'Shown on map' : 'Show on map';
      });
    });
  });
})();

(function () {
  // hero slideshow (Tri-Meta): photos stacked, the next fades in as the old fades out, looping; the title fades with its photo.
  // Timing in styles.css (--slide-every, --slide-fade). Stops in a background tab; with reduced motion it stays on slide 1.
  var show = document.querySelector('.slides');
  if (!show || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var slides = show.querySelectorAll('.slide'), cur = 0, timer = null;
  var every = parseFloat(getComputedStyle(show).getPropertyValue('--slide-every')) || 6000;
  function next() {
    slides[cur].classList.remove('is-on'); slides[cur].setAttribute('aria-hidden', 'true');
    cur = (cur + 1) % slides.length;
    slides[cur].classList.add('is-on'); slides[cur].removeAttribute('aria-hidden');
  }
  function start() { clearInterval(timer); timer = document.hidden ? null : setInterval(next, every); }
  document.addEventListener('visibilitychange', start);
  start();
})();
