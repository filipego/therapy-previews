/* Meet our team: license filter. Labels and totals come from the page itself. */
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.tm').forEach(function (section, s) {
    var list = section.querySelector('.tm-people');
    var people = Array.prototype.slice.call(list.children);
    var status = section.querySelector('.status');
    people.forEach(function (p, i) {
      p.style.viewTransitionName = 'tm' + s + '-' + i;
      var img = p.querySelector('img');
      if (img) {
        if (img.complete && img.naturalWidth === 0) img.remove();
        else img.addEventListener('error', function () { img.remove(); });
      }
    });
    function apply(input) {
      var v = input.value, shown = 0;
      people.forEach(function (p) {
        var hit = v === 'all' || p.dataset.license === v;
        p.hidden = !hit;
        if (hit) shown++;
      });
      var label = input.nextElementSibling.firstChild.textContent.trim();
      status.textContent = v === 'all'
        ? 'Showing all ' + people.length + ' team members.'
        : 'Showing ' + shown + ' ' + label + ' team member' + (shown === 1 ? '' : 's') + '.';
    }
    section.querySelectorAll('.tm-filter input').forEach(function (input) {
      input.addEventListener('change', function () {
        if (document.startViewTransition && !calm) document.startViewTransition(function () { apply(input); });
        else apply(input);
      });
    });
  });
})();

/* Drag the license row sideways with a mouse (touch already swipes). */
(function () {
  document.querySelectorAll('.tm-filter .chips').forEach(function (row) {
    var down = false, moved = false, startX = 0, startLeft = 0;
    row.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || row.scrollWidth <= row.clientWidth) return;
      down = true; moved = false; startX = e.clientX; startLeft = row.scrollLeft;
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (!moved && Math.abs(dx) < 5) return;
      moved = true;
      row.classList.add('is-dragging');
      row.scrollLeft = startLeft - dx;
      e.preventDefault();
    });
    window.addEventListener('pointerup', function () {
      if (!down) return;
      down = false;
      row.classList.remove('is-dragging');
      if (moved) setTimeout(function () { moved = false; }, 0);
    });
    row.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    row.addEventListener('dragstart', function (e) { e.preventDefault(); });
  });
})();

/* Team bios open in a dialog, since each bio lives on this page. */
(function () {
  var dlg = document.getElementById('bio');
  if (!dlg || !dlg.showModal) return;
  document.querySelectorAll('.tm-person button.tm-open').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var li = btn.closest('.tm-person');
      dlg.querySelector('.bio-photo').innerHTML = li.querySelector('.tm-photo').innerHTML;
      dlg.querySelector('#bio-name').textContent = li.querySelector('.tm-name').textContent;
      dlg.querySelector('.bio-cred').textContent = Array.prototype.map.call(li.querySelectorAll('.tm-cred'), function (c) { return c.textContent; }).join(', ');
      dlg.querySelector('.bio-body').innerHTML = li.querySelector('template').innerHTML;
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  dlg.querySelector('.bio-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
})();
