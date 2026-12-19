/* Help Esteem Counseling Services, Version 2: phone menu, insurance state pills and the concept inquiry form (from f-v1). */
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

  // insurance: one state at a time (f-v1 chooser)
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

  // inquiry form: concept only, never sends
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
