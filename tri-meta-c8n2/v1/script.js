/* Tri-Meta Counseling, Version 1: phone menu and the concept booking form (from f-v1). */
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

  // hero slideshow: the photos sit on top of each other and the next one fades in while the old one fades out, looping;
  // each title fades with its photo. Timing lives in styles.css (--slide-every, --slide-fade).
  // No controls and no pausing; with reduced motion it stays on slide 1.
  var show = document.querySelector('.slides');
  if (show && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var slides = show.querySelectorAll('.slide'), cur = 0, timer = null;
    var every = parseFloat(getComputedStyle(show).getPropertyValue('--slide-every')) || 2700;
    function next() {
      slides[cur].classList.remove('is-on'); slides[cur].setAttribute('aria-hidden', 'true');
      cur = (cur + 1) % slides.length;
      slides[cur].classList.add('is-on'); slides[cur].removeAttribute('aria-hidden');
    }
    function start() { clearInterval(timer); timer = document.hidden ? null : setInterval(next, every); }
    document.addEventListener('visibilitychange', start);   // stops in a background tab
    start();
  }
})();
