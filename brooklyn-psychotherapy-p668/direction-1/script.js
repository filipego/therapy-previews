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

  var btn = one(".menu-btn"), word = one(".menu-word"), menu = one("#menu"), main = one("main"), foot = one(".foot");
  var land = document.createElement("div");
  land.className = "m-land";
  land.setAttribute("aria-hidden", "true");
  $(".scene", foot).forEach(function (s) { land.appendChild(s.cloneNode(true)); });
  menu.appendChild(land);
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

  var list = one(".people"), people = $(".who", list), status = one(".status"), all = one(".all-btn"), busy = [];
  var glide = "cubic-bezier(.3,.05,.12,1)";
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
    all.hidden = !list.classList.contains("is-short") || many <= 12 || !matchMedia("(max-width:760px)").matches;
  }
  function filter(v) {
    var n = 0;
    change(function () {
      people.forEach(function (p) {
        p.hidden = !(v === "all" || p.dataset.groups.split(" ").indexOf(v) > -1);
        if (!p.hidden) n += 1;
      });
      count();
    });
    status.textContent = v === "all" ? "Showing all 50 therapists." : "Showing " + n + " of 50 therapists.";
  }
  $(".picks input").forEach(function (input) { input.addEventListener("change", function () { filter(input.value); }); });
  $("[data-show]").forEach(function (a) {
    a.addEventListener("click", function () {
      var input = one('.picks input[value="' + a.dataset.show + '"]');
      if (!input.checked) { input.checked = true; filter(input.value); }
    });
  });
  list.classList.add("is-short");
  all.addEventListener("click", function () { change(function () { list.classList.remove("is-short"); count(); }); });
  window.addEventListener("resize", count);
  count();

  var dlg = one("#bio"), opener = null;
  function show(p, from) {
    var t = one("template", p);
    opener = from;
    one("#bio-name").textContent = one(".who-open", p).textContent;
    one(".bio-cred", dlg).textContent = t.dataset.role;
    one(".bio-photo", dlg).replaceChildren(one("img", p).cloneNode());
    one(".bio-body", dlg).replaceChildren(t.content.cloneNode(true));
    dlg.showModal();
    dlg.scrollTop = 0;
  }
  people.forEach(function (p) { one(".who-open", p).addEventListener("click", function () { show(p, this); }); });
  one(".sign-open").addEventListener("click", function () { show(document.getElementById(this.dataset.who), this); });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  var map = one("#office-map"), picks = $(".map-pick");
  picks.forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.getAttribute("aria-pressed") === "true") return;
      map.src = "https://www.google.com/maps?q=" + b.dataset.q + "&z=15&output=embed";
      map.title = "Map showing " + b.dataset.q.split("%2C")[0].replace(/\+/g, " ");
      picks.forEach(function (o) {
        o.setAttribute("aria-pressed", o === b);
        one(".mp-label", o).textContent = o === b ? "Shown on map" : "Show on map";
      });
    });
  });

  var form = one(".ct-form"), note = one(".send-note", form);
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

  $(".plans").forEach(function (u) {
    var li = u.children, half = getComputedStyle(u).columnCount === "2" ? Math.ceil(li.length / 2) : li.length;
    $("li", u).forEach(function (l, i) { l.firstElementChild.style.setProperty("--d", (i % half) * 70 + (i >= half ? 120 : 0) + "ms"); });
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
        if (seen / Math.min(r.height, high * 0.8) >= (stopped ? 0.15 : innerWidth <= 760 ? 0.2 : 0.4) || bottom) el.classList.add("in");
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
