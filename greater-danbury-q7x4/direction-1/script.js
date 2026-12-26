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
  $(".land .green").forEach(function (g) { land.appendChild(g.cloneNode(true)); });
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

  Scenes.start();
  if (!still) {
    var words = $(".day-w"), days = Scenes.live.filter(function (l) { return l.kind === "wide" || l.kind === "slim"; }), clock = 4.7, before = performance.now();
    setInterval(function () {
      var now = performance.now(), t = -1;
      days.forEach(function (d) { t = Math.max(t, d.now()); });
      clock = t >= 0 ? t : clock + (now - before) / 1000;
      before = now;
      var p = Scenes.part(clock);
      words.forEach(function (w, i) { w.classList.toggle("on", i === p); });
    }, 300);
  }

  if (!still) {
    var names = $(".ex li"), reading = false;
    var read = function () {
      reading = false;
      var h = window.innerHeight, end = names[names.length - 1].getBoundingClientRect().bottom < h - 20, wait = 0;
      names.forEach(function (n) {
        if (n.classList.contains("on") || n.dataset.soon) return;
        if (n.getBoundingClientRect().top < h * 0.72) n.classList.add("on");
        else if (end) { n.dataset.soon = 1; setTimeout(function () { n.classList.add("on"); }, wait += 160); }
      });
    };
    window.addEventListener("scroll", function () { if (!reading) { reading = true; requestAnimationFrame(read); } }, { passive: true });
    window.addEventListener("resize", read);
    read();
  }

  var grid = one(".tm[data-seen]"), plain = one(".tm-plain"), people = $(".who"), line = one(".tm-now"), more = one(".tm-more");
  function columns() { return getComputedStyle(grid).gridTemplateColumns.split(" ").length; }
  function place() {
    var n = columns();
    $(".who:not([hidden])", grid).forEach(function (p, i) { p.style.setProperty("--c", i % n + Math.floor(i / n) * 0.8); });
  }
  function openAll() { grid.classList.add("all"); plain.classList.add("on"); more.hidden = true; }
  more.addEventListener("click", function () {
    var first = $(".who", grid)[8];
    openAll();
    one(".who-open", first) && one(".who-open", first).focus({ preventScroll: true });
  });
  $(".tm-by input").forEach(function (r) {
    r.addEventListener("change", function () {
      var k = r.value, n = 0, name = r.nextElementSibling.firstChild.textContent.trim();
      people.forEach(function (p) { p.hidden = k !== "all" && p.dataset.lic !== k; if (!p.hidden) n++; });
      if (k !== "all") openAll();
      plain.hidden = !$(".who:not([hidden])", plain).length;
      line.textContent = k === "all" ? "Showing all " + n + " team members." : "Showing " + n + " " + name + (n === 1 ? " team member." : " team members.");
      place();
      grid.classList.add("in");
      grid.classList.remove("swap");
      void grid.offsetWidth;
      grid.classList.add("swap");
    });
  });
  window.addEventListener("resize", place);
  place();

  var dlg = one("#bio"), opener = null;
  people.forEach(function (p) {
    var b = one(".who-open", p);
    if (!b) return;
    b.addEventListener("click", function () {
      opener = b;
      one("#bio-name").textContent = b.textContent;
      one(".bio-cred", dlg).replaceChildren.apply(one(".bio-cred", dlg), $(".who-t p", p).map(function (c) { return c.cloneNode(true); }));
      var im = one("img", p), box = one(".bio-photo", dlg);
      if (im) { im = im.cloneNode(); im.loading = "eager"; box.replaceChildren(im); } else box.replaceChildren();
      one(".bio-body", dlg).replaceChildren(one(".t-bio", p).content.cloneNode(true));
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  (function (els) {
    var asked = false, wait = 0;
    function look(stopped) {
      asked = false;
      var high = innerHeight, bottom = window.scrollY + high >= root.scrollHeight - 4;
      els.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = el.getBoundingClientRect(), seen = Math.min(high, r.bottom) - Math.max(0, r.top);
        if (!r.height || seen <= 0) return;
        if (seen / Math.min(r.height, high * 0.8) >= (stopped ? 0.15 : innerWidth <= 760 ? 0.22 : 0.36) || bottom) el.classList.add("in");
      });
    }
    function ask() {
      if (!asked) { asked = true; requestAnimationFrame(function () { look(false); }); }
      clearTimeout(wait);
      wait = setTimeout(function () { look(true); }, 350);
    }
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    new ResizeObserver(ask).observe(document.body);
    var gone = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var r = e.boundingClientRect;
        if (still || e.isIntersecting || !r.height) return;
        if (r.top >= innerHeight) { e.target.classList.remove("in"); e.target.classList.remove("swap"); }
      });
    }, { rootMargin: "40px 0px 40px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  })($("[data-seen]"));

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }).observe(one(".land"));
})();
