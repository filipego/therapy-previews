/* Garden City Therapy, Version 2 (same as Version 1): phone menu and the concept form (from f-v1 via Connecticut Counseling Group v1). */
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
    var wait = document.getElementById('f-wait-box');
    document.getElementById('f-wait-error').hidden = wait.checked;
    if (!wait.checked) first = wait;
    form.querySelectorAll('input[required]:not([type=checkbox])').forEach(function (f) {
      var bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute('aria-invalid', bad);
      document.getElementById(f.id + '-error').hidden = !bad;
      if (bad && !first) first = f;
    });
    if (first) first.focus();
    note.textContent = 'This form is a design concept and does not send messages.';
  });
})();
