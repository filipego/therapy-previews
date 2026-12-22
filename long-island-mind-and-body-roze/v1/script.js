(function () {
  var btn = document.querySelector('.menu-toggle'), nav = document.getElementById('main-nav');
  function menu(open) {
    nav.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  btn.addEventListener('click', function () { menu(!nav.classList.contains('is-open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { menu(false); btn.focus(); }
  });

  var dlg = document.querySelector('.bio'), last = null;
  document.querySelectorAll('.people li').forEach(function (card) { card.querySelector('.p-open').addEventListener('click', function () {
    last = this;
    dlg.querySelector('#bio-name').textContent = card.querySelector('h3').textContent;
    dlg.querySelector('.bio-cred').textContent = card.querySelector('.meta').textContent;
    var face = card.querySelector('.face').cloneNode(true);
    face.removeAttribute('loading'); face.alt = '';
    dlg.querySelector('.bio-photo').replaceChildren(face);
    dlg.querySelector('.bio-body').replaceChildren(card.querySelector('template').content.cloneNode(true));
    dlg.showModal(); dlg.scrollTop = 0;
  }); });
  dlg.querySelector('.bio-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { if (last) last.focus({ preventScroll: true }); });

  var filters = document.querySelector('.filters');
  filters.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    filters.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    document.querySelectorAll('.people li[data-lic]').forEach(function (li) {
      li.hidden = !!b.dataset.f && li.dataset.lic.split(' ').indexOf(b.dataset.f) < 0;
    });
  });

  var form = document.querySelector('.contact-form'), note = form.querySelector('.send-note');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    form.querySelectorAll('[required]').forEach(function (f) {
      var bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute('aria-invalid', bad);
      if (bad && ok) { f.focus(); ok = false; }
    });
    note.textContent = ok ? 'This form is a design concept and does not send messages.' : 'Please fill in the highlighted fields.';
  });
  form.addEventListener('input', function (e) { note.textContent = ''; e.target.removeAttribute('aria-invalid'); });
})();
