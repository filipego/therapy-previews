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
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { btn.click(); btn.focus(); }
  });
  // service buttons
  document.querySelectorAll('.chooser').forEach(function (chooser) {
    var buttons = chooser.querySelectorAll('.choices button');
    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        buttons.forEach(function (item) {
          item.setAttribute('aria-pressed', item === button);
          document.getElementById(item.getAttribute('aria-controls')).hidden = item !== button;
        });
      });
    });
  });
  // anchor to a service opens that service
  document.querySelectorAll('a[href^="#svc"]').forEach(function (a) {
    a.addEventListener('click', function () {
      var b = document.querySelector('.choices button[aria-controls="' + a.getAttribute('href').slice(1) + '"]');
      if (b) b.click();
    });
  });
  // English / Spanish toggle: moves the highlight. There is no Spanish page yet, so ES shows a short note.
  var note = document.getElementById('lang-note');
  document.querySelectorAll('.lang').forEach(function (g) {
    g.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      g.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      if (note) note.hidden = b.getAttribute('lang') !== 'es';
    });
  });
})();
