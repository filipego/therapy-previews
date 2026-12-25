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

  var nav = one(".nav"), back = one(".dd-back", nav), dd = one(".dd", nav), ddBtn = one(".dd-btn", dd), panel = one(".dd-panel", dd);
  var open = false, wait = 0, hoverAt = 0, fine = matchMedia("(hover:hover) and (pointer:fine)");
  function show() {
    clearTimeout(wait);
    if (open) return;
    open = true;
    var n = nav.getBoundingClientRect(), r = ddBtn.getBoundingClientRect(), w = panel.offsetWidth;
    var x = Math.max(16, Math.min(root.clientWidth - 16 - w, r.left + r.width / 2 - w / 2)) - n.left;
    panel.style.left = x - (dd.getBoundingClientRect().left - n.left) * (getComputedStyle(dd).position === "static" ? 0 : 1) + "px";
    back.style.left = x + "px";
    back.style.width = w + "px";
    back.style.height = panel.offsetHeight + "px";
    dd.classList.add("open"); nav.classList.add("open");
    ddBtn.setAttribute("aria-expanded", "true");
  }
  function shut() {
    clearTimeout(wait);
    if (!open) return;
    open = false;
    dd.classList.remove("open"); nav.classList.remove("open");
    ddBtn.setAttribute("aria-expanded", "false");
  }
  dd.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { hoverAt = Date.now(); show(); } });
  dd.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { clearTimeout(wait); wait = setTimeout(shut, 180); } });
  ddBtn.addEventListener("click", function (e) { if (open && !(e.detail && fine.matches && Date.now() - hoverAt < 600)) shut(); else show(); });
  dd.addEventListener("focusout", function (e) { if (open && e.relatedTarget && !dd.contains(e.relatedTarget)) shut(); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) shut(); });
  document.addEventListener("click", function (e) { if (!nav.contains(e.target)) shut(); });
  window.addEventListener("resize", shut);

  var btn = one(".menu-btn"), word = one(".menu-word"), menu = one("#menu"), main = one("main"), foot = one(".foot"), mScene = one(".m-scene");
  var mMore = one(".m-both"), mSub = one("#m-more");
  function setMore(on) { mSub.classList.toggle("open", on); mMore.setAttribute("aria-expanded", on); }
  mMore.addEventListener("click", function () { setMore(!mSub.classList.contains("open")); });
  function setMenu(on) {
    if (on && !mScene.firstChild) $(".scene svg").forEach(function (s) {
      var c = s.cloneNode(true);
      $("defs,radialGradient,clipPath", c).forEach(function (d) { d.remove(); });
      mScene.appendChild(c);
    });
    root.classList.toggle("menu-open", on);
    menu.toggleAttribute("data-open", on);
    btn.setAttribute("aria-expanded", on);
    word.textContent = on ? "Close" : "Menu";
    menu.inert = !on;
    main.inert = foot.inert = on;
    if (on) menu.scrollTop = 0; else setMore(false);
    live();
  }
  btn.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (root.classList.contains("menu-open")) { setMenu(false); btn.focus(); }
    if (open) { if (dd.contains(document.activeElement)) ddBtn.focus(); shut(); }
  });
  matchMedia("(min-width:1161px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  $(".aims-list li,.specs li").forEach(function (li) { li.style.setProperty("--k", Array.prototype.indexOf.call(li.parentNode.children, li)); });

  var dlg = one("#bio"), opener = null;
  one(".bio-body", dlg).innerHTML = one(".bio-src").innerHTML;
  $(".who,.read").forEach(function (b) { b.addEventListener("click", function () { opener = this; dlg.showModal(); dlg.scrollTop = 0; }); });
  one(".bio-close", dlg).addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { if (opener) opener.focus({ preventScroll: true }); });

  $(".qa").forEach(function (qa) {
    one(".ask-b", qa).addEventListener("click", function () { this.setAttribute("aria-expanded", qa.classList.toggle("open")); });
  });

  var form = one(".ct-form"), note = one(".send-note", form);
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = true;
    $("[required]", form).forEach(function (f) {
      var bad = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
      f.setAttribute("aria-invalid", bad);
      if (bad && ok) { f.focus(); ok = false; }
    });
    note.textContent = ok ? "This form is a design concept and does not send messages." : "Please fill in the highlighted fields.";
  });
  form.addEventListener("input", function (e) { note.textContent = ""; e.target.removeAttribute("aria-invalid"); });

  var RAD = Math.PI / 180;
  function n1(n) { return Math.round(n * 100) / 100; }
  function put(el, o) { for (var k in o) el.setAttribute(k, o[k]); }
  function line(p) { return "M" + p.map(function (q) { return n1(q[0]) + " " + n1(q[1]); }).join("L"); }
  function turn(p, c, deg) {
    var a = deg * RAD, x = p[0] - c[0], y = p[1] - c[1];
    return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)];
  }
  function joint(a, b, l1, l2, side) {
    var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), m = Math.min(d, l1 + l2 - 0.02);
    var u = (l1 * l1 - l2 * l2 + m * m) / (2 * m), h = Math.sqrt(Math.max(0, l1 * l1 - u * u)) * side;
    return [a[0] + dx / d * u + dy / d * h, a[1] + dy / d * u - dx / d * h];
  }
  function step(p, stride) {
    var on = 0.6, reach = stride * on / 2, heel = [-2.2, 0], toe = [4.8, 0], ank = [0, -2.8];
    function down(u) {
      var a = u < 0.16 ? -15 * (1 - u / 0.16) : u > 0.56 ? 36 * Math.pow((u - 0.56) / 0.44, 1.5) : 0, q = turn(ank, a < 0 ? heel : toe, a);
      return [q[0] + reach * (1 - 2 * u), q[1], a];
    }
    if (p < on) return down(p / on);
    var s = (p - on) / (1 - on), e = 0.5 - 0.5 * Math.cos(Math.PI * s), A = down(1), B = down(0);
    return [A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e - 1.5 * Math.sin(Math.PI * s), A[2] + (B[2] - A[2]) * e + 10 * Math.sin(Math.PI * s) * (1 - s)];
  }
  function arm(el, hand, from, swing, fold) {
    var e = turn([from[0], from[1] + 9.4], from, -swing), h = turn([e[0], e[1] + 9], e, -swing - fold);
    el.setAttribute("d", line([from, e, h]));
    put(hand, { cx: n1(h[0]), cy: n1(h[1]) });
    return h;
  }
  function leg(el, shoe, hip, f) {
    el.setAttribute("d", line([hip, joint(hip, f, 14, 14, 1), f]));
    shoe.setAttribute("transform", "translate(" + n1(f[0]) + " " + n1(f[1]) + ") rotate(" + n1(f[2]) + ")");
  }
  function num(el, k) { return +el.getAttribute("data-" + k) || 0; }
  function round(a, b) { return ((a % b) + b) % b; }

  function person(el, t, wide) {
    var c = el.children, v = num(el, "v"), s = num(el, "s"), w = num(el, "w"), stride = 37, p, hip, lean, near, far, head, x = num(el, "x");
    var A, B, F, N;
    if (v) {
      x = round(x + v * t + 90, wide + 180) - 90;
      p = round(w + Math.abs(v) * t / (stride * s), 1);
      N = step(p, stride); F = step(round(p + 0.5, 1), stride);
      hip = [0, -28.8 - 0.5 * Math.cos(4 * Math.PI * (p - 0.3))];
      lean = 2.4; head = 1.2 * Math.sin(4 * Math.PI * p + 1);
      var sw = Math.cos(2 * Math.PI * p);
      near = [2 - 20 * sw, 17 - 9 * sw]; far = [2 + 20 * sw, 17 + 9 * sw];
      if (c[10]) near = [20 + 2.5 * sw, 50 - 3 * sw];
    } else {
      var k = round(t + w, 9.6) / 4.4, on = k < 1 ? Math.pow(Math.sin(Math.PI * k), 0.8) : 0, beat = Math.sin(t * 4.1 + w);
      N = [2.6, -2.8, 0]; F = [-2.2, -2.8, 0];
      hip = [0.6 * Math.sin(t * 0.8 + w), -30.5];
      lean = 0.8 * Math.sin(t * 0.8 + w) + 1.6 * on;
      head = on ? 2.4 * on * beat * 0.6 : 3 * Math.max(0, Math.sin(t * 2.3 + w)) - 0.6;
      near = [3 + 34 * on + 5 * on * beat, 14 + 66 * on + 9 * on * Math.sin(t * 4.1 + w - 0.9)];
      far = [5, 22 + 2 * Math.sin(t * 0.8 + w)];
    }
    el.setAttribute("transform", "translate(" + n1(x) + " " + num(el, "y") + ") scale(" + (el.getAttribute("data-l") ? -s : s) + " " + s + ")");
    var up = turn([hip[0] + 0.1, hip[1] - 16.6], hip, lean);
    arm(c[0], c[1], up, far[0], far[1]);
    leg(c[2], c[3], [hip[0] - 0.5, hip[1]], F); leg(c[4], c[5], [hip[0] + 0.5, hip[1]], N);
    if (num(el, "d")) {
      A = joint(hip, F, 14, 14, 1)[0]; B = joint(hip, N, 14, 14, 1)[0];
      var gap = Math.sqrt((A - B) * (A - B) + 6), mid = (A + B) / 2, y = hip[1] + num(el, "d");
      c[6].setAttribute("d", "M" + n1(hip[0] - 4.5) + " " + n1(hip[1] - 4) + "Q" + n1(hip[0] - 5.4) + " " + n1(hip[1] + 4) + " " + n1(mid - gap / 2 - 3.6) + " " + n1(y) + "Q" + n1(mid) + " " + n1(y + 1.4) + " " + n1(mid + gap / 2 + 3.6) + " " + n1(y) + "Q" + n1(hip[0] + 5.6) + " " + n1(hip[1] + 4) + " " + n1(hip[0] + 4.5) + " " + n1(hip[1] - 4) + "Z");
    }
    c[7].setAttribute("transform", "translate(" + n1(hip[0]) + " " + n1(hip[1]) + ") rotate(" + n1(lean) + ")");
    c[7].lastElementChild.setAttribute("transform", "rotate(" + n1(head) + " .2 -19.4)");
    var h = arm(c[8], c[9], up, near[0], near[1]);
    if (c[10]) dog(c[10], c[11], h, Math.abs(v) / s, t);
  }
  function dog(el, lead, hand, v, t) {
    var c = el.children, stride = 15.5, p = v * t / stride, bob = 0.35 * Math.sin(4 * Math.PI * p);
    [[-0.45, 0.55], [7, 0.5], [-7.6, 0.05], [7.6, 0]].forEach(function (q, i) {
      var back = i % 2 === 0, f = step(round(p + q[1], 1), stride), top = [i === 0 ? -8.2 : q[0], -12.4 + bob];
      f = [top[0] + f[0] * 0.98, Math.min(-1.2, f[1] + 1.6)];
      c[[0, 1, 4, 5][i]].setAttribute("d", line([top, joint(top, f, 6.1, 6.1, back ? 1 : -1), f]));
    });
    c[2].setAttribute("transform", "translate(0 " + n1(bob) + ") rotate(" + n1(13 * Math.sin(t * 7)) + " -9.6 -17.4)");
    c[3].setAttribute("transform", "translate(0 " + n1(bob) + ")");
    c[6].setAttribute("transform", "translate(0 " + n1(bob) + ") rotate(" + n1(2.4 * Math.sin(4 * Math.PI * p + 1)) + " 8 -17)");
    var at = [num(el, "x") + 10.2, -20.4 + bob];
    lead.setAttribute("d", "M" + n1(hand[0]) + " " + n1(hand[1]) + "Q" + n1((hand[0] + at[0]) / 2) + " " + n1(Math.max(hand[1], at[1]) + 5) + " " + n1(at[0]) + " " + n1(at[1]));
  }
  function car(el, t, wide) {
    var gone = num(el, "v") * t, x = wide + 80 - round(wide + 80 - num(el, "x") + gone, wide + 160 + num(el, "gap"));
    el.setAttribute("transform", "translate(" + n1(x) + " " + num(el, "y") + ") scale(-1 1)");
    $(".st-wheel", el).forEach(function (w) { w.setAttribute("transform", "translate(" + num(w, "x") + " 0) rotate(" + n1(round(gone / 8.2 / RAD, 360)) + ")"); });
  }
  function street(svg, t) {
    var wide = svg.viewBox.baseVal.width;
    $(".st-p", svg).forEach(function (el) { person(el, t, wide); });
    $(".st-car", svg).forEach(function (el) { car(el, t, wide); });
  }
  var clock = 1.9, tick = 0, inView = false;
  function frame(now) {
    if (!tick) return;
    clock += Math.min(0.05, (now - tick) / 1000 || 0);
    tick = now;
    $(root.classList.contains("menu-open") ? ".m-scene svg" : ".scene svg").forEach(function (s) { if (s.getClientRects().length) street(s, clock); });
    requestAnimationFrame(frame);
  }
  function live() {
    var on = !still && (inView || root.classList.contains("menu-open"));
    if (on && !tick) { tick = performance.now(); requestAnimationFrame(frame); }
    if (!on) tick = 0;
    root.classList.toggle("st-on", on);
  }
  new IntersectionObserver(function (e) { inView = e[0].isIntersecting; live(); }, { rootMargin: "80px" }).observe(one(".scene"));

  (function (els) {
    var asked = false, idle = 0;
    function look(stopped) {
      asked = false;
      var high = innerHeight, bottom = window.scrollY + high >= root.scrollHeight - 4, n = 0;
      els.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = el.getBoundingClientRect(), seen = Math.min(high, r.bottom) - Math.max(0, r.top);
        if (!r.height || seen <= 0) return;
        if (seen / Math.min(r.height, high * 0.8) >= (stopped ? 0.15 : innerWidth <= 640 ? 0.25 : 0.42) || bottom) {
          if (el.parentNode.classList.contains("topics")) el.style.setProperty("--k", n++);
          el.classList.add("in");
        }
      });
    }
    function ask() {
      if (!asked) { asked = true; requestAnimationFrame(function () { look(false); }); }
      clearTimeout(idle);
      idle = setTimeout(function () { look(true); }, 350);
    }
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    new ResizeObserver(ask).observe(document.body);
    var gone = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var r = e.boundingClientRect;
        if (still || e.isIntersecting || !r.height) return;
        if (r.top >= innerHeight || (r.bottom <= 0 && e.target.hasAttribute("data-both"))) {
          e.target.classList.remove("in");
        }
      });
    }, { rootMargin: "40px 0px 40px 0px" });
    els.forEach(function (el) { gone.observe(el); });
    ask();
  })($("[data-seen]"));

  new IntersectionObserver(function (e) { root.classList.toggle("at-end", e[0].isIntersecting); }).observe(one(".copy"));
})();
