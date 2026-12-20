/* Psychotherapy & Counseling Center, Version 1: phone menu, the concept contact form (from f-v1 via Tri-Meta v1) and the
   hero slideshow (Talking Works v1, plus a pause button and a pause while the pointer or keyboard focus is on it). */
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

  // contact form: concept only, never sends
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

(function () {
  // hero slideshow: photos stacked, the next fades in as the old fades out, looping. Timing in styles.css
  // (--slide-every, --slide-fade). Stops in a background tab; with reduced motion it stays on slide 1.
  var show = document.querySelector('.slides');
  if (!show) return;
  // owner: no controls and no pause on hover; it just fades every few seconds
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var slides = show.querySelectorAll('.slide'), cur = 0, timer = null;
  var every = parseFloat(getComputedStyle(show).getPropertyValue('--slide-every')) || 6000;
  function next() {
    slides[cur].classList.remove('is-on'); slides[cur].setAttribute('aria-hidden', 'true');
    cur = (cur + 1) % slides.length;
    var img = slides[cur].querySelector('img'); img.loading = 'eager';
    slides[cur].classList.add('is-on'); slides[cur].removeAttribute('aria-hidden');
  }
  function run() {
    clearInterval(timer); timer = null;
    if (!document.hidden) timer = setInterval(next, every);
  }
  document.addEventListener('visibilitychange', run);
  // load the other photos once the page is idle so the first crossfade never shows an empty slide
  window.addEventListener('load', function () { slides.forEach(function (s) { s.querySelector('img').loading = 'eager'; }); });
  run();
})();
