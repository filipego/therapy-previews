/* Connecticut Counseling Group, Version 2 (same as Version 1): phone menu, concept form, office map switch (from f-v1 via Brooklyn Psychotherapy v1). */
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
    var first = null;
    form.querySelectorAll('input[required]:not([type=radio])').forEach(function (f) {
      var bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute('aria-invalid', bad);
      document.getElementById(f.id + '-error').hidden = !bad;
      if (bad && !first) first = f;
    });
    var picked = form.querySelector('input[name=kind]:checked');
    document.getElementById('f-kind-error').hidden = !!picked;
    if (!picked && !first) first = form.querySelector('input[name=kind]');
    if (first) first.focus();
    note.textContent = 'This form is a design concept and does not send messages.';
  });
})();
/* Six offices, one map: each address switches the map to that office (Brooklyn Psychotherapy v1). */
(function () {
  var map = document.getElementById('office-map');
  var picks = document.querySelectorAll('.map-pick');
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
