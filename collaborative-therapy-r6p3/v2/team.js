/* Office filter: "All" on load, or one office; the status line is counted from the cards on the page. */
(function () {
  var section = document.getElementById('team');
  if (!section) return;
  var pills = section.querySelectorAll('.tm-pills button');
  var people = section.querySelectorAll('.tm-person');
  var status = section.querySelector('.status');
  function show(pill) {
    var key = pill.dataset.office, n = 0;
    pills.forEach(function (p) { p.setAttribute('aria-pressed', p === pill); });
    people.forEach(function (li) {
      var hit = key === 'all' || li.dataset.office === key;
      li.hidden = !hit;
      if (hit) n++;
    });
    var name = pill.firstChild.textContent.trim();
    status.textContent = key === 'all'
      ? 'Showing all ' + n + ' team members.'
      : 'Showing ' + n + ' team member' + (n === 1 ? '' : 's') + ' at ' + name + '.';
  }
  pills.forEach(function (pill) { pill.addEventListener('click', function () { show(pill); }); });
  show(pills[0]);
})();

/* Each team card opens that person's bio in one dialog. */
(function () {
  var dlg = document.getElementById('bio');
  if (!dlg || !dlg.showModal) return;
  var photo = dlg.querySelector('.bio-photo');
  document.querySelectorAll('[data-bio]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var t = document.getElementById('bio-' + btn.dataset.bio);
      photo.src = t.dataset.photo;
      photo.alt = t.dataset.alt;
      dlg.querySelector('#bio-name').textContent = t.dataset.name;
      dlg.querySelector('.bio-cred').textContent = t.dataset.cred;
      dlg.querySelector('.bio-body').innerHTML = t.innerHTML;
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  dlg.querySelector('.bio-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
})();
