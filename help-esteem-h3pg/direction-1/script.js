(function () {
  var root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)");
  var $ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var one = function (s, c) { return (c || document).querySelector(s); };
  var LAND = "cubic-bezier(.3,.05,.12,1)";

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
  menu.appendChild(one(".scene", foot).cloneNode(true)); 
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
  matchMedia("(min-width:1181px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  (function (sides) {
    var turn = 1, trio = one(".trio"), seen = true;
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(trio);
    setInterval(function () {
      if (still.matches || !seen || document.hidden || root.classList.contains("menu-open")) return;
      var side = sides[turn = 1 - turn], pics = $("img", side), now = one(".on", side), next = pics[(pics.indexOf(now) + 1) % pics.length];
      if (!next.complete || !next.naturalWidth) return;
      var how = { duration: 1300, easing: LAND };
      next.classList.add("on"); now.classList.remove("on"); now.classList.add("go");
      next.animate([{ transform: "translateY(101%)" }, { transform: "none" }], how);
      now.animate([{ transform: "none" }, { transform: "translateY(-101%)" }], how).onfinish = function () { now.classList.remove("go"); };
    }, 4200);
  })($("[data-side]"));

  function glide(box, change) {
    var from = box.offsetHeight;
    change();
    var to = box.offsetHeight;
    if (!still.matches && from !== to) box.animate([{ height: from + "px" }, { height: to + "px" }], { duration: 850, easing: LAND });
  }
  function spot(el, box) { var r = el.getBoundingClientRect(), b = box.getBoundingClientRect(); return { x: r.left - b.left, y: r.top - b.top, w: r.width }; }
  function calm(els) { els.forEach(function (el) { el.getAnimations().forEach(function (a) { if (!(a instanceof CSSTransition)) a.cancel(); }); }); }

  (function () {
    var tabs = $(".tabs button"), pill = one(".tab-pill"), lists = one(".lists"), box = one(".tabs");
    var key = function (li) { return li.textContent.trim(); };
    function place() {
      var b = one("[aria-pressed=true]", box);
      pill.style.width = b.offsetWidth + "px";
      pill.style.transform = "translateX(" + b.offsetLeft + "px)";
    }
    one(".state", lists).classList.add("now");
    box.classList.add("no-slide");
    place();
    requestAnimationFrame(function () { requestAnimationFrame(function () { box.classList.remove("no-slide"); }); });
    document.fonts.ready.then(place);
    new ResizeObserver(place).observe(box);
    tabs.forEach(function (t, n) {
      t.addEventListener("click", function () {
        if (t.getAttribute("aria-pressed") === "true") return;
        var old = one(".state.now", lists), next = document.getElementById(t.getAttribute("aria-controls")), was = {}, way = 1;
        calm($("li,h3,p,.state", lists).concat(lists));
        tabs.forEach(function (x, k) { if (x.getAttribute("aria-pressed") === "true") way = n > k ? 1 : -1; x.setAttribute("aria-pressed", x === t); });
        place();
        $("li", old).forEach(function (li) { if (!was[key(li)]) was[key(li)] = spot(li, lists); });
        glide(lists, function () { old.classList.remove("now"); next.classList.add("now"); });
        if (still.matches) return;
        $(".bye", lists).forEach(function (x) { x.classList.remove("bye"); });
        var same = {}, fresh = 0;
        $("li", next).forEach(function (li) { same[key(li)] = 1; li.style.visibility = ""; });
        $("li", old).forEach(function (li) { li.style.visibility = same[key(li)] ? "hidden" : ""; });
        old.classList.add("bye");
        old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: "linear", fill: "forwards" }).onfinish = function () {
          old.classList.remove("bye"); this.cancel();
        };
        $("li,.state-nj h3:not(.nojs),.state-nj p", next).forEach(function (el) {
          var a = el.matches("li") && was[key(el)], b = spot(el, lists);
          if (a) el.animate([{ transform: "translate(" + (a.x - b.x) + "px," + (a.y - b.y) + "px)" }, { transform: "none" }], { duration: 850, easing: LAND });
          else el.animate([{ opacity: 0, transform: "translateX(" + 30 * way + "px)" }, { opacity: 1, transform: "none" }], { duration: 700, delay: 90 + 20 * fresh++, easing: LAND, fill: "backwards" });
        });
      });
    });
    var side = matchMedia("(min-width:1001px)");
    function hold() {
      var part = one(".in-main"), top = 0, now = one(".state.now", lists);
      part.style.minHeight = "";
      if (!side.matches) return;
      $(".state", lists).forEach(function (x) { now.classList.remove("now"); x.classList.add("now"); top = Math.max(top, part.offsetHeight); x.classList.remove("now"); now.classList.add("now"); });
      part.style.minHeight = top + "px";
    }
    document.fonts.ready.then(hold);
    window.addEventListener("resize", hold);
  })();

  (function () {
    var tabs = $(".filter button"), crew = one(".crew"), folk = $(".who", crew), count = one(".count");
    folk.forEach(function (p, k) { p.style.setProperty("--c", k % 6); });
    tabs.forEach(function (t) {
      t.addEventListener("click", function () {
        if (t.getAttribute("aria-pressed") === "true") return;
        tabs.forEach(function (x) { x.setAttribute("aria-pressed", x === t); });
        calm(folk.concat(crew));
        folk.forEach(function (p) { if (p.classList.contains("leaving")) { p.classList.remove("leaving"); p.style.cssText = p.dataset.css; p.hidden = true; } });
        crew.classList.add("in");
        var f = t.dataset.f, was = new Map(), n = 0;
        folk.forEach(function (p) { if (!p.hidden) was.set(p, spot(p, crew)); });
        glide(crew, function () {
          folk.forEach(function (p) { p.hidden = f !== "all" && p.dataset.g.split(" ").indexOf(f) < 0; if (!p.hidden) n++; });
        });
        count.textContent = f === "all" ? "Showing all 12 team members." : "Showing " + n + " of 12 team members.";
        if (still.matches) return;
        var fresh = 0;
        folk.forEach(function (p) {
          var a = was.get(p), b;
          if (p.hidden) {
            if (!a) return;
            p.dataset.css = p.style.cssText;
            p.style.cssText += ";left:" + a.x + "px;top:" + a.y + "px;width:" + a.w + "px";
            p.classList.add("leaving"); p.hidden = false;
            p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "linear", fill: "forwards" }).onfinish = function () {
              p.hidden = true; p.classList.remove("leaving"); p.style.cssText = p.dataset.css; this.cancel();
            };
            return;
          }
          b = spot(p, crew);
          if (a) p.animate([{ transform: "translate(" + (a.x - b.x) + "px," + (a.y - b.y) + "px)" }, { transform: "none" }], { duration: 900, easing: LAND });
          else p.animate([{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], { duration: 750, delay: 120 + 40 * fresh++, easing: LAND, fill: "backwards" });
        });
      });
    });
  })();

  $(".qa").forEach(function (q) {
    var b = one(".qa-q", q);
    b.addEventListener("click", function () { b.setAttribute("aria-expanded", q.classList.toggle("open")); });
  });

  var map = one("#office-map"), picks = $(".pick");
  picks.forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.getAttribute("aria-pressed") === "true") return;
      map.src = "https://www.google.com/maps?q=" + b.dataset.q + "&z=15&output=embed";
      map.title = "Map showing " + decodeURIComponent(b.dataset.q).replace(/\+/g, " ");
      picks.forEach(function (o) {
        o.setAttribute("aria-pressed", o === b);
        one(".pick-w", o).textContent = o === b ? "Shown on map" : "Show on map";
      });
    });
  });

  var dlg = one("#bio"), opener = null;
  $(".who").forEach(function (p) {
    one(".who-open", p).addEventListener("click", function () {
      opener = this;
      one("#bio-name").textContent = this.textContent;
      one(".bio-cred", dlg).innerHTML = one(".role", p).innerHTML;
      one(".bio-photo", dlg).replaceChildren(one("img", p).cloneNode());
      one(".bio-body", dlg).replaceChildren(one("template", p).content.cloneNode(true));
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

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
    var err = document.getElementById(e.target.id + "-error");
    e.target.removeAttribute("aria-invalid");
    if (err) err.hidden = true;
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
        if (still.matches || e.isIntersecting || !e.boundingClientRect.height) return;
        if (e.boundingClientRect.top >= innerHeight) e.target.classList.remove("in");
      });
    }, { rootMargin: "40px 0px 40px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  })($("[data-seen]"));

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }).observe(one(".foot-end"));
})();
