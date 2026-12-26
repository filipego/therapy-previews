(function () {
  var root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var phone = matchMedia("(max-width:760px)");
  var glide = "cubic-bezier(.3,.05,.12,1)";
  var $ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var one = function (s, c) { return (c || document).querySelector(s); };

  var last = window.scrollY;
  function stuck() { root.classList.toggle("is-stuck", window.scrollY > 8); }
  window.addEventListener("scroll", function () {
    var y = Math.max(0, window.scrollY);
    stuck();
    if (Math.abs(y - last) < 6) return;
    root.classList.toggle("is-down", y > last && y > 120);
    last = y;
  }, { passive: true });
  stuck();

  var btn = one(".menu-btn"), word = one(".menu-word"), menu = one("#menu"), main = one("main"), foot = one(".foot");
  var band = document.createElement("div");
  band.className = "m-street";
  band.setAttribute("aria-hidden", "true");
  band.innerHTML = one(".street-in").innerHTML;
  menu.appendChild(band);
  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    menu.toggleAttribute("data-open", open);
    btn.setAttribute("aria-expanded", open);
    word.textContent = open ? "Close" : "Menu";
    menu.inert = !open;
    main.inert = foot.inert = open;
    if (open) menu.scrollTop = 0;
  }
  btn.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
  });
  matchMedia("(min-width:1001px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  var svs = $(".sv");
  svs.forEach(function (li) {
    one(".sv-name", li).addEventListener("click", function () {
      var was = li.classList.contains("open");
      if (phone.matches) li.classList.toggle("open", !was);
      else if (!was) {
        var deck = one(".deck"), h = deck.offsetHeight, fold = function (o) { return one(".sv-say>div", o).scrollHeight; };
        var now = h - fold(one(".sv.open")) + fold(li);
        svs.forEach(function (o) { o.classList.toggle("open", o === li); });
        if (!still) deck.animate([{ height: h + "px" }, { height: now + "px" }], { duration: 950, easing: glide });
      }
      svs.forEach(function (o) { one(".sv-name", o).setAttribute("aria-expanded", o.classList.contains("open")); });
    });
  });
  phone.addEventListener("change", function () {
    if (!phone.matches) { var first = one(".sv.open") || svs[0]; svs.forEach(function (o) { o.classList.toggle("open", o === first); one(".sv-name", o).setAttribute("aria-expanded", o === first); }); }
  });

  var list = one(".people"), people = $(".who", list), status = one(".status"), all = one(".all-btn"), busy = [];
  var names = { lcsw: "LCSW", lmsw: "LMSW", mhc: "MHC", lmft: "LMFT" };
  function shown() { return people.filter(function (p) { return p.offsetParent !== null; }); }
  function change(edit) {
    busy.forEach(function (a) { a.cancel(); });
    busy = [];
    list.classList.add("in");
    if (still) { edit(); return; }
    var before = new Map(), high = list.offsetHeight;
    shown().forEach(function (p) { before.set(p, [p.offsetLeft, p.offsetTop]); });
    edit();
    var now = list.offsetHeight;
    shown().forEach(function (p) {
      var was = before.get(p), a;
      if (was) {
        var dx = was[0] - p.offsetLeft, dy = was[1] - p.offsetTop;
        if (!dx && !dy) return;
        a = p.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }], { duration: 850, easing: glide });
      } else a = p.animate([{ opacity: 0, transform: "translateY(22px)" }, { opacity: 1, transform: "none" }], { duration: 750, delay: 160, easing: glide, fill: "backwards" });
      busy.push(a);
    });
    if (now !== high) busy.push(list.animate([{ height: high + "px" }, { height: now + "px" }], { duration: 850, easing: glide }));
  }
  function count() {
    var many = people.filter(function (p) { return !p.hidden; }).length;
    all.hidden = !list.classList.contains("is-short") || many <= 12 || !phone.matches;
  }
  $(".picks input").forEach(function (input) {
    input.addEventListener("change", function () {
      var v = input.value, n = 0;
      change(function () {
        people.forEach(function (p) { p.hidden = !(v === "all" || p.dataset.license === v); if (!p.hidden) n += 1; });
        count();
      });
      status.textContent = v === "all" ? "Showing all 17 team members." : "Showing " + n + " " + names[v] + " team member" + (n === 1 ? "." : "s.");
    });
  });
  list.classList.add("is-short");
  all.addEventListener("click", function () { change(function () { list.classList.remove("is-short"); count(); }); });
  window.addEventListener("resize", count);
  count();

  var dlg = one("#bio"), opener = null;
  people.forEach(function (p) {
    one(".who-open", p).addEventListener("click", function () {
      var t = one("template", p).content, img = one(".who-ph img", p);
      opener = this;
      one("#bio-name").textContent = this.textContent;
      one(".bio-cred", dlg).innerHTML = one("[data-cred]", t).innerHTML;
      one(".bio-photo", dlg).replaceChildren();
      if (img) one(".bio-photo", dlg).appendChild(img.cloneNode());
      one(".bio-body", dlg).innerHTML = one("[data-body]", t).innerHTML;
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  var ways = $(".way"), row = one(".plan-row"), plans = $(".plan"), box = one(".plans"), way = 0;
  function fit() { box.style.height = phone.matches ? plans[way].offsetHeight + "px" : ""; }
  function pay(i, focus) {
    way = i;
    row.style.transform = i ? "translateX(" + -100 * i + "%)" : "";
    ways.forEach(function (b, k) { b.setAttribute("aria-selected", k === i); b.tabIndex = k === i ? 0 : -1; });
    plans.forEach(function (p, k) { p.inert = k !== i; });
    if (focus) ways[i].focus();
    fit();
  }
  ways.forEach(function (b, i) {
    b.addEventListener("click", function () { pay(i); });
    b.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (d) { e.preventDefault(); pay((i + d + ways.length) % ways.length, true); }
    });
  });
  window.addEventListener("resize", fit);
  if (document.fonts) document.fonts.ready.then(fit);
  pay(0);

  var map = one("#office-map"), frame = one(".map-box"), stage = one(".stage"), picks = $(".map-pick"), shots = $(".shot"), slow = 0, here = 0;
  map.addEventListener("load", function () { clearTimeout(slow); frame.classList.remove("load"); });
  function show(i) {
    if (i === here) return;
    var from = shots[here], to = shots[i], way = i > here ? 1 : -1, b = picks[i];
    here = i;
    shots.forEach(function (s) { s.getAnimations().forEach(function (a) { a.cancel(); }); s.classList.toggle("on", s === to); s.setAttribute("aria-hidden", s !== to); });
    if (!still) {
      to.loading = "eager";
      to.animate([{ transform: "translateX(" + 100 * way + "%)" }, { transform: "none" }], { duration: 950, easing: glide });
      from.animate([{ transform: "none", visibility: "visible" }, { transform: "translateX(" + -100 * way + "%)", visibility: "visible" }], { duration: 950, easing: glide });
    }
    frame.classList.add("load");
    slow = setTimeout(function () { frame.classList.remove("load"); }, 4000);
    map.src = "https://www.google.com/maps?q=" + b.dataset.q + "&z=14&output=embed";
    map.title = b.dataset.title;
    picks.forEach(function (o, k) { o.setAttribute("aria-pressed", k === i); o.textContent = k === i ? "Shown on map" : "Show on map"; });
    var r = frame.getBoundingClientRect();
    if (r.top < 80 || r.bottom > innerHeight) window.scrollTo({ top: window.scrollY + r.top - 104, behavior: still ? "auto" : "smooth" });
  }
  picks.forEach(function (b, i) { b.addEventListener("click", function () { show(i); }); });

  var form = one("#contact-form"), note = one(".send-note", form);
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = true;
    $("[required]", form).forEach(function (f) {
      var no = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute("aria-invalid", no);
      document.getElementById(f.id + "-error").hidden = !no;
      if (no && ok) { f.focus(); ok = false; }
    });
    note.textContent = ok ? "This form is a design concept and does not send messages." : "";
  });
  form.addEventListener("input", function (e) {
    note.textContent = "";
    e.target.removeAttribute("aria-invalid");
    var er = document.getElementById(e.target.id + "-error");
    if (er) er.hidden = true;
  });

  (function (els) {
    var asked = false, rest = 0;
    function look(stopped) {
      asked = false;
      var high = innerHeight, bottom = window.scrollY + high >= root.scrollHeight - 4;
      els.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = el.getBoundingClientRect(), seen = Math.min(high, r.bottom) - Math.max(0, r.top);
        if (!r.height || seen <= 0) return;
        if (seen / Math.min(r.height, high * 0.8) >= (stopped ? 0.12 : innerWidth <= 760 ? 0.18 : 0.32) || bottom) el.classList.add("in");
      });
    }
    function ask() {
      if (!asked) { asked = true; requestAnimationFrame(function () { look(false); }); }
      clearTimeout(rest);
      rest = setTimeout(function () { look(true); }, 350);
    }
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    new ResizeObserver(ask).observe(document.body);
    var gone = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var r = e.boundingClientRect;
        if (still || e.isIntersecting || !r.height) return;
        if (r.top >= innerHeight) e.target.classList.remove("in");
      });
    }, { rootMargin: "40px 0px 40px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  })($("[data-seen]"));

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }).observe(one(".copy"));
})();
