/* Meet our team: language and focus filter (f-v1 option 1) and the bio pop-up. The filter covers both the photo grid and
   the name list under it; the pop-up shows a photo only for people who have one. */
(function () {
  var section = document.getElementById('team');
  var people = Array.prototype.slice.call(section.querySelectorAll('.tm-person'));
  var more = section.querySelector('.tm-more');
  var list = section.querySelector('.tm-list');
  var status = section.querySelector('.status');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  people.forEach(function (p, i) {
    p.style.viewTransitionName = 'tm-' + i;
    var img = p.querySelector('img');
    if (img) img.addEventListener('error', function () { img.remove(); });
  });
  function apply(v) {
    var n = 0;
    people.forEach(function (p) {
      var hit = v === 'all' || p.dataset.groups.split(' ').indexOf(v) > -1;
      p.hidden = !hit;
      if (hit) n++;
    });
    // the "Also on our team" heading only shows when someone in its list matches
    section.querySelectorAll('.tm-more, .tm-leads').forEach(function (g) {
      var none = !g.querySelector('.tm-person:not([hidden])');
      g.querySelector('h3').hidden = none;
      g.querySelector('.tm-list').hidden = none;
    });
    status.textContent = v === 'all' ? 'Showing all ' + people.length + ' clinicians.' : 'Showing ' + n + ' of ' + people.length + ' clinicians.';
  }
  section.querySelectorAll('.tm-filter input').forEach(function (input) {
    input.addEventListener('change', function () {
      if (document.startViewTransition && !calm.matches) document.startViewTransition(function () { apply(input.value); });
      else apply(input.value);
    });
  });

  // bio pop-up
  var dlg = document.getElementById('bio');
  var top = dlg.querySelector('.bio-top');
  var last = null;
  people.forEach(function (p) {
    p.querySelector('.tm-open').addEventListener('click', function () {
      var t = p.querySelector('template');
      last = this;
      dlg.querySelector('#bio-name').textContent = p.querySelector('.tm-name').textContent;
      dlg.querySelector('.bio-cred').textContent = t.dataset.role;
      var ph = dlg.querySelector('.bio-photo');
      ph.innerHTML = '';
      top.classList.toggle('no-photo', !t.dataset.photo);
      if (t.dataset.photo) {
        var img = new Image();
        img.src = t.dataset.photo; img.alt = ''; img.width = 400; img.height = 400;
        ph.appendChild(img);
      }
      var body = dlg.querySelector('.bio-body');
      body.innerHTML = '';
      body.appendChild(t.content.cloneNode(true));
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  dlg.querySelector('.bio-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { if (last) last.focus(); });
})();

/* Drag the filter pills sideways with a mouse on small screens (touch already swipes). */
(function () {
  var row = document.querySelector('.tm-filter .chips');
  var down = false, moved = false, startX = 0, startLeft = 0;
  row.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || row.scrollWidth <= row.clientWidth) return;
    down = true; moved = false; startX = e.clientX; startLeft = row.scrollLeft;
  });
  window.addEventListener('pointermove', function (e) {
    if (!down) return;
    var dx = e.clientX - startX;
    if (!moved && Math.abs(dx) < 5) return;
    moved = true; row.scrollLeft = startLeft - dx; e.preventDefault();
  });
  window.addEventListener('pointerup', function () { if (down) { down = false; if (moved) setTimeout(function () { moved = false; }, 0); } });
  row.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
})();
