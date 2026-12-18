/* Phone menu, service chooser and the two-column issue list. */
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
/* the first service is selected; each pill shows its own panel */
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
/* two even columns, lines only between rows (none above the first, none under the last) */
document.querySelectorAll('.sv-list').forEach(function (list) {
  var items = list.children, n = items.length, rows = Math.ceil(n / 2);
  list.style.setProperty('--rows', rows);
  items[rows - 1].classList.add('end');
  items[n - 1].classList.add('end');
});
