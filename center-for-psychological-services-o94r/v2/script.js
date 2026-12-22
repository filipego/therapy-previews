(function () {
  var btn = document.querySelector('.menu-toggle'), nav = document.getElementById('main-nav');
  btn.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a') && nav.classList.contains('is-open')) btn.click(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (nav.classList.contains('is-open')) { btn.click(); btn.focus(); }
    else if (document.activeElement && document.activeElement.closest('.dd')) document.activeElement.blur();
  });

  var people = document.querySelectorAll('.people li'), status = document.querySelector('.status');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function apply(v) {
    var shown = 0;
    people.forEach(function (p) {
      p.hidden = v !== 'all' && p.dataset.g.split(' ').indexOf(v) < 0;
      if (!p.hidden) shown++;
    });
    status.textContent = v === 'all' ? 'Showing all ' + shown + ' staff members.' : 'Showing ' + shown + ' staff members for ' + v + '.';
  }
  document.querySelectorAll('.filter input').forEach(function (input) {
    input.addEventListener('change', function () {
      if (document.startViewTransition && !calm) document.startViewTransition(function () { apply(input.value); });
      else apply(input.value);
    });
  });
  var chosen = document.querySelector('.filter input:checked');
  if (chosen.value !== 'all') apply(chosen.value);

  var dlg = document.getElementById('bio'), last = null;
  document.querySelectorAll('.people li').forEach(function (card) { card.querySelector('.p-open').addEventListener('click', function () {
    var t = card.querySelector('template'); last = this;
    dlg.querySelector('#bio-name').textContent = card.querySelector('.p-name').textContent;
    dlg.querySelector('.bio-cred').replaceChildren.apply(dlg.querySelector('.bio-cred'), Array.from(card.querySelector('.p-meta').cloneNode(true).childNodes));
    dlg.querySelector('.bio-photo').src = t.dataset.photo;
    dlg.querySelector('.bio-body').replaceChildren(t.content.cloneNode(true));
    dlg.showModal(); dlg.scrollTop = 0;
  }); });
  dlg.querySelector('.bio-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { if (last) last.focus({ preventScroll: true }); });

  var form = document.querySelector('.contact-form'), note = form.querySelector('.send-note');
  function invalid(f) { return !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value)); }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    form.querySelectorAll('[required]').forEach(function (f) {
      var bad = invalid(f); f.setAttribute('aria-invalid', bad);
      if (bad && ok) { f.focus(); ok = false; }
    });
    note.textContent = ok ? 'This form is a design concept and does not send messages.' : 'Please fill in the highlighted fields.';
  });
  form.addEventListener('input', function (e) { note.textContent = ''; e.target.removeAttribute('aria-invalid'); });
})();
