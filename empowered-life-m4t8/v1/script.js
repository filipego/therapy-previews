/* Empowered Life, Version 1: phone menu and the concept contact form. */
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
  var email = document.getElementById('f-email');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = !/^\S+@\S+\.\S+$/.test(email.value.trim());
    email.setAttribute('aria-invalid', bad);
    document.getElementById('f-email-error').hidden = !bad;
    if (bad) { email.focus(); return; }
    note.textContent = 'Thanks. This is a design concept, so nothing was sent.';
  });
})();

// Owner: English / Spanish toggle in the header (a button with data-href opens that page)
document.querySelectorAll('.lang').forEach(function (g) {
  g.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.href) { window.location.href = b.dataset.href; return; }
    g.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
  });
});
