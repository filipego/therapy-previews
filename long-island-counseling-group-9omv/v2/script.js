/* The Long Island Counseling Group, Version 2 (same as Version 1): phone menu, the concept contact form, the two-office map switch and the
   hero slideshow (from f-v1 via Talking Works v1). */
(function () {
  var btn = document.querySelector('.menu-toggle');
  var nav = document.getElementById('main-nav');
  btn.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a') && nav.classList.contains('is-open')) btn.click();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { btn.click(); btn.focus(); }
  });

  // contact form: concept only, never sends
  var form = document.getElementById('contact-form');
  var note = document.getElementById('form-note');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    form.querySelectorAll('[required]').forEach(function (f) {
      var bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute('aria-invalid', bad);
      document.getElementById(f.id + '-error').hidden = !bad;
      if (bad && ok) { f.focus(); ok = false; }
    });
    note.textContent = 'This form is a design concept and does not send messages.';
  });
})();

/* One map for their two offices. Each address switches the map to that office. */
(function () {
  var map = document.getElementById('office-map');
  var picks = document.querySelectorAll('.map-pick');
  if (!map || !picks.length) return;
  picks.forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.getAttribute('aria-pressed') === 'true') return;
      map.src = 'https://www.google.com/maps?q=' + b.dataset.q + '&z=15&output=embed';
      map.title = 'Map showing ' + b.dataset.q.split('%2C')[0].replace(/\+/g, ' ');
      picks.forEach(function (o) {
        var on = o === b;
        o.setAttribute('aria-pressed', on ? 'true' : 'false');
        o.querySelector('.mp-label').textContent = on ? 'Shown on map' : 'Show on map';
      });
    });
  });
})();

(function () {
  // hero slideshow (Talking Works v1): their four homepage photos stacked, the next fades in as the old fades out, looping.
  // Timing in styles.css (--slide-every, --slide-fade). Pauses on hover and keyboard focus, has a pause button, stops in
  // a background tab; with reduced motion it stays on slide 1 and the button is hidden.
  var show = document.querySelector('.slides');
  if (!show) return;
  // owner: no controls and no pause on hover; it just fades every few seconds (reduced motion: stays on slide 1)
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var slides = show.querySelectorAll('.slide'), cur = 0, timer = null;
  var every = parseFloat(getComputedStyle(show).getPropertyValue('--slide-every')) || 6000;
  function next() {
    slides[cur].classList.remove('is-on'); slides[cur].setAttribute('aria-hidden', 'true');
    cur = (cur + 1) % slides.length;
    slides[cur].classList.add('is-on'); slides[cur].removeAttribute('aria-hidden');
  }
  function start() {
    clearInterval(timer);
    timer = document.hidden ? null : setInterval(next, every);
  }
  document.addEventListener('visibilitychange', start);
  start();
})();

/* owner: map bottom level with the "United Healthcare" insurance row on desktop */
(function(){
  var map=document.querySelector('.st-map');
  var row=[].slice.call(document.querySelectorAll('#contact .check')).filter(function(l){return /United Healthcare/.test(l.textContent);})[0];
  return; /* owner: replaced by the shorter map rule at the end of this file */
  if(!map||!row)return;
  function fit(){
    if(window.innerWidth<1021){map.style.removeProperty('--map-h');return;}
    map.style.removeProperty('--map-h');
    var h=row.getBoundingClientRect().bottom-map.getBoundingClientRect().top;
    if(h>240)map.style.setProperty('--map-h',Math.round(h)+'px');
  }
  fit();window.addEventListener('load',fit);window.addEventListener('resize',fit);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);
})();

/* Version 2: no lone word on the last line of a checkbox label or a team name (the last two words stay together) */
(function(){
  document.querySelectorAll('#contact .check span, .tm-name').forEach(function(s){
    if (s.children.length) {   // a name with a hyphenated surname: keep the word before it with it
      var nb = s.querySelector('.nb:last-child');
      var prev = nb && nb.previousSibling;
      if (prev && prev.nodeType === 3) {
        var m = prev.data.match(/^(.*\s)(\S+)\s$/);
        if (m) { prev.data = m[1]; nb.textContent = m[2] + ' ' + nb.textContent; }
      }
      return;
    }
    var w = s.textContent.split(' ');
    if (w.length < 3) return;
    var tail = w.splice(-2).join(' ');
    s.textContent = w.join(' ') + ' ';
    var k = document.createElement('span'); k.className = 'nb'; k.textContent = tail; s.appendChild(k);
  });
})();

/* Version 2: the required star never sits alone on a line (it stays with the word before it) */
(function(){
  document.querySelectorAll('#contact legend .req, #contact label .req').forEach(function(r){
    var prev = r.previousSibling;
    if (!prev || prev.nodeType !== 3) return;
    var m = prev.data.match(/^(.*\s)?(\S+)\s$/);
    if (!m) return;
    prev.data = m[1] || '';
    var k = document.createElement('span'); k.className = 'nb';
    k.appendChild(document.createTextNode(m[2] + ' ')); r.parentNode.insertBefore(k, r); k.appendChild(r);
  });
})();

/* Version 2: a director's surname and license stay together on phones (no lone "LMHC-D") */
(function(){
  document.querySelectorAll('.sign-name').forEach(function(s){
    var nb = s.querySelector('.nb'), last = s.lastChild;
    if (!nb || !last || last.nodeType !== 3) return;
    var k = document.createElement('span'); k.className = 'nb';
    s.insertBefore(k, nb); k.appendChild(nb); k.appendChild(last);
  });
})();
/* owner: map no longer runs down the whole form: it ends level with the bottom of the "Preferred Therapist" group (about v1's height) */
(function(){
  var map=document.querySelector('#contact .st-map'); if(!map) return;
  function target(){ var fs=document.querySelectorAll('#contact form .checks'); return fs[0]; }
  function fit(){
    var t=target(); if(!t) return;
    if(window.innerWidth<1021){map.style.removeProperty('--map-h');return;}
    var h=t.getBoundingClientRect().bottom-map.getBoundingClientRect().top;
    if(h>240) map.style.setProperty('--map-h',Math.round(h)+'px');
  }
  window.addEventListener('load',fit); window.addEventListener('resize',fit);
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(fit);
  setTimeout(fit,400);
})();
