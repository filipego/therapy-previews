(function () {
  var root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var one = function (s, c) { return (c || document).querySelector(s); };
  var phone = matchMedia("(max-width:760px)"), glide = "cubic-bezier(.3,.05,.12,1)";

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

  var btn = one(".menu-btn"), word = one(".menu-word"), menu = one("#menu"), main = one("main"), foot = one(".foot"), drawn = one(".street .scene");
  if (drawn) {
    var band = document.createElement("div"), pic = drawn.cloneNode(true);
    band.className = "m-street";
    band.setAttribute("aria-hidden", "true");
    $("img", pic).forEach(function (i) { i.alt = ""; i.removeAttribute("loading"); });
    band.appendChild(pic);
    menu.appendChild(band);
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
    if (e.key === "Escape" && root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
  });
  matchMedia("(min-width:1001px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  function turns(el, wait, step) {
    var t = 0, seen = false;
    function run() { clearTimeout(t); if (seen && !document.hidden) t = setTimeout(function () { step(); run(); }, wait); }
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; run(); }, { threshold: 0.25 }).observe(el);
    document.addEventListener("visibilitychange", run);
    return { restart: run, stop: function () { clearTimeout(t); } };
  }

  (function () {
    var row = one(".open"), wins = $(".win", row), tiles = $("[data-p]", row);
    var parts = [[one(".w0", row), one(".c0", row)], [one(".w1", row), one(".c1", row)], [one(".w2", row), one(".c2", row)]], amount = [1, 0, 0], run = 0;
    function ease(x) {
      var a = 0, b = 1, m = x, k;
      for (k = 0; k < 24; k++) { m = (a + b) / 2; if (3 * m * (1 - m) * (1 - m) * 0.5 + 3 * m * m * (1 - m) * 0.12 + m * m * m < x) a = m; else b = m; }
      return 3 * m * (1 - m) * (1 - m) * 0.03 + 3 * m * m * (1 - m) + m * m * m;
    }
    function open(i) {
      var from = amount.slice(), start = 0;
      row.dataset.at = i;
      cancelAnimationFrame(run);
      run = requestAnimationFrame(function step(now) {
        start = start || now;
        var u = Math.min(1, (now - start) / 1500), e = ease(u), before = 0;
        amount = from.map(function (v, n) { return v + ((n === i ? 1 : 0) - v) * e; });
        parts.forEach(function (p, n) {
          p[0].style.setProperty("--o", amount[n]);
          p.forEach(function (el) { el.style.setProperty("--s", before); });
          before += amount[n];
        });
        if (u < 1) run = requestAnimationFrame(step);
      });
    }
    if (still) return;
    var clock = turns(row, 5000, function () {
      if (!phone.matches) { open((+row.dataset.at + 1) % 3); return; }
      row.classList.add("go");
      tiles.forEach(function (t) { t.dataset.p = +t.dataset.p - 1; });
      setTimeout(function () {
        row.classList.remove("go");
        tiles.forEach(function (t) { if (+t.dataset.p < 0) t.dataset.p = 2; });
      }, 1650);
    });
    wins.forEach(function (w, i) {
      w.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" && !phone.matches) { open(i); clock.stop(); } });
      w.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") clock.restart(); });
    });
  })();

  var list = one(".people"), people = $(".who", list), status = one(".status"), all = one(".all-btn"), busy = [];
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
      status.textContent = v === "all" ? "Showing all 36 therapists." : "Showing " + n + " of 36 therapists.";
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
      one("#bio-name").textContent = t.dataset.name;
      one(".bio-cred", dlg).textContent = t.dataset.role;
      one(".bio-photo", dlg).replaceChildren(one("img", p).cloneNode());
      one(".bio-body", dlg).replaceChildren(t.content.cloneNode(true));
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  (function () {
    var row = one(".svc"), cards = $(".svc-one", row), ways = $(".round"), from = 0, at = 0, down = false, moved = false;
    function ends() {
      var max = row.scrollWidth - row.clientWidth - 4;
      ways[0].disabled = row.scrollLeft < 4;
      ways[1].disabled = row.scrollLeft > max;
    }
    ways.forEach(function (b) {
      b.addEventListener("click", function () {
        var way = +b.dataset.way, pad = parseFloat(getComputedStyle(row).paddingLeft), x = row.scrollLeft;
        var spots = cards.map(function (c) { return c.offsetLeft - row.offsetLeft - pad; });
        var to = way > 0 ? spots.find(function (s) { return s > x + 8; }) : spots.reverse().find(function (s) { return s < x - 8; });
        row.scrollTo({ left: to === undefined ? (way > 0 ? row.scrollWidth : 0) : to, behavior: still ? "auto" : "smooth" });
      });
    });
    row.addEventListener("scroll", ends, { passive: true });
    window.addEventListener("resize", ends);
    row.addEventListener("dragstart", function (e) { e.preventDefault(); });
    row.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse" && e.button === 0) { down = true; moved = false; from = e.clientX; at = row.scrollLeft; } });
    window.addEventListener("pointermove", function (e) {
      if (!down || (!moved && Math.abs(e.clientX - from) < 6)) return;
      moved = true;
      row.classList.add("grab");
      row.scrollLeft = at - (e.clientX - from);
    });
    window.addEventListener("pointerup", function () { down = false; row.classList.remove("grab"); });
    row.addEventListener("click", function (e) { if (moved) { e.preventDefault(); moved = false; } }, true);
    ends();
  })();

  (function () {
    var box = one(".state"), ring = one(".ring"), towns = $(".town"), offices = $(".office"), shots = $(".shot-in img"), cap = one(".shot figcaption"), cur = 0, turn = 0, runs = [];
    function spot(i) {
      var a = towns[0], b = towns[i];
      ring.style.transform = "translate(" + (b.offsetLeft - a.offsetLeft) + "px," + (b.offsetTop - a.offsetTop) + "px)";
    }
    function go(i) {
      if (i === cur) return;
      var old = shots[cur], now = shots[i], back = towns[i].offsetLeft < towns[cur].offsetLeft;
      runs.forEach(function (r) { r.finish(); });
      runs = [];
      turn += back ? -360 : 360;
      ring.firstElementChild.style.rotate = turn + "deg";
      now.classList.add("on");
      cur = i;
      spot(i);
      towns.forEach(function (t, n) { t.setAttribute("aria-pressed", n === i); });
      cap.textContent = towns[i].textContent;
      if (still) { old.classList.remove("on"); return; }
      var t = { duration: 1250, easing: "cubic-bezier(.5,.03,.12,1)" };
      runs = [now.animate([{ transform: "translateX(103%)" }, { transform: "none" }], t), old.animate([{ transform: "none" }, { transform: "translateX(-103%)" }], t),
        cap.animate([{ opacity: 0, transform: "translateX(40px)" }, { opacity: 1, transform: "none" }], { duration: 900, delay: 250, easing: glide, fill: "backwards" })];
      runs[1].onfinish = function () { old.classList.remove("on"); };
    }
    shots.forEach(function (s) { s.loading = "eager"; });
    var clock = still ? null : turns(one(".tour"), 4200, function () { go((cur + 1) % 6); });
    function choose(i) { go(i); if (clock) clock.restart(); }
    towns.forEach(function (t, i) { t.addEventListener("click", function () { choose(i); }); });
    offices.forEach(function (o, i) { o.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") choose(i); }); });
    window.addEventListener("resize", function () { ring.style.transition = "none"; spot(cur); requestAnimationFrame(function () { ring.style.transition = ""; }); });
  })();

  var map = one("#office-map"), box = one(".map-box"), picks = $(".map-pick"), slow = 0;
  map.addEventListener("load", function () { clearTimeout(slow); box.classList.remove("load"); });
  picks.forEach(function (b) {
    b.addEventListener("click", function () {
      var r = box.getBoundingClientRect();
      if (r.top > innerHeight - 160 || r.bottom < 160) box.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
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

  var form = one("#contact-form"), note = one("#form-note");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var first = null, kind = one("input[name=kind]:checked", form);
    $("input[required]:not([type=radio])", form).forEach(function (f) {
      var no = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute("aria-invalid", no);
      document.getElementById(f.id + "-error").hidden = !no;
      if (no && !first) first = f;
    });
    one("#f-kind-error").hidden = !!kind;
    if (!kind && !first) first = one("input[name=kind]", form);
    if (first) first.focus();
    note.textContent = first ? "" : "This form is a design concept and does not send messages.";
  });
  form.addEventListener("input", function (e) {
    note.textContent = "";
    e.target.removeAttribute("aria-invalid");
    var er = document.getElementById((e.target.type === "radio" ? "f-kind" : e.target.id) + "-error");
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
        if (seen / Math.min(r.height, high * 0.8) >= (stopped ? 0.12 : innerWidth <= 760 ? 0.18 : 0.3) || bottom) el.classList.add("in");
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
