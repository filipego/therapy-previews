(function () {
  var btn = document.querySelector('.menu-toggle'), nav = document.getElementById('main-nav');
  function menu(open) {
    nav.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  btn.addEventListener('click', function () { menu(!nav.classList.contains('is-open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) { menu(false); more(false); } });

  var dd = nav.querySelector('.dd'), ddTop = dd.querySelector('.dd-top'), over = false;
  function more(open) { dd.classList.toggle('is-open', open); ddTop.setAttribute('aria-expanded', open); }
  dd.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { over = true; more(true); } });
  dd.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { over = false; more(false); } });
  ddTop.addEventListener('click', function (e) { more((over && e.detail > 0) || !dd.classList.contains('is-open')); });
  dd.addEventListener('focusout', function (e) { if (!over && !dd.contains(e.relatedTarget)) more(false); });
  document.addEventListener('click', function (e) { if (!dd.contains(e.target)) more(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (nav.classList.contains('is-open')) { menu(false); btn.focus(); }
    else if (dd.classList.contains('is-open')) { if (dd.contains(document.activeElement)) ddTop.focus(); more(false); }
  });

  var dlg = document.querySelector('.bio'), last = null;
  document.querySelectorAll('.people li').forEach(function (li) {
    var btn = li.querySelector('.p-open');
    btn.addEventListener('click', function () {
      last = btn;
      dlg.querySelector('#bio-name').textContent = btn.textContent;
      dlg.querySelector('.bio-cred').textContent = li.querySelector('.meta').textContent;
      dlg.querySelector('.bio-body').replaceChildren(li.querySelector('template').content.cloneNode(true));
      dlg.showModal(); dlg.scrollTop = 0;
    });
  });
  dlg.querySelector('.bio-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { if (last) last.focus({ preventScroll: true }); });
  if (/[?&]bio=1/.test(location.search)) document.querySelector('.p-open').click();

  var map = document.getElementById('office-map'), dir = document.getElementById('get-dir'), written = document.getElementById('written');
  var picks = document.querySelectorAll('.map-pick');
  picks.forEach(function (b) {
    b.addEventListener('click', function () {
      picks.forEach(function (o) {
        var on = o === b;
        o.classList.toggle('is-on', on); o.setAttribute('aria-pressed', on);
        o.querySelector('.mp-label').textContent = on ? 'Shown on map' : 'Show on map';
      });
      map.src = b.dataset.map; map.title = 'Map showing ' + b.dataset.name; dir.href = b.dataset.dir;
      written.hidden = !b.dataset.page; if (b.dataset.page) written.href = b.dataset.page;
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
