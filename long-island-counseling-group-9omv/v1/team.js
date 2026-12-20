/* The Long Island Counseling Group v1 (copied from Talking Works v1). Meet our team: language and concern filter (f-v1 option 1) and the bio pop-up. */
(function () {
  var section = document.getElementById('team');
  var list = section.querySelector('.tm-people');
  var people = Array.prototype.slice.call(list.children);
  var status = section.querySelector('.status');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  people.forEach(function (p, i) {
    p.style.viewTransitionName = 'tm-' + i;
    var img = p.querySelector('img');
    if (img) {
      if (img.complete && img.naturalWidth === 0) img.remove();
      else img.addEventListener('error', function () { img.remove(); });
    }
  });
  function apply(v) {
    var n = 0;
    people.forEach(function (p) {
      var hit = v === 'all' || p.dataset.groups.split(' ').indexOf(v) > -1;
      p.hidden = !hit;
      if (hit) n++;
    });
    status.textContent = v === 'all' ? 'Showing all ' + people.length + ' team members.' : 'Showing ' + n + ' of ' + people.length + ' team members.';
  }
  section.querySelectorAll('.tm-filter input').forEach(function (input) {
    input.addEventListener('change', function () {
      if (document.startViewTransition && !calm.matches) document.startViewTransition(function () { apply(input.value); });
      else apply(input.value);
    });
  });

  // bio pop-up
  var dlg = document.getElementById('bio');
  var last = null;
  people.forEach(function (p) {
    p.querySelector('.tm-open').addEventListener('click', function () {
      var t = p.querySelector('template');
      last = this;
      dlg.querySelector('#bio-name').textContent = p.querySelector('.tm-name').textContent;
      dlg.querySelector('.bio-cred').textContent = t.dataset.role;
      var ph = dlg.querySelector('.bio-photo');
      ph.innerHTML = '';
      var img = new Image();
      img.src = t.dataset.photo; img.alt = ''; img.width = 400; img.height = 400;
      ph.appendChild(img);
      var body = dlg.querySelector('.bio-body');
      body.innerHTML = '';
      body.appendChild(t.content.cloneNode(true));
      var link = dlg.querySelector('.bio-link');
      link.hidden = !t.dataset.url;
      if (t.dataset.url) link.href = t.dataset.url;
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
