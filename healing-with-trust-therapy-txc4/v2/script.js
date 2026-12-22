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

  var people = document.querySelectorAll('.people li'), pills = document.querySelectorAll('.pills button');
  pills.forEach(function (p) {
    p.addEventListener('click', function () {
      var list = document.querySelector('.people');
      if (!list.style.minHeight) list.style.minHeight = list.offsetHeight + 'px';
      pills.forEach(function (o) { o.setAttribute('aria-pressed', o === p); });
      people.forEach(function (li) { li.hidden = !!p.dataset.f && li.dataset.lang.split('|').indexOf(p.dataset.f) < 0; });
    });
  });

  addEventListener('resize', function () { document.querySelector('.people').style.minHeight = ''; });

  var dlg = document.querySelector('.bio'), last = null;
  people.forEach(function (li) {
    var open = li.querySelector('.p-open');
    open.addEventListener('click', function () {
      last = open;
      var parts = li.querySelector('template').content.cloneNode(true);
      dlg.querySelector('img').src = li.querySelector('img').getAttribute('src').replace('assets/round/', 'assets/team/');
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
  var want = location.search.match(/[?&]bio=(\d)/);
  if (want) document.querySelectorAll('.p-open')[want[1] - 1].click();


  var quotes = document.querySelectorAll('.quote-stack figure'), at = 0;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) (function next() {
    setTimeout(function () {
      quotes[at].classList.remove('is-on');
      at = (at + 1) % quotes.length;
      quotes[at].classList.add('is-on');
      next();
    }, 3000 + quotes[at].textContent.length * 35);
  })();

  document.querySelector('.news-form').addEventListener('submit', function (e) { e.preventDefault(); });
})();
