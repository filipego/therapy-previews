/* Each portrait and team card opens that person's bio in one dialog. */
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
