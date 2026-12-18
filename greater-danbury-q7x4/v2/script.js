/* Menu for small screens. */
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

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { btn.click(); btn.focus(); }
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
