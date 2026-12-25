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
    if (y > last && y > 120) shut();
    last = y;
  }, { passive: true });
  stuck();

  var nav = one(".nav"), back = one(".dd-back", nav), dd = one(".dd", nav), top = one(".dd-btn", dd), panel = one(".dd-panel", dd), wait = 0;
  function show() {
    clearTimeout(wait);
    if (dd.classList.contains("open")) return;
    var n = nav.getBoundingClientRect(), r = top.getBoundingClientRect(), w = panel.offsetWidth;
    var x = Math.max(16, Math.min(root.clientWidth - 16 - w, n.right + 14 - w, r.left + r.width / 2 - w / 2)) - n.left;
    panel.style.left = x + "px";
    back.style.cssText = "width:" + w + "px;height:" + panel.offsetHeight + "px;transform:translateX(" + x + "px)";
    dd.classList.add("open");
    nav.classList.add("open");
    top.setAttribute("aria-expanded", "true");
  }
  function shut() {
    clearTimeout(wait);
    dd.classList.remove("open");
    nav.classList.remove("open");
    top.setAttribute("aria-expanded", "false");
  }
  dd.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") show(); });
  dd.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { clearTimeout(wait); wait = setTimeout(shut, 260); } });
  top.addEventListener("click", function () {
    if (dd.classList.contains("open") && !(top.matches(":hover") && matchMedia("(hover:hover)").matches)) shut(); else show();
  });
  dd.addEventListener("focusout", function (e) { if (!dd.contains(e.relatedTarget)) shut(); });
  panel.addEventListener("click", function (e) { if (e.target.closest("a")) shut(); });
  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) shut(); });
  window.addEventListener("resize", shut);

  var btn = one(".menu-btn"), word = one(".menu-word"), menu = one("#menu"), main = one("main"), foot = one(".foot");
  var land = document.createElement("div"), pic = one(".scene-wide");
  land.className = "m-land";
  land.setAttribute("aria-hidden", "true");
  if (pic) { pic = pic.cloneNode(true); pic.setAttribute("class", "m-pic"); land.appendChild(pic); }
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
    if (e.key !== "Escape") return;
    if (root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
    if (dd.classList.contains("open")) { shut(); top.focus(); }
  });
  matchMedia("(min-width:1001px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  (function () {
    var track = one(".reel-track"), tales = $(".tale", track), n = 0, wait = 0, seen = true, all = 4;
    if (still) return;
    function names() { tales.forEach(function (t, i) { t.classList.toggle("off", i !== n + 1 && (i !== n + 2 || innerWidth <= 760)); }); }
    names();
    window.addEventListener("resize", names);
    function step() {
      n += 1;
      track.classList.add("go");
      track.style.setProperty("--i", n);
      names();
      if (n === all) setTimeout(function () {
        track.classList.remove("go");
        n = 0;
        track.style.setProperty("--i", 0);
        track.classList.add("cut");
        names();
        void track.offsetWidth;
        track.classList.remove("cut");
      }, 1600);
    }
    function run() { clearInterval(wait); wait = seen && !document.hidden ? setInterval(step, 3200) : 0; }
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; run(); }).observe(track);
    document.addEventListener("visibilitychange", run);
  })();

  (function () {
    var box = one(".talk"), words = $(".langs li"), at = 0, wait = 0, seen = false, held = false;
    var w = box && one(".word", box);
    if (!w || !words.length) return;
    function put(i) {
      w.textContent = words[i].dataset.own;
      w.setAttribute("lang", words[i].dataset.code);
      w.setAttribute("y", /^(ar|ur|fa|ps)$/.test(words[i].dataset.code) ? 94 : 103);
      w.setAttribute("direction", /^(ar|ur|fa|ps|he)$/.test(words[i].dataset.code) ? "rtl" : "ltr");
    }
    function say(i) {
      if (i === at) return;
      words[at].classList.remove("now");
      at = i;
      words[at].classList.add("now");
      if (still) { put(i); return; }
      w.classList.add("gone");
      clearTimeout(say.t);
      say.t = setTimeout(function () {
        put(i);
        w.classList.remove("gone");
        w.classList.add("soon");
        void w.getBoundingClientRect();
        w.classList.remove("soon");
      }, 420);
    }
    words[0].classList.add("now");
    put(0);
    words.forEach(function (li, i) {
      li.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { held = true; say(i); } });
      li.addEventListener("pointerleave", function () { held = false; });
      li.addEventListener("click", function () { say(i); });
    });
    if (still) return;
    function run() { clearInterval(wait); wait = seen && !document.hidden ? setInterval(function () { if (!held) say((at + 1) % words.length); }, 2600) : 0; }
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; run(); }, { threshold: 0.3 }).observe(box);
    document.addEventListener("visibilitychange", run);
  })();

  var list = one(".people"), people = $(".who", list), status = one(".status"), all = one(".all-btn"), busy = [];
  var glide = "cubic-bezier(.3,.05,.12,1)", phone = matchMedia("(max-width:760px)"), pad = matchMedia("(max-width:1000px)");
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
    var many = people.filter(function (p) { return !p.hidden; }).length, now = shown().length;
    status.textContent = now === 48 ? "Showing all 48 therapists." : "Showing " + now + " of 48 therapists.";
    all.hidden = many <= (phone.matches ? 12 : pad.matches ? 20 : 24);
  }
  $(".picks input").forEach(function (input) {
    input.addEventListener("change", function () {
      var v = input.value;
      change(function () {
        people.forEach(function (p) {
          p.hidden = !(v === "all" || p.dataset.groups.split(" ").indexOf(v) > -1);
        });
        count();
      });
    });
  });
  list.classList.add("is-short");
  all.setAttribute("aria-expanded", "false");
  all.addEventListener("click", function () {
    var open = list.classList.contains("is-short");
    change(function () {
      list.classList.toggle("is-short", !open);
      all.setAttribute("aria-expanded", open);
      one("span", all).textContent = open ? "Show fewer" : "Show more";
      count();
    });
    if (!open) one(".picks").scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
  });
  phone.addEventListener("change", count);
  pad.addEventListener("change", count);
  count();

  var dlg = one("#bio"), opener = null, page = one(".bio-link", dlg);
  function open(p, from) {
    opener = from;
    one("#bio-name").innerHTML = one(".who-open", p).innerHTML;
    one(".bio-cred", dlg).innerHTML = one(".role", p).innerHTML;
    one(".bio-photo", dlg).replaceChildren(one("img", p).cloneNode());
    one(".bio-body", dlg).replaceChildren(one("template", p).content.cloneNode(true));
    page.href = p.dataset.url;
    dlg.showModal();
    dlg.scrollTop = 0;
  }
  people.forEach(function (p) { one(".who-open", p).addEventListener("click", function () { open(p, this); }); });
  $(".sign-open").forEach(function (b) { b.addEventListener("click", function () { open(document.getElementById(b.dataset.who), b); }); });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  var map = one("#office-map"), way = one("#directions"), spots = $(".map-pick");
  spots.forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.getAttribute("aria-pressed") === "true") return;
      map.src = "https://www.google.com/maps?q=" + b.dataset.q + "&z=15&output=embed";
      map.title = "Map showing " + b.dataset.q.split("%2C")[0].replace(/\+/g, " ");
      way.href = "https://www.google.com/maps/dir/?api=1&destination=" + b.dataset.q;
      spots.forEach(function (o) {
        o.setAttribute("aria-pressed", o === b);
        one(".mp-word", o).textContent = o === b ? "Shown on map" : "Show on map";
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
