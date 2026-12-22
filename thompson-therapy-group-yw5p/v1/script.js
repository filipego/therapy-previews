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
    else if (dd.classList.contains('is-open')) { if (dd.contains(document.activeElement)) ddTop.focus(); more(false); }
  });

  var dd = nav.querySelector('.dd'), ddTop = dd.querySelector('.dd-top'), over = false;
  function more(open) { dd.classList.toggle('is-open', open); ddTop.setAttribute('aria-expanded', open); }
  dd.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { over = true; more(true); } });
  dd.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { over = false; more(false); } });
  ddTop.addEventListener('click', function (e) { more((over && e.detail > 0) || !dd.classList.contains('is-open')); });
  dd.addEventListener('focusout', function (e) { if (!over && !dd.contains(e.relatedTarget)) more(false); });
  document.addEventListener('click', function (e) { if (!dd.contains(e.target)) more(false); });

  var slides = document.querySelectorAll('.frame .slide'), cur = 0, timer = null;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  function go(n) {
    slides[cur].classList.remove('is-on'); slides[cur].setAttribute('aria-hidden', 'true');
    cur = n % slides.length;
    slides[cur].classList.add('is-on'); slides[cur].removeAttribute('aria-hidden');
  }
  function run() {
    clearInterval(timer);
    if (calm.matches) go(0); else timer = setInterval(function () { go(cur + 1); }, 5600);
  }
  calm.addEventListener('change', run);
  run();

  var staff = document.querySelectorAll('.people li'), status = document.querySelector('.status');
  function apply(v) {
    var shown = 0;
    staff.forEach(function (p) {
      p.hidden = v !== 'all' && p.dataset.g.split(' ').indexOf(v) < 0;
      if (!p.hidden) shown++;
    });
    status.textContent = v === 'all' ? 'Showing all ' + shown + ' people.' : 'Showing ' + shown + ' people for ' + v + '.';
  }
  document.querySelectorAll('.filter input').forEach(function (input) {
    input.addEventListener('change', function () {
      if (document.startViewTransition && !calm.matches) document.startViewTransition(function () { apply(input.value); });
      else apply(input.value);
    });
  });
  var chosen = document.querySelector('.filter input:checked');
  if (chosen.value !== 'all') apply(chosen.value);

  var dlg = document.querySelector('.bio'), last = null;
  document.querySelectorAll('.people li').forEach(function (card) { card.querySelector('.p-open').addEventListener('click', function () {
    last = this;
    dlg.querySelector('#bio-name').textContent = card.querySelector('h3').textContent;
    dlg.querySelector('.bio-cred').innerHTML = card.querySelector('.meta').innerHTML;
    var face = card.querySelector('.face').cloneNode(true);
    face.removeAttribute('loading'); face.alt = '';
    dlg.querySelector('.bio-photo').replaceChildren(face);
    dlg.querySelector('.bio-body').replaceChildren(card.querySelector('template').content.cloneNode(true));
    dlg.showModal(); dlg.scrollTop = 0;
  }); });
  dlg.querySelector('.bio-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { if (last) last.focus({ preventScroll: true }); });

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
