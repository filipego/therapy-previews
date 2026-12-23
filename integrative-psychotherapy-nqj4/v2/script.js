(function () {
  var btn = document.querySelector('.menu-toggle'), nav = document.getElementById('main-nav');
  var dd = nav.querySelector('.dd'), ddTop = dd.querySelector('.dd-top'), over = false;
  function more(open) { dd.classList.toggle('is-open', open); ddTop.setAttribute('aria-expanded', open); }
  function menu(open) {
    nav.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  btn.addEventListener('click', function () { menu(!nav.classList.contains('is-open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) { menu(false); more(false); } });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (nav.classList.contains('is-open')) { menu(false); btn.focus(); }
    else if (dd.classList.contains('is-open')) { if (dd.contains(document.activeElement)) ddTop.focus(); more(false); }
  });
  dd.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { over = true; more(true); } });
  dd.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { over = false; more(false); } });
  ddTop.addEventListener('click', function (e) { more((over && e.detail > 0) || !dd.classList.contains('is-open')); });
  dd.addEventListener('focusout', function (e) { if (!over && !dd.contains(e.relatedTarget)) more(false); });
  document.addEventListener('click', function (e) { if (!dd.contains(e.target)) more(false); });

  var play = document.querySelector('.play');
  play.addEventListener('click', function () {
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + play.dataset.video + '?autoplay=1&rel=0';
    f.title = play.dataset.title;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    play.replaceWith(f);
    f.focus();
  });

  var dlg = document.querySelector('.bio'), last = null;
  document.querySelectorAll('.people li').forEach(function (li) {
    var open = li.querySelector('.p-open');
    open.addEventListener('click', function () {
      last = open;
      dlg.querySelector('#bio-name').textContent = open.textContent;
      dlg.querySelector('.bio-cred').textContent = li.querySelector('.cred').textContent;
      dlg.querySelector('.bio-photo').src = li.querySelector('img').src;
      dlg.querySelector('.bio-body').replaceChildren(li.querySelector('template').content.cloneNode(true));
      dlg.showModal(); dlg.scrollTop = 0;
    });
  });
  dlg.querySelector('.bio-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { if (last) last.focus({ preventScroll: true }); });
  var want = location.search.match(/[?&]bio=(\d)/);
  if (want) document.querySelectorAll('.p-open')[want[1] - 1].click();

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
  document.querySelector('.news-form').addEventListener('submit', function (e) { e.preventDefault(); });
})();
