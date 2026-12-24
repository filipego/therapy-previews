(function () {
  var root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var one = function (s, c) { return (c || document).querySelector(s); };
  var small = matchMedia("(max-width:899px)"), phone = matchMedia("(max-width:640px)");

  new IntersectionObserver(function (e) {
    root.classList.toggle("is-stuck", !e[0].isIntersecting && e[0].boundingClientRect.top < 0);
  }).observe(one(".top-mark"));
  var last = window.scrollY;
  window.addEventListener("scroll", function () {
    var y = Math.max(0, window.scrollY);
    if (Math.abs(y - last) < 6) return;
    root.classList.toggle("is-down", y > last && y > 120);
    last = y;
  }, { passive: true });

  var menuBtn = one(".menu-btn"), menu = one("#menu"), main = one("main"), foot = one(".site-footer");
  $("a", menu).forEach(function (a, i) { a.style.setProperty("--n", i); });
  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    menuBtn.setAttribute("aria-expanded", open);
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.inert = !open;
    main.inert = foot.inert = open;
    if (open) menu.scrollTop = 0;
  }
  menuBtn.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && root.classList.contains("menu-open")) { setMenu(false); menuBtn.focus(); }
  });
  small.addEventListener("change", function () { if (root.classList.contains("menu-open")) setMenu(false); });

  $(".svc .sv").forEach(function (s) {
    one("button", s).addEventListener("click", function () {
      var on = s.classList.toggle("on");
      this.setAttribute("aria-expanded", on);
      if (on && !still) $("li", s).forEach(function (li, i) {
        li.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 460, delay: 110 + i * 12, easing: "cubic-bezier(.23,1,.32,1)", fill: "backwards" });
      });
    });
  });

  (function () {
    var choices = one(".choices"), tabs = $("button", choices), search = one("#p-search"), live = one(".live");
    var groups = $("#people .group"), people = $("#people li"), box = one("#people"), none = one(".none"), more = one("#show-all");
    var filter = "all", all = false, sizing = 0, total = people.length;
    function fold(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, ""); }
    people.forEach(function (p) { p.dataset.n = fold(one(".p-name", p).textContent); });
    function sort() {
      var words = fold(search.value).split(" ").filter(Boolean), hits = [], n = 0;
      people.forEach(function (p) {
        var hit = (filter === "all" || p.dataset.g.split(" ").indexOf(filter) > -1) && words.every(function (w) { return p.dataset.n.indexOf(w) > -1; });
        if (hit) hits.push(p);
        p.hidden = !hit;
      });
      var free = filter === "all" && !words.length, lead = $("li", groups[0]).length;
      var cap = phone.matches ? (free ? lead + 5 : 10) : free ? lead + 12 : Infinity;
      if (!all && hits.length > cap + 2) hits.forEach(function (p, i) { if (i >= cap) p.hidden = true; });
      n = hits.filter(function (p) { return !p.hidden; }).length;
      groups.forEach(function (g) { g.hidden = !$("li", g).some(function (p) { return !p.hidden; }); });
      none.hidden = hits.length > 0;
      more.hidden = n === hits.length;
      one("span", more).textContent = "Show all " + hits.length + " providers";
      live.textContent = n === total ? total + " providers" : "Showing " + n + " of " + (more.hidden ? total : hits.length) + " providers";
      return n;
    }
    function rearrange() {
      var movers = people.concat($(".g-head", box)), before = new Map(), from = box.offsetHeight;
      movers.forEach(function (p) { if (p.offsetParent) before.set(p, p.getBoundingClientRect()); });
      clearTimeout(sizing);
      box.style.height = box.style.transition = "";
      root.style.overflowAnchor = "none";
      sort();
      var to = box.offsetHeight, c = 0, high = innerHeight;
      if (!still) {
        movers.forEach(function (p) {
          p.classList.remove("enter", "wait");
          if (!p.offsetParent) return;
          var a = before.get(p), b = p.getBoundingClientRect();
          if (b.top > high && (!a || a.top > high)) return;
          if (a && Math.abs(a.top - b.top) < high * 1.1) {
            if (a.left !== b.left || a.top !== b.top)
              p.animate([{ transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px)" }, { transform: "none" }], { duration: 600, easing: "cubic-bezier(.62,0,.18,1)" });
          } else {
            p.style.setProperty("--c", c++ % 9);
            void p.offsetWidth;
            p.classList.add("enter");
          }
        });
        box.style.height = from + "px";
        box.style.overflow = "clip";
        box.style.overflowClipMargin = "14px";
        void box.offsetHeight;
        box.style.transition = "height .6s cubic-bezier(.62,0,.18,1)";
        box.style.height = to + "px";
        sizing = setTimeout(function () { box.style.height = box.style.transition = box.style.overflow = ""; }, 640);
      }
      setTimeout(function () { root.style.overflowAnchor = ""; }, 700);
    }
    function pill(name) { var s = document.createElement("span"); s.className = "pill " + name; s.setAttribute("aria-hidden", "true"); choices.appendChild(s); return s; }
    var trail = pill("trail"), chosen = pill("chosen");
    function put(p, b, jump) {
      if (jump) p.classList.add("jump");
      p.style.width = b.offsetWidth + "px";
      p.style.height = b.offsetHeight + "px";
      p.style.transform = "translate(" + b.offsetLeft + "px," + b.offsetTop + "px)";
      if (jump) { void p.offsetWidth; p.classList.remove("jump"); }
    }
    function settle() { put(chosen, one('[aria-pressed="true"]', choices), true); }
    settle();
    new ResizeObserver(settle).observe(choices);
    document.fonts.ready.then(settle);
    choices.addEventListener("pointerleave", function () { trail.classList.remove("show"); });
    function top() {
      var y = one(".pv-main").getBoundingClientRect().top;
      if (y < 0) scrollTo({ top: scrollY + y - 104, behavior: still ? "instant" : "smooth" });
    }
    tabs.forEach(function (b) {
      b.addEventListener("pointerenter", function (e) {
        if (e.pointerType === "touch") return;
        if (!trail.classList.contains("show")) put(trail, one('[aria-pressed="true"]', choices), true);
        trail.classList.add("show");
        put(trail, b);
      });
      b.addEventListener("click", function () {
        filter = b.dataset.f;
        all = false;
        tabs.forEach(function (o) { o.setAttribute("aria-pressed", o === b); });
        put(chosen, b);
        rearrange();
        top();
      });
    });
    search.addEventListener("input", function () { all = false; rearrange(); });
    more.addEventListener("click", function () {
      var y = scrollY, seen = people.filter(function (p) { return !p.hidden; }), end = seen[seen.length - 1];
      all = true;
      rearrange();
      var next = people.slice(people.indexOf(end) + 1).filter(function (p) { return !p.hidden; })[0];
      if (next) one("button", next).focus({ preventScroll: true });
      if (scrollY !== y) scrollTo({ top: y, behavior: "instant" });
    });
    phone.addEventListener("change", sort);
    small.addEventListener("change", sort);
    sort();
    if (!still) {
      var rows = new IntersectionObserver(function (list) {
        var c = 0;
        list.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.style.setProperty("--c", c++ % 9);
          e.target.classList.replace("wait", "enter");
          rows.unobserve(e.target);
        });
      }, { rootMargin: "0px 0px -5% 0px" });
      people.forEach(function (p) { if (p.getBoundingClientRect().top > innerHeight) { p.classList.add("wait"); rows.observe(p); } });
      people.forEach(function (p) { p.addEventListener("animationend", function () { p.classList.remove("enter"); }); });
    }

    var dlg = one("#bio"), opener = null;
    people.forEach(function (p) {
      one(".p-open", p).addEventListener("click", function () {
        var t = one("template", p), ph = one(".bio-photo", dlg), img = new Image(), body = one(".bio-body", dlg);
        opener = this;
        one("#bio-name").textContent = one(".p-name", p).textContent;
        one(".bio-cred", dlg).textContent = t.dataset.cred;
        img.src = t.dataset.photo; img.alt = ""; img.width = img.height = 140;
        ph.replaceChildren(img);
        body.replaceChildren(t.content.cloneNode(true));
        dlg.showModal();
        dlg.scrollTop = 0;
      });
    });
    one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });
  })();

  $(".qa button").forEach(function (b) {
    b.addEventListener("click", function () { b.setAttribute("aria-expanded", b.closest(".qa").classList.toggle("on")); });
  });

  function bad(f) { return f.type === "checkbox" ? !f.checked : !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value)); }
  [[".contact-form", ".send-note", "This form is a design concept and does not send messages.", "Please fill in the highlighted fields."],
   [".signup-form", ".form-note", "Thanks. This form is a design concept, so nothing was sent.", "Please enter a valid email address and check the box."]].forEach(function (c) {
    var form = one(c[0]), note = one(c[1], form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      $("[required]", form).forEach(function (f) {
        var no = bad(f);
        f.setAttribute("aria-invalid", no);
        if (no && ok) { f.focus(); ok = false; }
      });
      note.textContent = ok ? c[2] : c[3];
    });
    form.addEventListener("input", function (e) { note.textContent = ""; e.target.removeAttribute("aria-invalid"); });
  });

  (function (els) {
    var asked = false, rest = null, tall = ".hero, .petals, .hot, .wl-photo, .place-map, .mosaic img";
    function look(stopped) {
      asked = false;
      var high = innerHeight, bottom = scrollY + high >= root.scrollHeight - 4;
      els.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = el.getBoundingClientRect(), seen = Math.min(high, r.bottom) - Math.max(0, r.top);
        if (!r.height || seen <= 0) return;
        var need = stopped ? .12 : el.matches(tall) ? .34 : .2;
        if (seen / Math.min(r.height, high * .8) >= need || bottom) el.classList.add("in");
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
    var gone = new IntersectionObserver(function (list) {
      list.forEach(function (e) {
        if (!still && !e.isIntersecting && e.boundingClientRect.height && !e.target.matches(".course")) e.target.classList.remove("in");
      });
    }, { rootMargin: "120px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  })($("[data-seen]"));

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }, { threshold: .9 }).observe(one(".copy"));
})();
