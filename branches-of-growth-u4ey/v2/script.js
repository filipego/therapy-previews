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
    else if (document.activeElement && document.activeElement.closest('.dd')) document.activeElement.blur();
  });

  var play = document.querySelector('.v-play');
  play.addEventListener('click', function () {
    var f = document.createElement('iframe'), timer;
    function done() {
      clearTimeout(timer); window.removeEventListener('message', heard); play.remove(); f.focus();
    }
    function heard(e) {
      if (e.source !== f.contentWindow) return;
      try { var d = JSON.parse(e.data), i = d.info; } catch (err) { return; }
      if ((d.event === 'onStateChange' && i === 1) || (i && i.playerState === 1)) done();
    }
    f.src = play.dataset.src;
    f.title = 'Watch Our Video';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    window.addEventListener('message', heard);
    f.addEventListener('load', function () { f.contentWindow.postMessage('{"event":"listening","id":1}', '*'); });
    play.setAttribute('data-loading', '');
    play.parentNode.insertBefore(f, play);
    timer = setTimeout(done, 6000);
  }, { once: true });

  var pills = document.querySelectorAll('.choices button'), people = document.querySelectorAll('#people li');
  pills.forEach(function (b) { b.addEventListener('click', function () {
    var filter = b.dataset.f;
    people.forEach(function (p) { p.hidden = filter !== 'all' && p.dataset.g.split(' ').indexOf(filter) < 0; });
    pills.forEach(function (i) { i.setAttribute('aria-pressed', i === b); });
  }); });

  var dlg = document.getElementById('bio'), last = null;
  people.forEach(function (card) { card.querySelector('.p-open').addEventListener('click', function () {
    var t = card.querySelector('template'); last = this;
    dlg.querySelector('#bio-name').textContent = card.querySelector('.p-name').textContent;
    var tmp = document.createElement('div'); tmp.innerHTML = t.dataset.sub;
    var sub = dlg.querySelector('.bio-cred'); sub.replaceChildren.apply(sub, Array.from(tmp.childNodes));
    var img = new Image(); img.src = t.dataset.photo; img.alt = '';
    dlg.querySelector('.bio-photo').replaceChildren(img);
    dlg.querySelector('.bio-body').replaceChildren(t.content.cloneNode(true));
    dlg.showModal(); dlg.scrollTop = 0;
  }); });
  dlg.querySelector('.bio-close').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { if (last) last.focus({ preventScroll: true }); });

  var map = document.getElementById('office-map'), dir = document.getElementById('directions'), picks = document.querySelectorAll('.map-pick');
  picks.forEach(function (b) { b.addEventListener('click', function () {
    if (b.getAttribute('aria-pressed') === 'true') return;
    map.src = 'https://www.google.com/maps?q=' + b.dataset.q + '&z=15&output=embed';
    map.title = b.dataset.title;
    dir.href = b.dataset.dir;
    dir.setAttribute('aria-label', b.dataset.to);
    picks.forEach(function (o) {
      var on = o === b, text = on ? 'Shown on map' : 'Show on map';
      o.setAttribute('aria-pressed', on);
      o.querySelector('.mp-label').textContent = text;
      o.setAttribute('aria-label', o.getAttribute('aria-label').replace(/^[^,]+/, text));
    });
  }); });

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
