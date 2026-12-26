(function () {
  var groups = [
    { pages: [{ path: "direction-1", label: "Direction 1" }] },
    { label: "Direction 2", pages: [{ path: "v1", label: "Version 1" }, { path: "v2", label: "Version 2" }] }
  ];
  var here = location.pathname;
  var old = document.querySelector(".concept-tag");
  if (old) old.remove();
  var css = document.createElement("style");
  css.textContent =
    ".pv-switch{position:fixed;left:50%;bottom:var(--pv-switch-bottom,16px);transform:translateX(-50%);z-index:9999;display:flex;align-items:center;gap:4px;padding:4px;border-radius:999px;background:rgba(27,27,27,.94);box-shadow:0 8px 24px rgba(27,27,27,.25);font:500 13px/1 -apple-system,BlinkMacSystemFont,'Helvetica Neue',sans-serif;letter-spacing:0;white-space:nowrap}" +
    ".pv-switch div{display:flex;align-items:center;gap:4px}" +
    ".pv-switch div+div{margin-left:6px;padding-left:10px;border-left:1px solid rgba(255,255,255,.22)}" +
    ".pv-switch a{color:#fff;text-decoration:none;padding:10px 14px;border-radius:999px}" +
    ".pv-switch a:hover,.pv-switch a:focus-visible{background:rgba(255,255,255,.14);outline:none}" +
    ".pv-switch a[aria-current]{background:#f7f4fa;color:#1b1b1b}" +
    ".pv-switch .pv-by{color:rgba(255,255,255,.6);padding:0 12px 0 10px;font-weight:400}" +
    ".pv-switch .pv-name{color:#fff;padding:0 6px 0 8px}" +
    "@media(max-width:620px){.pv-switch{font-size:12px;gap:2px}.pv-switch .pv-by{display:none}.pv-switch div{gap:2px}.pv-switch div+div{margin-left:3px;padding-left:5px}.pv-switch a{padding:10px 9px}.pv-switch .pv-name{padding:0 3px 0 9px}}" +
    "@media print{.pv-switch{display:none}}";
  document.head.appendChild(css);
  var nav = document.createElement("nav");
  nav.className = "pv-switch";
  nav.setAttribute("aria-label", "Switch sample");
  var tag = document.createElement("span");
  tag.className = "pv-by";
  tag.textContent = "Concept by Filipe Valente";
  nav.appendChild(tag);
  groups.forEach(function (g) {
    var box = document.createElement("div");
    if (g.label) {
      var name = document.createElement("span");
      name.className = "pv-name";
      name.textContent = g.label;
      box.appendChild(name);
    }
    g.pages.forEach(function (s) {
      var a = document.createElement("a");
      a.href = "../" + s.path + "/";
      a.textContent = s.label;
      if (here.indexOf("/" + s.path + "/") > -1) a.setAttribute("aria-current", "page");
      box.appendChild(a);
    });
    nav.appendChild(box);
  });
  document.body.appendChild(nav);
})();
