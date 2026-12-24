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
    var down = y > last && y > 120;
    root.classList.toggle("is-down", down);
    if (down && !small.matches) closeAll();
    last = y;
  }, { passive: true });
  var dds = $(".dd"), timer = 0;
  function show(dd, on, how) {
    dd.classList.toggle("is-open", on);
    dd.querySelector(".dd-btn").setAttribute("aria-expanded", on);
    dd.dataset.how = on ? how : "";
  }
  function closeAll(but) { dds.forEach(function (d) { if (d !== but) show(d, false); }); }
  dds.forEach(function (dd) {
    var btn = dd.querySelector(".dd-btn");
    dd.addEventListener("pointerenter", function (e) {
      if (small.matches || e.pointerType !== "mouse") return;
      clearTimeout(timer);
      closeAll(dd);
      if (!dd.classList.contains("is-open")) show(dd, true, "hover");
    });
    dd.addEventListener("pointerleave", function (e) {
      if (small.matches || e.pointerType !== "mouse") return;
      clearTimeout(timer);
      timer = setTimeout(function () { show(dd, false); }, 220);
    });
    btn.addEventListener("click", function () {
      var open = dd.classList.contains("is-open");
      if (open && dd.dataset.how === "hover") { dd.dataset.how = "click"; return; }
      if (!small.matches) closeAll(dd);
      show(dd, !open, "click");
    });
    dd.addEventListener("focusout", function (e) { if (!small.matches && !dd.contains(e.relatedTarget)) show(dd, false); });
  });
  document.addEventListener("click", function (e) { if (!e.target.closest(".dd")) closeAll(); });
  var menuBtn = one(".menu-btn"), nav = one(".bar-nav"), main = one("main"), foot = one(".site-footer");
  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    menuBtn.setAttribute("aria-expanded", open);
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    main.inert = foot.inert = open;
    if (!open) closeAll(); else nav.scrollTop = 0;
  }
  menuBtn.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
  nav.addEventListener("click", function (e) {
    if (!e.target.closest("a")) return;
    if (root.classList.contains("menu-open")) setMenu(false); else closeAll();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (root.classList.contains("menu-open")) { setMenu(false); menuBtn.focus(); return; }
    dds.forEach(function (d) { if (d.classList.contains("is-open")) { if (d.contains(document.activeElement)) d.querySelector(".dd-btn").focus(); show(d, false); } });
  });
  small.addEventListener("change", function () { if (root.classList.contains("menu-open")) setMenu(false); closeAll(); });
  function glide(els, change, ms) {
    var was = els.map(function (el) { return el.offsetParent ? el.getBoundingClientRect() : null; });
    change();
    if (still) return;
    els.forEach(function (el, i) {
      if (!was[i] || !el.offsetParent) return;
      var r = el.getBoundingClientRect(), x = was[i].left - r.left, y = was[i].top - r.top;
      if (Math.abs(x) + Math.abs(y) < 1) return;
      el.animate([{ transform: "translate(" + x + "px," + y + "px)" }, { transform: "none" }], { duration: ms, easing: "cubic-bezier(.23,1,.32,1)" });
    });
  }
  (function () {
    var box = one(".tms"), items = $(".tm"), blue = one(".tm-glide"), now = 0;
    function open(i) {
      items.forEach(function (t, k) {
        t.classList.toggle("is-open", k === i);
        t.querySelector("button").setAttribute("aria-expanded", k === i);
      });
    }
    function paint() {
      if (!blue) return;
      var t = items[now], top = t.offsetTop;
      blue.style.clipPath = "inset(" + top + "px 0px " + (box.offsetHeight - top - t.offsetHeight) + "px 0px round 20px)";
    }
    function hold() {
      var most = 0;
      box.style.minHeight = "";
      items.forEach(function (t, i) { open(i); most = Math.max(most, box.offsetHeight); });
      open(now);
      box.style.minHeight = most + "px";
      paint();
    }
    items.forEach(function (t, i) {
      t.querySelector("button").addEventListener("click", function () {
        if (i === now) return;
        now = i;
        glide(items, function () { open(i); }, 600);
        if (!still) t.lastElementChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 140, easing: "ease-out", fill: "backwards" });
        paint();
        document.dispatchEvent(new CustomEvent("treat", { detail: i }));
      });
    });
    hold();
    document.fonts.ready.then(hold);
    var wide = innerWidth;
    window.addEventListener("resize", function () { if (innerWidth !== wide) { wide = innerWidth; hold(); } });
  })();
  var people = $(".people li"), list = one(".people"), box = one("#people"), showMore = one(".show-more");
  var filter = "all", everyone = false;
  function count() {
    var n = 0;
    people.forEach(function (p) { if (!p.hidden) { p.classList.toggle("over", n >= 8); n++; } });
    showMore.hidden = n <= 8;
    showMore.setAttribute("aria-expanded", everyone);
    one("span", showMore).textContent = everyone ? "Show less" : "Show more";
    list.classList.toggle("all", everyone);
  }
  showMore.addEventListener("click", function () {
    var next = one("li.over:not([hidden]) button", list), was = showMore.getBoundingClientRect().top;
    everyone = !everyone;
    count();
    if (everyone && next) next.focus({ preventScroll: true });
    if (!everyone) window.scrollBy({ top: showMore.getBoundingClientRect().top - was, behavior: "instant" });
  });
  var tabs = $(".team-filter button"), status = one(".tf-status");
  tabs.forEach(function (b) {
    b.addEventListener("click", function () {
      box.style.minHeight = box.offsetHeight + "px";
      filter = b.dataset.f;
      var n = 0;
      tabs.forEach(function (t) { t.setAttribute("aria-pressed", t === b); });
      people.forEach(function (p) { p.hidden = !(filter === "all" || p.dataset.g === filter); });
      var more = one(".people-more"), rest = $("li", more);
      rest.forEach(function (p) { p.hidden = !(filter === "all" || p.dataset.g === filter); });
      more.hidden = !rest.some(function (p) { return !p.hidden; });
      list.hidden = !people.some(function (p) { return !p.hidden; });
      more.style.marginTop = list.hidden ? "0" : "";
      var total = people.length + rest.length;
      n = people.concat(rest).filter(function (p) { return !p.hidden; }).length;
      status.textContent = filter === "all" ? "" : "Showing " + n + " of " + total + ".";
      count();
      list.classList.add("in");
    });
  });
  var width = innerWidth;
  window.addEventListener("resize", function () { if (innerWidth !== width) { width = innerWidth; box.style.minHeight = ""; } });
  count();
  people.forEach(function (p, i) { p.style.setProperty("--n", i % 3); });
  var dlg = one("#bio"), opener = null;
  $("#people li").forEach(function (p) {
    var b = p.querySelector(".p-open");
    b.addEventListener("click", function () {
      var t = p.querySelector("template");
      opener = b;
      one("#bio-name").textContent = p.querySelector(".p-name").textContent;
      one(".bio-cred", dlg).textContent = t.dataset.role;
      var ph = one(".bio-photo", dlg);
      ph.innerHTML = "";
      if (t.dataset.photo) { var img = new Image(); img.src = t.dataset.photo; img.alt = ""; img.width = 168; img.height = 168; ph.appendChild(img); }
      var body = one(".bio-body", dlg);
      body.innerHTML = "";
      body.appendChild(t.content.cloneNode(true));
      dlg.showModal();
      dlg.scrollTop = 0;
    });
  });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });
  (function () {
    if (still) return;
    var sec = one(".reviews"), view = one(".q-view"), track = one(".q-track"), cards = $(".q-card");
    var prev = one(".q-prev"), next = one(".q-next"), at = 0, drag = null, dragged = false;
    sec.classList.add("slides");
    function lay(pull) {
      var W = view.clientWidth, w = cards[0].offsetWidth;
      var pad = parseFloat(getComputedStyle(cards[0].firstElementChild).paddingLeft);
      var step = phone.matches ? w + 12 : w - Math.min(w * .07, w * .025 + pad * .35);
      var most = Math.max(0, step * (cards.length - 1) + w - W);
      var shift = Math.max(0, Math.min(most, at * step - (W - w) / 2));
      cards.forEach(function (c, i) {
        var far = Math.abs(i - at);
        var y = phone.matches || !far ? 0 : 20 + (far - 1) * 14;
        var s = phone.matches || !far ? 1 : .95;
        c.style.transform = "translate(" + (i * step - shift + (pull || 0)).toFixed(1) + "px," + y + "px) scale(" + s + ")";
        c.style.zIndex = 5 - far;
        c.classList.toggle("is-on", !far);
      });
      prev.disabled = at === 0;
      next.disabled = at === cards.length - 1;
    }
    function go(i) { at = Math.max(0, Math.min(cards.length - 1, i)); lay(); }
    prev.addEventListener("click", function () { go(at - 1); if (prev.disabled) next.focus({ preventScroll: true }); });
    next.addEventListener("click", function () { go(at + 1); if (next.disabled) prev.focus({ preventScroll: true }); });
    track.addEventListener("pointerdown", function (e) {
      if (e.button) return;
      drag = { x: e.clientX, y: e.clientY, dx: 0, id: e.pointerId };
      dragged = false;
    });
    track.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!dragged) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
        dragged = true;
        track.setPointerCapture(drag.id);
        track.classList.add("dragging");
      }
      drag.dx = dx;
      lay(((at === 0 && dx > 0) || (at === cards.length - 1 && dx < 0)) ? dx * .25 : dx);
    });
    function end() {
      if (!drag) return;
      var dx = drag.dx;
      drag = null;
      track.classList.remove("dragging");
      if (!dragged) return;
      go(at + (dx < -50 ? 1 : dx > 50 ? -1 : 0));
    }
    track.addEventListener("pointerup", end);
    track.addEventListener("pointercancel", end);
    cards.forEach(function (c, i) { c.addEventListener("click", function () { if (!dragged) go(i); }); });
    window.addEventListener("resize", function () { lay(); });
    lay();
  })();
  $(".concept-form").forEach(function (form) {
    var note = one(".form-note", form), keep = note.textContent;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      $("[required]", form).forEach(function (f) {
        var bad = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
        f.setAttribute("aria-invalid", bad);
        if (bad && ok) { f.focus(); ok = false; }
      });
      note.textContent = ok ? "Thanks. This form is a design concept, so nothing was sent." : "Please fill in the highlighted fields.";
    });
    form.addEventListener("input", function () { note.textContent = keep; });
  });
  $(".rise").forEach(function (g) { Array.prototype.forEach.call(g.children, function (el, i) { el.style.setProperty("--n", i); }); });
  var again = ".hero-row, .foot-scene";
  (function (els) {
    var asked = false, rest = null;
    function look(stopped) {
      asked = false;
      var high = innerHeight;
      els.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = el.getBoundingClientRect(), seen = Math.min(high, r.bottom) - Math.max(0, r.top);
        if (!r.height || seen <= 0) return;
        var part = seen / Math.min(r.height, high * .8);
        var need = stopped ? (phone.matches ? .15 : .3) : el.matches(again) ? (phone.matches ? .3 : .5) : .2;
        if (part >= need) el.classList.add("in");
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
    var gone = new IntersectionObserver(function (seen) {
      seen.forEach(function (e) {
        if (still || e.isIntersecting || !e.boundingClientRect.height) return;
        if (e.target.matches(again)) e.target.classList.remove("in");
      });
    }, { rootMargin: "110px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  })($("[data-seen]"));
})();
