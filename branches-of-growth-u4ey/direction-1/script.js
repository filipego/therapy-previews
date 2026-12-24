(function () {
  var root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var one = function (s, c) { return (c || document).querySelector(s); };
  var small = matchMedia("(max-width:1000px)"), phone = matchMedia("(max-width:640px)");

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

  var nav = one(".nav"), back = one(".dd-back", nav);
  var dds = $(".dd", nav), now = null, wait = 0, hoverAt = 0;
  var fine = matchMedia("(hover:hover) and (pointer:fine)");
  function place(dd) {
    var b = one(".dd-btn", dd), p = one(".dd-panel", dd);
    var n = nav.getBoundingClientRect(), r = b.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    var x = r.left + r.width / 2 - w / 2;
    x = Math.max(16, Math.min(root.clientWidth - 16 - w, x)) - n.left;
    p.style.left = x + "px";
    back.style.width = w + "px";
    back.style.height = h + "px";
    back.style.transform = "translateX(" + x + "px)";
  }
  function show(dd) {
    clearTimeout(wait);
    if (now === dd) return;
    back.classList.toggle("fresh", !now);
    var way = now ? (dds.indexOf(dd) > dds.indexOf(now) ? 18 : -18) : 0;
    dds.forEach(function (d) {
      if (d === dd) one(".dd-panel", d).style.setProperty("--from", way + "px");
      one(".dd-btn", d).setAttribute("aria-expanded", d === dd);
    });
    if (now) now.classList.remove("open");
    place(dd);
    void dd.offsetWidth;
    dd.classList.add("open");
    nav.classList.add("open");
    now = dd;
  }
  function shut() {
    clearTimeout(wait);
    if (!now) return;
    now.classList.remove("open");
    one(".dd-btn", now).setAttribute("aria-expanded", "false");
    nav.classList.remove("open");
    now = null;
  }
  dds.forEach(function (dd) {
    dd.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      if (now !== dd) hoverAt = Date.now();
      show(dd);
    });
    dd.addEventListener("pointerleave", function (e) {
      if (e.pointerType !== "mouse") return;
      clearTimeout(wait);
      wait = setTimeout(shut, 260);
    });
    one(".dd-btn", dd).addEventListener("click", function (e) {
      if (now === dd && !(e.detail && fine.matches && Date.now() - hoverAt < 600)) shut(); else show(dd);
    });
    dd.addEventListener("focusout", function (e) { if (now === dd && e.relatedTarget && !dd.contains(e.relatedTarget)) shut(); });
  });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) shut(); });
  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) shut(); });
  window.addEventListener("resize", shut);

  var btn = one(".menu-btn"), word = one(".menu-word"), menu = one("#menu"), main = one("main"), foot = one("footer");
  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    menu.toggleAttribute("data-open", open);
    btn.setAttribute("aria-expanded", open);
    word.textContent = open ? "Close" : "Menu";
    menu.inert = !open;
    main.inert = foot.inert = open;
    if (open) menu.scrollTop = 0;
  }
  var spot = one(".m-grove"), grove = one(".canopy").cloneNode(true);
  grove.removeAttribute("data-seen");
  grove.classList.remove("in", "was");
  spot.appendChild(grove);
  new MutationObserver(function () {
    grove.classList.remove("in");
    if (!menu.hasAttribute("data-open")) return;
    grove.getBoundingClientRect();
    requestAnimationFrame(function () { requestAnimationFrame(function () { grove.classList.add("in"); }); });
  }).observe(menu, { attributes: true, attributeFilter: ["data-open"] });
  btn.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
  menu.addEventListener("click", function (e) {
    var name = e.target.closest(".m-name");
    if (name) {
      var open = name.getAttribute("aria-expanded") !== "true";
      $(".m-name", menu).forEach(function (other) {
        var on = other === name && open;
        other.setAttribute("aria-expanded", on);
        document.getElementById(other.getAttribute("aria-controls")).classList.toggle("open", on);
      });
    } else if (e.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
    if (now) { var b = one(".dd-btn", now); if (now.contains(document.activeElement)) b.focus(); shut(); }
  });
  small.addEventListener("change", function (m) { if (!m.matches) setMenu(false); });

  var play = one(".v-play");
  play.addEventListener("click", function () {
    var f = document.createElement("iframe"), timer;
    function done() { clearTimeout(timer); window.removeEventListener("message", heard); play.remove(); f.focus(); }
    function heard(e) {
      if (e.source !== f.contentWindow) return;
      try { var d = JSON.parse(e.data), i = d.info; } catch (err) { return; }
      if ((d.event === "onStateChange" && i === 1) || (i && i.playerState === 1)) done();
    }
    f.src = play.dataset.src;
    f.title = "Watch Our Video";
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    window.addEventListener("message", heard);
    f.addEventListener("load", function () { f.contentWindow.postMessage('{"event":"listening","id":1}', "*"); });
    play.setAttribute("data-loading", "");
    play.parentNode.insertBefore(f, play);
    timer = setTimeout(done, 6000);
  }, { once: true });

  $(".svc .sv").forEach(function (s) {
    one("button", s).addEventListener("click", function () {
      var on = s.classList.toggle("on");
      this.setAttribute("aria-expanded", on);
      if (on && !still) $("li", s).forEach(function (li, i) {
        li.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 460, delay: 110 + i * 16, easing: "cubic-bezier(.23,1,.32,1)", fill: "backwards" });
      });
    });
  });

  (function () {
    var choices = one(".choices"), tabs = $("button", choices), live = one(".live");
    var groups = $("#people .group"), people = $("#people li"), box = one("#people"), more = one("#show-all");
    var filter = "all", all = false, sizing = 0, total = people.length;
    function sort() {
      var hits = [];
      people.forEach(function (p) {
        var hit = filter === "all" || p.dataset.g.split(" ").indexOf(filter) > -1;
        if (hit) hits.push(p);
        p.hidden = !hit;
      });
      var cap = phone.matches ? 10 : Infinity;
      if (!all && hits.length > cap + 3) hits.forEach(function (p, i) { if (i >= cap) p.hidden = true; });
      var n = hits.filter(function (p) { return !p.hidden; }).length;
      groups.forEach(function (g) { g.hidden = !$("li", g).some(function (p) { return !p.hidden; }); });
      more.hidden = n === hits.length;
      one("span", more).textContent = "Show all " + hits.length;
      live.textContent = n === total ? total + " people" : "Showing " + n + " of " + (more.hidden ? total : hits.length);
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
    more.addEventListener("click", function () {
      var y = scrollY, seen = people.filter(function (p) { return !p.hidden; }), end = seen[seen.length - 1];
      all = true;
      rearrange();
      var next = people.slice(people.indexOf(end) + 1).filter(function (p) { return !p.hidden; })[0];
      if (next) one("button", next).focus({ preventScroll: true });
      if (scrollY !== y) scrollTo({ top: y, behavior: "instant" });
    });
    phone.addEventListener("change", sort);
    sort();
    if (!still) {
      var rows = new IntersectionObserver(function (list) {
        var c = 0;
        list.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.style.setProperty("--c", c++ % 9);
          if (e.target.classList.contains("wait")) e.target.classList.replace("wait", "enter");
          rows.unobserve(e.target);
        });
      }, { rootMargin: "0px 0px -5% 0px" });
      people.forEach(function (p) { if (p.getBoundingClientRect().top > innerHeight) { p.classList.add("wait"); rows.observe(p); } });
      people.forEach(function (p) { p.addEventListener("animationend", function () { p.classList.remove("enter"); }); });
    }

    var dlg = one("#bio"), opener = null;
    function bio(p, from) {
      var t = one("template", p), img = new Image(), sub = document.createElement("div");
      opener = from;
      one("#bio-name").textContent = one(".p-name", p).textContent;
      sub.innerHTML = t.dataset.sub;
      var cred = one(".bio-cred", dlg);
      cred.replaceChildren.apply(cred, Array.prototype.slice.call(sub.childNodes));
      img.src = t.dataset.photo; img.alt = ""; img.width = img.height = 140;
      one(".bio-photo", dlg).replaceChildren(img);
      one(".bio-body", dlg).replaceChildren(t.content.cloneNode(true));
      dlg.showModal();
      dlg.scrollTop = 0;
    }
    people.forEach(function (p) { one(".p-open", p).addEventListener("click", function () { bio(p, this); }); });
    var fo = one(".founder");
    fo.addEventListener("click", function () {
      bio(people.filter(function (p) { return one(".p-name", p).textContent === fo.dataset.who; })[0], fo);
    });
    one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });
  })();

  (function () {
    var picks = $(".map-pick"), map = one("#office-map"), dir = one("#directions"), fork = one(".fork");
    fork.dataset.on = "0";
    function draw() {
      var f = fork.getBoundingClientRect(), w = f.width, h = f.height;
      if (!w) return;
      var m = one(".pc-map").getBoundingClientRect(), s = w * .26, ends = picks.map(function (b) {
        var t = one("h3", b.closest("li"));
        return t.getBoundingClientRect().top + parseFloat(getComputedStyle(t).lineHeight) / 2 - f.top;
      });
      var y = (ends[0] + ends[1]) / 2, R = parseFloat(getComputedStyle(one(".pc-map")).borderTopRightRadius) || 0, d = Math.max(0, m.top - f.top + R - y);
      var x = d && d < R ? Math.sqrt(R * R - d * d) - R - 2 : 0;
      fork.setAttribute("viewBox", "0 0 " + w + " " + h);
      one(".f0", fork).setAttribute("d", "M" + x + " " + y + "H" + (s + 2));
      ends.forEach(function (e, i) {
        one(".f" + (i + 1), fork).setAttribute("d", "M" + s + " " + y + "C" + (s + w * .34) + " " + y + " " + (s + w * .1) + " " + e + " " + (w - 18) + " " + e);
      });
    }
    draw();
    new ResizeObserver(draw).observe(one(".places"));
    document.fonts.ready.then(draw);
    picks.forEach(function (b, i) {
      b.addEventListener("click", function () {
        if (b.getAttribute("aria-pressed") === "true") return;
        picks.forEach(function (o) {
          var on = o === b;
          o.setAttribute("aria-pressed", on);
          one(".mp-label", o).textContent = on ? "Shown on map" : "Show on map";
          o.setAttribute("aria-label", (on ? "Shown" : "Show") + o.getAttribute("aria-label").replace(/^\w+/, ""));
          o.closest("li").classList.toggle("on", on);
        });
        fork.dataset.on = i;
        map.src = "https://www.google.com/maps?q=" + b.dataset.q + "&z=15&output=embed";
        map.title = b.dataset.title;
        dir.href = b.dataset.dir;
        dir.setAttribute("aria-label", b.dataset.to);
      });
    });
  })();

  (function () {
    var form = one(".contact-form"), note = one(".send-note", form);
    function bad(f) { return !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value)); }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      $("[required]", form).forEach(function (f) {
        var no = bad(f);
        f.setAttribute("aria-invalid", no);
        if (no && ok) { f.focus(); ok = false; }
      });
      note.textContent = ok ? "This form is a design concept and does not send messages." : "Please fill in the highlighted fields.";
    });
    form.addEventListener("input", function (e) { note.textContent = ""; e.target.removeAttribute("aria-invalid"); });
  })();

  (function (els) {
    var asked = false, rest = null, tall = ".hero, .fo-pic, .pg-pic, .pc-map, .dbt, .contact, .video";
    function look(stopped) {
      asked = false;
      var high = innerHeight, bottom = scrollY + high >= root.scrollHeight - 4;
      els.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = el.getBoundingClientRect(), seen = Math.min(high, r.bottom) - Math.max(0, r.top);
        if (!r.height || seen <= 0) return;
        var need = stopped ? .12 : el.matches(tall) ? .34 : .3;
        if (seen / Math.min(r.height, high * .8) >= need || bottom) el.classList.add("in", "was");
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
        if (!still && !e.isIntersecting && e.boundingClientRect.height) e.target.classList.remove("in");
      });
    }, { rootMargin: "120px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  })($("[data-seen]"));

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }, { threshold: .9 }).observe(one(".copy"));
})();
