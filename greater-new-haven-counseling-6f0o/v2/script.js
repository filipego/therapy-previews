(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  var btn = document.querySelector('.menu-toggle'), nav = document.getElementById('main-nav');
  function menu(open) {
    nav.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  btn.addEventListener('click', function () { menu(!nav.classList.contains('is-open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) { menu(false); document.activeElement.blur(); } });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (nav.classList.contains('is-open')) { menu(false); btn.focus(); }
    else if (document.activeElement && document.activeElement.closest('.dd')) document.activeElement.blur();
  });


  var box = document.querySelector('.shots'), slides = box.querySelectorAll('.shot'), cur = 0, timer = null;
  function show(n) {
    slides[cur].classList.remove('is-on');
    cur = n % slides.length;
    slides[cur].classList.add('is-on');
  }
  function run() {
    clearInterval(timer);
    if (calm.matches) show(0);
    else timer = setInterval(function () { show(cur + 1); }, 6000);
  }
  var want = /[?&]slide=([1-5])/.exec(location.search);
  if (want) { show(want[1] - 1); box.classList.add('held'); }
  else { calm.addEventListener('change', run); run(); }


  var people = document.querySelectorAll('.staff li'), status = document.querySelector('.status');
  function apply(v) {
    var shown = 0;
    people.forEach(function (p) {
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
  people.forEach(function (li) {
    li.querySelector('.read').addEventListener('click', function () {
      last = this;
      dlg.querySelector('#bio-name').textContent = li.querySelector('h3').textContent;
      dlg.querySelector('.bio-cred').innerHTML = li.querySelector('.role').innerHTML;
      dlg.querySelector('.bio-body').replaceChildren(li.querySelector('template').content.cloneNode(true));
      dlg.showModal(); dlg.scrollTop = 0;
    });
  });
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
