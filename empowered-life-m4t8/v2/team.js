/* Meet our team, Version 2: role and language filter, and bios in a pop-up (same as Version 1). */
(function () {
  var section = document.getElementById('team');
  var list = section.querySelector('.tm-people');
  var people = Array.prototype.slice.call(list.children);
  var status = section.querySelector('.status');
  var words = { clinician: 'clinicians', spanish: 'team members who speak Spanish', office: 'office team members' };
  people.forEach(function (p) {
    var img = p.querySelector('img');
    if (img) {
      if (img.complete && img.naturalWidth === 0) img.remove();
      else img.addEventListener('error', function () { img.remove(); });
    }
  });
  section.querySelectorAll('.tm-filter input').forEach(function (input) {
    input.addEventListener('change', function () {
      var v = input.value, n = 0;
      people.forEach(function (p) {
        var hit = v === 'all' || p.dataset.groups.split(' ').indexOf(v) > -1;
        p.hidden = !hit;
        if (hit) n++;
      });
      status.textContent = v === 'all' ? 'Showing all 9 team members.' : 'Showing ' + n + ' ' + words[v] + '.';
    });
  });

  var dlg = document.getElementById('bio');
  if (!dlg || !dlg.showModal) return;
  var cred = dlg.querySelector('.bio-cred');
  people.forEach(function (li) {
    li.querySelector('.tm-open').addEventListener('click', function () {
      var tpl = li.querySelector('template');
      dlg.querySelector('.bio-photo').innerHTML = li.querySelector('.tm-photo').innerHTML;
      dlg.querySelector('#bio-name').innerHTML = li.querySelector('.tm-name').innerHTML;
      cred.textContent = '';
      tpl.dataset.cred.split(' | ').forEach(function (line) {
        var s = document.createElement('span'); s.textContent = line; cred.appendChild(s);
      });
      dlg.querySelector('.bio-body').innerHTML = tpl.innerHTML;
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  dlg.querySelector('.bio-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
})();
