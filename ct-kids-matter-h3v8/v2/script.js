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

/* service tabs: one service shown at a time; Children shown by default */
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
/* service lists: two even columns, lines only between rows */
document.querySelectorAll('.sv-list').forEach(function (list) {
  var items = list.children, n = items.length, rows = Math.ceil(n / 2);
  list.style.setProperty('--rows', rows);
  items[rows - 1].classList.add('end');
  if (n % 2 === 0) items[n - 1].classList.add('end');
});
/* appointment form: concept only, never sends (same pattern as the other prototypes) */
(function () {
  var form = document.getElementById('contact-form');
  if (!form) return;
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
