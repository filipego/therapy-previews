(function () {
  var root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  new IntersectionObserver(function (e) {
    root.classList.toggle("is-stuck", !e[0].isIntersecting && e[0].boundingClientRect.top < 0);
  }).observe(document.querySelector(".top-mark"));
  var last = window.scrollY;
  window.addEventListener("scroll", function () {
    var y = Math.max(0, window.scrollY);
    if (Math.abs(y - last) < 6) return;
    root.classList.toggle("is-down", y > last && y > 120);
    if (y > last) drop();
    last = y;
  }, { passive: true });
  var btn = document.querySelector(".menu-btn");
  var word = document.querySelector(".menu-word");
  var menu = document.getElementById("menu");
  var main = document.querySelector("main");
  var foot = document.querySelector(".site-footer");
  var items = $(".m-item", menu), closing = 0;
  function fold(li) {
    items.forEach(function (o) {
      var t = o.querySelector(".m-tog"), yes = o === li && !o.classList.contains("open");
      o.classList.toggle("open", yes);
      if (t) t.setAttribute("aria-expanded", yes);
    });
  }
  items.forEach(function (li) {
    var t = li.querySelector(".m-tog");
    if (t) t.addEventListener("click", function () { fold(li); });
  });
  var growing = 0, menuBee = null;
  function pots() {
    var row = menu.querySelector(".m-pots");
    if (!row) {
      row = document.createElement("div");
      row.className = "m-pots";
      row.setAttribute("aria-hidden", "true");
      row.appendChild(document.querySelector(".shelf svg").cloneNode(true));
      menu.appendChild(row);
      menuBee = beeOf(row.querySelector(".bee"));
    }
    layPots(row.firstChild);
    menuBee.ground();
  }
  function setMenu(open) {
    root.classList.toggle("menu-open", open);
    btn.setAttribute("aria-expanded", open);
    word.textContent = open ? "Close" : "Menu";
    menu.inert = !open;
    clearTimeout(closing);
    root.classList.toggle("menu-closing", !open);
    if (!open) closing = setTimeout(function () { root.classList.remove("menu-closing"); fold(null); }, still ? 0 : 760);
    else menu.scrollTop = 0;
    main.inert = foot.inert = open;
    if (open) pots();
    clearTimeout(growing);
    var row = menu.querySelector(".m-pots");
    if (open) growing = setTimeout(function () { row.classList.add("in"); if (!still) menuBee.fly(1700, 5400); }, still ? 0 : 320);
    else growing = setTimeout(function () { if (row) { row.classList.remove("in"); menuBee.ground(); } }, 780);
  }
  btn.addEventListener("click", function (e) { setMenu(!root.classList.contains("menu-open")); if (e.detail) btn.blur(); });
  $("a", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
  window.matchMedia("(min-width:1081px)").addEventListener("change", function (e) { if (e.matches && root.classList.contains("menu-open")) setMenu(false); });
  var drops = $(".n-item").filter(function (li) { return li.querySelector(".n-drop"); }), leave = 0;
  function drop(li) {
    clearTimeout(leave);
    var before = drops.some(function (o) { return o !== li && o.classList.contains("on"); });
    drops.forEach(function (o) {
      var d = o.querySelector(".n-drop"), yes = o === li;
      if (yes && !o.classList.contains("on")) {
        var left = o.getBoundingClientRect().left - 28, room = document.querySelector(".bar-in").getBoundingClientRect().right;
        d.style.setProperty("--x", Math.min(0, room - left - d.offsetWidth) + "px");
      }
      if (yes && !o.classList.contains("on")) o.classList.toggle("next", before);
      o.classList.toggle("on", yes);
      d.classList.toggle("in", yes);
      o.querySelector(".n-top").setAttribute("aria-expanded", yes);
    });
  }
  drops.forEach(function (li) {
    var a = li.querySelector(".n-top"), touch = false;
    li.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") drop(li); });
    li.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { clearTimeout(leave); leave = setTimeout(drop, 180); } });
    li.addEventListener("focusin", function () { if (!touch) drop(li); });
    li.addEventListener("focusout", function (e) { if (!li.contains(e.relatedTarget)) drop(); });
    a.addEventListener("pointerdown", function (e) { touch = e.pointerType === "touch"; });
    a.addEventListener("click", function (e) {
      if (touch && !li.classList.contains("on")) { e.preventDefault(); drop(li); } else if (e.detail) { drop(); a.blur(); }
      touch = false;
    });
  });
  document.addEventListener("pointerdown", function (e) { if (!e.target.closest(".n-item")) drop(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") drop(); });
  document.addEventListener("keydown", function (e) {
    if (!root.classList.contains("menu-open")) return;
    if (e.key === "Escape") { setMenu(false); btn.focus(); return; }
    if (e.key !== "Tab") return;
    var ring = [document.querySelector(".brand"), btn].concat($("a,button", menu).filter(function (el) { return el.offsetParent && getComputedStyle(el).visibility === "visible"; }));
    var at = ring.indexOf(document.activeElement), next = at + (e.shiftKey ? -1 : 1);
    e.preventDefault();
    ring[(next + ring.length) % ring.length].focus();
  });
  function columns() {
    [".tiles .tile", ".person:not([hidden])"].forEach(function (group) {
      var top = null, col = 0;
      $(group).forEach(function (t) {
        if (t.offsetTop !== top) { top = t.offsetTop; col = 0; }
        t.style.setProperty("--col", col++);
      });
    });
  }
  columns();
  window.addEventListener("resize", columns);
  $(".rise").forEach(function (g) { Array.prototype.forEach.call(g.children, function (el, i) { el.style.setProperty("--n", i); }); });
  var both = ".tile, .person, .sp-seen, .mail, .shelf";
  function arrivals(els) {
    var asked = false, rest = null;
    function look(stopped) {
      asked = false;
      var high = innerHeight, ready = els.filter(function (el) {
        if (el.classList.contains("in")) return false;
        var box = el.getBoundingClientRect(), seen = Math.min(high, box.bottom) - Math.max(0, box.top);
        if (!box.height || seen <= 0) return false;
        var part = seen / Math.min(box.height, high * 0.8);
        if (stopped) return part > (innerWidth > 640 ? 0.25 : 0.12);
        if (part < (el.matches(both) ? 0.55 : 0.25)) return false;
        return el.classList.contains("from-top") ? box.bottom > high * 0.26 : box.top < high * 0.8;
      });
      ready.forEach(function (el) { el.classList.add("in"); el.dispatchEvent(new Event("arrived")); });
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
        var box = e.boundingClientRect;
        if (still || e.isIntersecting || !box.height) return;
        var below = box.top > innerHeight / 2;
        if (!below && !e.target.matches(both)) return;
        e.target.classList.toggle("from-top", !below);
        e.target.classList.remove("in");
        e.target.dispatchEvent(new Event("left"));
      });
    }, { rootMargin: "110px 0px 110px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  }
  var turner = (function () {
    var group = document.querySelector(".t-psy .turn");
    var paper = group.querySelector(".turn-paper"), pic = group.querySelector(".turn-pic"), sun = group.querySelector(".turn-sun"), lines = group.querySelector(".turn-lines");
    var SPINE = 270, W = 200, MID = 154;
    var sheet = [["M", 270, 56], ["L", 463, 56], ["Q", 470, 56, 470, 63], ["L", 470, 245], ["Q", 470, 252, 463, 252], ["L", 270, 252], ["Z"]];
    var front = [448, 448, 430, 448, 448, 372].map(function (end, k) { return [["M", 296, 96 + 24 * k], ["L", end, 96 + 24 * k]]; });
    var back = [["M", 294, 78], ["L", 448, 78], ["L", 448, 164], ["L", 294, 164], ["Z"]];
    var backSun = [["M", 390, 164], ["C", 390, 127, 334, 127, 334, 164], ["Z"]];
    var backLines = [[294, 192], [344, 216]].map(function (l) { return [["M", 448, l[1]], ["L", l[0], l[1]]]; });
    function draw(parts, t) {
      var s = Math.sin(t), c = Math.cos(t);
      return parts.map(function (p) {
        var out = p[0];
        for (var i = 1; i < p.length; i += 2) {
          var u = (p[i] - SPINE) / W;
          out += (SPINE + W * u * c + 10 * s * u).toFixed(1) + " " + (MID + (p[i + 1] - MID) * (1 + .15 * s * u)).toFixed(1) + " ";
        }
        return out;
      }).join("");
    }
    function pose(t) {
      var under = t > Math.PI / 2 + .05;
      paper.setAttribute("d", draw(sheet, t));
      paper.setAttribute("fill", "rgb(" + [26, 32, 14].map(function (v) { return Math.round(255 - v * Math.sin(t)); }).join(",") + ")");
      pic.setAttribute("d", under ? draw(back, t) : "");
      sun.setAttribute("d", under ? draw(backSun, t) : "");
      lines.setAttribute("d", Math.abs(Math.cos(t)) < .24 ? "" : (under ? backLines : front).map(function (l) { return draw(l, t); }).join(""));
    }
    var at = Math.PI, run = 0;
    function move(to, ms, wait, done) {
      cancelAnimationFrame(run);
      var from = at, start = performance.now() + wait;
      run = requestAnimationFrame(function step(now) {
        var k = Math.max(0, Math.min(1, (now - start) / ms));
        var soft = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        at = from + (to - from) * soft;
        pose(at);
        if (k < 1) run = requestAnimationFrame(step); else if (done) done();
      });
    }
    function set(t) { cancelAnimationFrame(run); at = t; pose(t); }
    return { set: set, move: move };
  })();
  var busyBook = false;
  var bookTile = document.querySelector(".t-psy");
  if (!still) {
    turner.set(0);
    bookTile.addEventListener("arrived", function () { busyBook = true; turner.set(0); turner.move(Math.PI, 1700, 900, function () { busyBook = false; }); });
    bookTile.addEventListener("left", function () { busyBook = false; turner.set(0); });
    bookTile.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse" || busyBook || !bookTile.classList.contains("in")) return;
      busyBook = true;
      turner.move(0, 800, 0, function () { turner.move(Math.PI, 1500, 200, function () { busyBook = false; }); });
    });
  }
  $(".stage:not(.shelf):not(.n-drop)").forEach(function (stage) {
    var busy = false;
    stage.addEventListener("pointerenter", function (e) {
      if (still || busy || e.pointerType !== "mouse" || !stage.getAnimations) return;
      var runs = stage.getAnimations({ subtree: true }).filter(function (a) { return a.animationName && a.animationName !== "rise"; });
      if (!runs.length || runs.some(function (a) { return a.playState !== "finished"; })) return;
      busy = true;
      runs.forEach(function (a) { a.playbackRate = -3; a.play(); });
      Promise.all(runs.map(function (a) { return a.finished; })).then(function () {
        runs.forEach(function (a) { a.playbackRate = 1; a.play(); });
        busy = false;
      }).catch(function () { busy = false; });
    });
  });
  var pics = document.querySelector(".hero-pics"), plant = document.querySelector(".hp-plant");
  pics.addEventListener("arrived", function () { plant.classList.add("in"); });
  pics.addEventListener("left", function () { plant.classList.remove("in"); });
  var art = document.querySelector(".sp-art"), artSeen = art.querySelector(".sp-seen");
  artSeen.addEventListener("arrived", function () { art.classList.add("in"); });
  artSeen.addEventListener("left", function () { art.classList.remove("in"); });
  var people = $(".person"), status = document.querySelector(".tf-status");
  $(".choices button").forEach(function (b, _, all) {
    b.addEventListener("click", function () {
      var f = b.dataset.f, n = 0;
      root.style.overflowAnchor = "none";
      all.forEach(function (i) { i.setAttribute("aria-pressed", i === b); });
      people.forEach(function (p) {
        var hit = f === "all" || p.dataset.g === f;
        p.hidden = !hit;
        if (!hit) return;
        p.classList.add("in");
        if (!still) p.animate([{ opacity: 0, transform: "translateY(28px)" }, { opacity: 1, transform: "none" }],
          { duration: 520, delay: n * 55, easing: "cubic-bezier(.23,1,.32,1)", fill: "backwards" });
        n++;
      });
      status.textContent = f === "all" ? "" : "Showing " + n + " of " + people.length + ".";
      columns();
    });
  });
  var strip = document.querySelector(".choices"), from = null, moved = false;
  function ends() {
    var room = strip.scrollWidth - strip.clientWidth;
    strip.classList.toggle("more-l", strip.scrollLeft > 4);
    strip.classList.toggle("more-r", strip.scrollLeft < room - 4);
  }
  strip.addEventListener("scroll", ends, { passive: true });
  new ResizeObserver(ends).observe(strip);
  strip.addEventListener("pointerdown", function (e) {
    moved = false;
    if (e.pointerType !== "mouse" || e.button || strip.scrollWidth <= strip.clientWidth + 4) return;
    from = { x: e.clientX, left: strip.scrollLeft };
  });
  addEventListener("pointermove", function (e) {
    if (!from) return;
    var d = e.clientX - from.x;
    if (!moved && Math.abs(d) < 6) return;
    moved = true;
    strip.classList.add("dragging");
    strip.scrollLeft = from.left - d;
  });
  ["pointerup", "pointercancel"].forEach(function (t) {
    addEventListener(t, function () { from = null; strip.classList.remove("dragging"); });
  });
  strip.addEventListener("click", function (e) {
    if (moved && e.detail) { moved = false; e.preventDefault(); e.stopPropagation(); return; }
    var b = e.target.closest("button");
    if (!b || strip.scrollWidth <= strip.clientWidth + 4) return;
    strip.scrollTo({ left: b.offsetLeft - strip.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2, behavior: still ? "auto" : "smooth" });
  }, true);
  var bio = document.getElementById("bio"), opener = null;
  people.forEach(function (p) {
    p.querySelector("button").addEventListener("click", function () {
      opener = this;
      bio.querySelector("h2").textContent = p.querySelector(".p-name").textContent;
      bio.querySelector(".bio-cred").textContent = p.querySelector(".p-role").textContent;
      bio.querySelector(".bio-face").replaceChildren(p.querySelector(".face").cloneNode(true));
      bio.querySelector(".bio-body").replaceChildren(p.querySelector("template").content.cloneNode(true));
      bio.showModal();
      bio.scrollTop = 0;
    });
  });
  bio.querySelector(".bio-close").addEventListener("click", function () { bio.close(); });
  bio.addEventListener("click", function (e) { if (e.target === bio) bio.close(); });
  bio.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });
  var form = document.querySelector(".ct-form"), note = form.querySelector(".form-note"), keep = note.textContent;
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
  var map = document.getElementById("office-map"), picks = $(".map-pick");
  picks.forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.getAttribute("aria-pressed") === "true") return;
      map.src = "https://www.google.com/maps?q=" + b.dataset.q + "&z=15&output=embed";
      map.title = "Map showing the " + b.closest(".office").querySelector("h3").textContent + " office";
      picks.forEach(function (o) {
        var on = o === b;
        o.setAttribute("aria-pressed", on);
        o.querySelector(".mp-label").textContent = on ? "Shown on map" : "Show on map";
        o.closest(".office").classList.toggle("is-on", on);
      });
    });
  });
  var shelf = document.querySelector(".shelf"), drawing = shelf.querySelector("svg"), footBee = beeOf(drawing.querySelector(".bee"));
  var narrow = matchMedia("(max-width:640px)");
  function potX(name) { return +drawing.querySelector(".pt-" + name + "-pot").dataset[narrow.matches ? "p" : "w"]; }
  function at(x, y) { return "translate(" + x + "px," + y + "px)"; }
  function layPots(svg) {
    var small = narrow.matches, wide = small ? 644 : 1440;
    svg.setAttribute("viewBox", "0 0 " + wide + " 400");
    $(".pt", svg).forEach(function (p) {
      var x = +p.dataset[small ? "p" : "w"];
      p.setAttribute("transform", "translate(" + x + " 330)");
      p.style.display = x < 0 ? "none" : "";
    });
    $(".sf-top, .sf-edge", svg).forEach(function (r) { r.setAttribute("width", wide); });
    $(".sf-br", svg).forEach(function (br) { br.setAttribute("transform", "translate(" + (br.dataset[small ? "p" : "w"] - br.dataset.w) + " 0)"); });
  }
  function layShelf() {
    layPots(drawing);
    footBee.rest();
  }
  function beeOf(bee) {
    var flight = null, wait = 0;
    function rest() { bee.style.transform = at(potX("sunflower") + 2, 74); }
    function ground() { clearTimeout(wait); if (flight) flight.cancel(); bee.classList.remove("buzz"); rest(); bee.style.opacity = still ? "" : 0; }
    function go(time) {
      var c = potX("cactus"), t = potX("tulips"), s = potX("sunflower");
      var stops = [[0, c - 60, 40, 0], [.07, c - 44, 70, 1], [.2, c, 92], [.26, c + 4, 100], [.33, c, 92],
        [.43, (c + t) / 2, 30], [.52, t, 42], [.58, t + 3, 50], [.65, t, 42],
        [.77, (t + s) / 2, 26], [.9, s + 2, 46], [1, s + 2, 74]];
      bee.classList.add("buzz");
      flight = bee.animate(stops.map(function (k) {
        return { offset: k[0], transform: at(k[1], k[2]), opacity: k[3] === undefined ? 1 : k[3], easing: "cubic-bezier(.45,0,.55,1)" };
      }), { duration: time });
      bee.style.opacity = "";
      flight.onfinish = function () { bee.classList.remove("buzz"); };
    }
    return { rest: rest, ground: ground, show: function () { bee.style.opacity = ""; },
      fly: function (after, time) { ground(); wait = setTimeout(function () { go(time); }, after); } };
  }
  layShelf();
  footBee.ground();
  narrow.addEventListener("change", function () { footBee.ground(); layShelf(); if (shelf.classList.contains("in")) footBee.show(); if (menuBee) { pots(); if (menu.querySelector(".m-pots").classList.contains("in")) menuBee.show(); } });
  shelf.addEventListener("arrived", function () { if (!still) footBee.fly(4600, 6200); });
  shelf.addEventListener("left", footBee.ground);
  $(".w-photo, .md-photo").forEach(function (box) {
    var photo = box.querySelector("img"), now = 0, asked = 0;
    if (still) return;
    var shape = getComputedStyle(box).borderRadius;
    function want() {
      var b = box.getBoundingClientRect(), high = innerHeight, from = high * .82;
      var to = Math.max(high * .1, high * .52 - b.height / 2);
      return Math.max(0, Math.min(1, (from - b.top) / (from - to)));
    }
    function show(p) {
      photo.style.clipPath = "inset(" + (34 * (1 - p)).toFixed(2) + "% round " + shape + ")";
    }
    function step() {
      var goal = want();
      now += (goal - now) * .16;
      if (Math.abs(goal - now) < .001) { now = goal; asked = 0; } else asked = requestAnimationFrame(step);
      show(now);
    }
    function ask() { if (!asked) asked = requestAnimationFrame(step); }
    now = want(); show(now);
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
  });
  arrivals($("[data-seen]"));
})();
