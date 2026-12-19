/* Great South Bay Therapy, concept E: menu, selectors, license filter, concept form. */
(function () {
  // phone menu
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

  // portraits: any image that fails falls back to the initials tile
  document.querySelectorAll('.person-photo img').forEach(function (img) {
    function drop() { img.remove(); }
    if (img.complete && img.naturalWidth === 0) drop();
    else img.addEventListener('error', drop);
  });


  document.querySelectorAll('.chooser').forEach(function (chooser) {
    const buttons = chooser.querySelectorAll('.choices button');
    buttons.forEach(button => button.addEventListener('click', () => {
      for (const item of buttons) {
        item.setAttribute('aria-pressed', item === button);
        document.getElementById(item.getAttribute('aria-controls')).hidden = item !== button;
      }
    }));
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { btn.click(); btn.focus(); }
  });
  // hero video: paused on its poster when reduced motion is on
  var hero = document.querySelector('video.shore');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function setMotion() {
    if (!hero) return;
    if (calm.matches) { hero.removeAttribute('autoplay'); hero.pause(); hero.load(); }
    else { hero.play().catch(function () {}); }
  }
  setMotion();
  calm.addEventListener('change', setMotion);
  // contact form: concept only, never submits
  var form = document.getElementById('contact-form');
  var note = document.getElementById('form-note');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    form.querySelectorAll('input, textarea').forEach(function (f) {
      var bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute('aria-invalid', bad);
      document.getElementById(f.id + '-error').hidden = !bad;
      if (bad && ok) { f.focus(); ok = false; }
    });
    if (ok) note.textContent = 'Thanks. This is a design concept, so nothing was sent.';
  });
})();

/* Version 2: staggered blocks rise into place once as they scroll into view */
(function () {
  var blocks = document.querySelectorAll('.v2-svc article');
  if (!blocks.length || !('IntersectionObserver' in window)) return;
  if (!window.matchMedia('(min-width: 701px) and (prefers-reduced-motion: no-preference)').matches) return;
  document.documentElement.classList.add('v2-rise');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      io.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
  blocks.forEach(function (b) { io.observe(b); });
})();
