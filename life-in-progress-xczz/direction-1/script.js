(function () {
  var root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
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

  one(".lang").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (b) $("button", this).forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
  });

  var btn = one(".menu-btn"), word = one(".menu-word"), menu = one("#menu"), main = one("main"), foot = one(".foot"), news = one(".news");
  var band = document.createElement("div"), pic = one(".bay .scene").cloneNode(true);
  band.className = "m-bay";
  band.setAttribute("aria-hidden", "true");
  one("img", pic).alt = "";
  band.appendChild(pic);
  menu.appendChild(band);
  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    menu.toggleAttribute("data-open", open);
    btn.setAttribute("aria-expanded", open);
    word.textContent = open ? "Close" : "Menu";
    menu.inert = !open;
    main.inert = foot.inert = news.inert = open;
    if (open) { menu.scrollTop = 0; band.classList.toggle("short", phone.matches && band.clientHeight < root.clientWidth * 0.83); }
  }
  btn.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
  });
  matchMedia("(min-width:1001px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  (function () {
    var line = one(".grow"), stages = $(".stage", line), wait = 0, seen = true;
    if (still) return;
    function at(el) { return +el.dataset.at; }
    function step() {
      line.classList.add("go");
      stages.forEach(function (el) { el.dataset.at = at(el) + 1; });
      setTimeout(function () {
        line.classList.remove("go");
        stages.forEach(function (el) { if (at(el) === 5) el.dataset.at = 0; });
      }, 1800);
    }
    function run() { clearInterval(wait); wait = seen && !document.hidden ? setInterval(step, 4800) : 0; }
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; run(); }).observe(line);
    document.addEventListener("visibilitychange", run);
  })();

  var list = one(".people"), people = $(".who", list), status = one(".status"), all = one(".all-btn"), busy = [];
  var glide = "cubic-bezier(.3,.05,.12,1)", phone = matchMedia("(max-width:760px)");
  function shown() { return people.filter(function (p) { return p.offsetParent !== null; }); }
  function steps() {
    var cols = getComputedStyle(list).gridTemplateColumns.split(" ").length;
    people.filter(function (p) { return !p.hidden; }).forEach(function (p, i) { p.classList.toggle("low", (i % cols) % 2 === 1); });
  }
  function change(edit) {
    busy.forEach(function (a) { a.cancel(); });
    busy = [];
    list.classList.add("in");
    if (still) { edit(); steps(); return; }
    var before = new Map(), high = list.offsetHeight;
    shown().forEach(function (p) { before.set(p, [p.offsetLeft, p.offsetTop]); });
    edit();
    steps();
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
        people.forEach(function (p) {
          p.hidden = !(v === "all" || p.dataset.groups.split(" ").indexOf(v) > -1);
          if (!p.hidden) n += 1;
        });
        count();
      });
      status.textContent = v === "all" ? "Showing all 28 clinicians." : "Showing " + n + " of 28 clinicians.";
    });
  });
  list.classList.add("is-short");
  all.addEventListener("click", function () { change(function () { list.classList.remove("is-short"); count(); }); });
  window.addEventListener("resize", function () { count(); steps(); });
  count();
  steps();

  var dlg = one("#bio"), opener = null;
  people.forEach(function (p) {
    one(".who-open", p).addEventListener("click", function () {
      var t = one("template", p);
      opener = this;
      one("#bio-name").textContent = this.textContent;
      one(".bio-cred", dlg).textContent = t.dataset.lic;
      one(".bio-photo", dlg).replaceChildren(one("img", p).cloneNode());
      one(".bio-body", dlg).replaceChildren(t.content.cloneNode(true));
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  one(".fi-open").addEventListener("click", function (e) {
    e.preventDefault();
    var f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/tRCtCOrf66E?autoplay=1";
    f.title = "Video: Life in Progress Mental Health Counseling Center";
    f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    f.referrerPolicy = "strict-origin-when-cross-origin";
    f.allowFullscreen = true;
    this.replaceWith(f);
    f.focus();
  });

  var map = one("#office-map"), box = one(".map-box"), picks = $(".map-pick"), slow = 0;
  map.addEventListener("load", function () { clearTimeout(slow); box.classList.remove("load"); });
  picks.forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.getAttribute("aria-pressed") === "true") return;
      box.classList.add("load");
      slow = setTimeout(function () { box.classList.remove("load"); }, 4000);
      map.src = "https://www.google.com/maps?q=" + b.dataset.q + "&z=15&output=embed";
      map.title = b.dataset.title;
      picks.forEach(function (o) {
        o.setAttribute("aria-pressed", o === b);
        one(".mp-label", o).textContent = o === b ? "Shown on map" : "Show on map";
      });
    });
  });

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
