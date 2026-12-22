(function () {
  var btn = document.querySelector('.menu-toggle'), nav = document.getElementById('main-nav');
  btn.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a') && nav.classList.contains('is-open')) btn.click(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { btn.click(); btn.focus(); }
  });

  function show() {
    var v = document.querySelector('.filter input:checked').value;
    document.querySelectorAll('.panel').forEach(function (p) { p.classList.toggle('off', p.dataset.list !== v); });
  }
  document.querySelectorAll('.filter input').forEach(function (i) { i.addEventListener('change', show); });
  show();

  var dlg = document.querySelector('.bio'), last = null;
  document.querySelectorAll('.people li').forEach(function (card) {
    card.querySelector('.p-open').addEventListener('click', function () {
      last = this;
      dlg.querySelector('#bio-name').textContent = this.textContent;
      dlg.querySelector('.bio-cred').replaceChildren(card.querySelector('.t-cred').content.cloneNode(true));
      dlg.querySelector('.bio-photo').src = card.querySelector('.face').getAttribute('src');
      dlg.querySelector('.bio-body').replaceChildren(card.querySelector('.t-bio').content.cloneNode(true));
      dlg.showModal(); dlg.scrollTop = 0;
    });
  });
  dlg.querySelector('.bio-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { if (last) last.focus({ preventScroll: true }); });
})();
