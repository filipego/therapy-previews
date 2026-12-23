(function () {
  var btn = document.querySelector('.menu-toggle'), nav = document.getElementById('main-nav');
  var more = document.querySelector('.more'), moreBtn = document.querySelector('.more-btn');
  function menu(open) {
    nav.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  function drop(open) { more.classList.toggle('is-open', open); moreBtn.setAttribute('aria-expanded', open); }
  btn.addEventListener('click', function () { menu(!nav.classList.contains('is-open')); });
  moreBtn.addEventListener('click', function () { drop(!more.classList.contains('is-open')); });
  document.addEventListener('click', function (e) { if (!more.contains(e.target)) drop(false); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) { menu(false); drop(false); } });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (more.classList.contains('is-open')) { drop(false); moreBtn.focus(); }
    if (nav.classList.contains('is-open')) { menu(false); btn.focus(); }
  });

  var people = document.querySelectorAll('.person'), pills = document.querySelectorAll('.pills button');
  pills.forEach(function (p) {
    p.addEventListener('click', function () {
      pills.forEach(function (o) { o.setAttribute('aria-pressed', o === p); });
      people.forEach(function (li) { li.hidden = !!p.dataset.f && li.dataset.g !== p.dataset.f; });
    });
  });

  var dlg = document.querySelector('.bio'), last = null;
  people.forEach(function (li) {
    var open = li.querySelector('.p-open');
    open.addEventListener('click', function () {
      last = open;
      var parts = li.querySelector('template').content.cloneNode(true);
      dlg.querySelector('img').src = li.querySelector('img').getAttribute('src');
      dlg.querySelector('#bio-name').textContent = open.textContent;
      dlg.querySelector('.bio-cred').textContent = li.querySelector('.cred').textContent;
      dlg.querySelector('.bio-meta').replaceChildren(parts.querySelector('.bio-head'));
      dlg.querySelector('.bio-slot').replaceChildren(parts.querySelector('.bio-body'));
      dlg.showModal(); dlg.scrollTop = 0;
    });
  });
  dlg.querySelector('.bio-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { if (last) last.focus({ preventScroll: true }); });
  var want = location.search.match(/[?&]bio=(\d+)/);
  if (want) document.querySelectorAll('.p-open')[want[1] - 1].click();

  var picks = document.querySelectorAll('.map-pick');
  picks.forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.getAttribute('aria-pressed') === 'true') return;
      picks.forEach(function (o) {
        o.setAttribute('aria-pressed', o === b);
        o.querySelector('.mp-label').textContent = o === b ? 'Shown on map' : 'Show on map';
      });
      document.querySelector('.map').src = b.dataset.map;
      document.querySelector('.dir').href = b.dataset.dir;
    });
  });

  document.querySelectorAll('form').forEach(function (f) { f.addEventListener('submit', function (e) { e.preventDefault(); }); });
})();
