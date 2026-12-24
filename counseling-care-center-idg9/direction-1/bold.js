(function () {
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var one = function (s, c) { return (c || document).querySelector(s); };
  $(".tall").forEach(function (t, i) { t.style.setProperty("--k", i); });
  var seen = new IntersectionObserver(function (list) {
    list.forEach(function (e) {
      if (e.intersectionRatio >= .22 || (e.isIntersecting && e.intersectionRect.height > innerHeight * .4)) e.target.classList.add("in");
      else if (!e.isIntersecting && e.target.dataset.again === "both") e.target.classList.remove("in");
    });
  }, { threshold: [0, .1, .22, .35, .5] });
  $("[data-again]").forEach(function (el) { seen.observe(el); });
  var dlg = one("#bio"), from = null;
  $(".face").forEach(function (f) {
    f.addEventListener("click", function () {
      var who = $("#people li").filter(function (p) { return one(".p-name", p).textContent.trim() === f.dataset.bio; })[0];
      if (!who) return;
      one(".p-open", who).click();
      from = f;
    });
  });
  dlg.addEventListener("close", function () { if (from) { from.focus({ preventScroll: true }); from = null; } });
  (function () {
    var now = one(".now");
    function set() {
      var p = {};
      new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "numeric", hourCycle: "h23" })
        .formatToParts(new Date()).forEach(function (x) { p[x.type] = +x.value; });
      var h = p.hour + p.minute / 60;
      now.hidden = h < 8.4 || h > 20.6;
      now.style.setProperty("--h", h.toFixed(3));
    }
    set();
    setInterval(set, 60000);
  })();
})();
