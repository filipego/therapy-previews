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

  var dd = one(".dd"), ddTop = one(".dd-btn"), wait = 0;
  function more(open) { clearTimeout(wait); dd.classList.toggle("open", open); ddTop.setAttribute("aria-expanded", open); }
  dd.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") more(true); });
  dd.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") wait = setTimeout(function () { more(false); }, 240); });
  ddTop.addEventListener("click", function () { more(!dd.classList.contains("open") || (ddTop.matches(":hover") && matchMedia("(hover:hover)").matches)); });
  dd.addEventListener("focusout", function (e) { if (!dd.contains(e.relatedTarget)) more(false); });
  one(".dd-panel").addEventListener("click", function (e) { if (e.target.closest("a")) more(false); });
  document.addEventListener("click", function (e) { if (!dd.contains(e.target)) more(false); });

  var btn = one(".menu-btn"), word = one(".menu-word"), menu = one("#menu"), main = one("main"), foot = one(".foot");
  var town = one(".river");
  if (town) {
    var land = document.createElement("div");
    land.className = "m-land";
    land.setAttribute("aria-hidden", "true");
    land.appendChild(town.cloneNode(true)).removeAttribute("role");
    menu.appendChild(land);
  }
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
    if (e.key !== "Escape") return;
    if (root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
    else if (dd.classList.contains("open")) { if (dd.contains(document.activeElement)) ddTop.focus(); more(false); }
  });
  matchMedia("(min-width:1001px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  (function () {
    var walk = one(".walk"), stop = 0, timer = 0, run = 0, held = false, seen = false;
    function phone() { return innerWidth <= 760; }
    function step() { return walk.scrollWidth - walk.clientWidth; }
    function go() {
      if (!phone() || held || !seen || still || root.classList.contains("menu-open")) return next();
      stop = 1 - stop;
      var from = walk.scrollLeft, to = step() * stop, t0 = performance.now(), ms = 1500;
      cancelAnimationFrame(run);
      (function tick(t) {
        if (held) return next();
        var p = Math.min(1, Math.max(0, (t - t0) / ms)), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        walk.scrollLeft = from + (to - from) * e;
        if (p < 1) run = requestAnimationFrame(tick); else next();
      })(t0);
    }
    function next() { clearTimeout(timer); timer = setTimeout(go, 4200); }
    walk.addEventListener("pointerdown", function () { held = true; cancelAnimationFrame(run); clearTimeout(timer); });
    walk.addEventListener("touchend", function () { clearTimeout(timer); timer = setTimeout(function () {
      held = false;
      if (phone()) { stop = Math.max(0, Math.min(1, Math.round(walk.scrollLeft / step()))); walk.scrollTo({ left: step() * stop, behavior: "smooth" }); }
      next();
    }, 900); }, { passive: true });
    window.addEventListener("resize", function () { if (phone()) walk.scrollLeft = step() * stop; });
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }, { threshold: .3 }).observe(walk);
    next();
  })();

  var list = one(".mates"), mates = $(".mate"), picks = $(".sift-b"), all = one(".all18"), pick = "all", every = false, FEW = 6;
  function few() { return innerWidth <= 760; }
  function place(move) {
    var n = 0, k = 0;
    mates.forEach(function (m) {
      var hit = pick === "all" || m.dataset.g === pick, was = m.hidden;
      if (hit) n++;
      m.hidden = !hit || (few() && !every && pick === "all" && n > FEW);
      if (move && !m.hidden && !still && (move !== "rest" || was)) m.animate([{ opacity: 0, transform: "translateX(28px)" }, { opacity: 1, transform: "none" }], { duration: 620, delay: 35 * k++, easing: "cubic-bezier(.3,.05,.12,1)", fill: "backwards" });
    });
    all.hidden = !(few() && !every && pick === "all");
    if (move) one(".found").textContent = "Showing " + n + " people.";
  }
  function hold() {
    list.style.minHeight = "";
    if (few()) return place();
    var was = pick; pick = "all"; place(); list.style.minHeight = list.getBoundingClientRect().height + "px"; pick = was; place();
  }
  picks.forEach(function (b) {
    b.addEventListener("click", function () {
      if (pick === b.dataset.f) return;
      pick = b.dataset.f;
      picks.forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
      place(true);
    });
  });
  all.addEventListener("click", function () { every = true; place("rest"); one(".read", mates[FEW]).focus({ preventScroll: true }); });
  var wide = innerWidth;
  window.addEventListener("resize", function () { if (innerWidth !== wide) { wide = innerWidth; hold(); } });
  place(); document.fonts.ready.then(hold);

  var dlg = one("#bio"), pic = one(".bio-pic", dlg), opener = null;
  mates.forEach(function (p) {
    one(".read", p).addEventListener("click", function () {
      opener = this;
      pic.src = one(".mate-pic", p).src;
      one("#bio-name").textContent = this.textContent;
      one(".bio-cred", dlg).innerHTML = one(".role", p).innerHTML;
      one(".bio-body", dlg).replaceChildren(one("template", p).content.cloneNode(true));
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  var box = one(".map-box"), frame = one("iframe", box), shows = $(".show-map"), slow = 0;
  frame.addEventListener("load", function () { clearTimeout(slow); box.classList.remove("load"); });
  shows.forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.getAttribute("aria-pressed") === "true") return;
      shows.forEach(function (x) {
        x.setAttribute("aria-pressed", x === b);
        one(".mp-label", x).textContent = x === b ? "Shown on map" : "Show on map";
      });
      box.classList.add("load");
      clearTimeout(slow); slow = setTimeout(function () { box.classList.remove("load"); }, 2500);
      frame.contentWindow.location.replace(b.dataset.map);
      frame.title = b.dataset.title;
      one(".directions").href = b.dataset.dir;
      var r = box.getBoundingClientRect();
      if (r.top < 90 || r.bottom > innerHeight - 20) box.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
    });
  });

  var form = one(".ct-form"), note = one(".send-note", form);
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = true;
    $("[required]", form).forEach(function (f) {
      var no = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute("aria-invalid", no);
      if (no && ok) { f.focus(); ok = false; }
    });
    note.textContent = ok ? "This form is a design concept and does not send messages." : "Please fill in the highlighted fields.";
  });
  form.addEventListener("input", function (e) { note.textContent = ""; e.target.removeAttribute("aria-invalid"); });

  (function (els) {
    var asked = false, rest = 0;
    function look(stopped) {
      asked = false;
      var high = innerHeight, bottom = window.scrollY + high >= root.scrollHeight - 4;
      els.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = el.getBoundingClientRect(), seen = Math.min(high, r.bottom) - Math.max(0, r.top);
        if (!r.height || seen <= 0) return;
        if (seen / Math.min(r.height, high * 0.8) >= (stopped ? 0.15 : innerWidth <= 760 ? 0.25 : 0.42) || bottom) el.classList.add("in");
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

  var near = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { e.target.classList.toggle("rest", !e.isIntersecting); });
  }, { rootMargin: "300px 0px 300px 0px" });
  $(".walk,.land,.room,.in-cover").forEach(function (d) { near.observe(d); });

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }).observe(one(".copy"));
})();
