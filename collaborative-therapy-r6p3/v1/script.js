/* Phone menu, the concern chooser and the preview contact form. */
(function () {
  var btn = document.querySelector('.menu-toggle');
  var nav = document.getElementById('main-nav');
  function set(open) {
    nav.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  btn.addEventListener('click', function () { set(!nav.classList.contains('is-open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { set(false); btn.focus(); }
  });
})();
/* the first concern is selected; each pill shows its own panel (all panels share one cell, so nothing moves) */
document.querySelectorAll('.chooser').forEach(function (chooser) {
  var buttons = chooser.querySelectorAll('.choices button');
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      buttons.forEach(function (item) {
        item.setAttribute('aria-pressed', item === button);
        document.getElementById(item.getAttribute('aria-controls')).classList.toggle('off', item !== button);
      });
    });
  });
});
/* the contact form is a preview: it never sends, it only says so */
document.querySelectorAll('.ct-form').forEach(function (form) {
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    form.querySelector('.form-note').textContent = 'This is a preview, so the form does not send.';
  });
});
