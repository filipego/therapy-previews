/* Sample switcher: lets you jump between versions. Not part of any design.
   Version 1 and Version 2. */
(function () {
  var samples = [
    { path: "v1", label: "Version 1" }
    ,{ path: "v2", label: "Version 2" }
  ];
  var here = location.pathname;
  var old = document.querySelector(".concept-tag");
  if (old) old.remove();
  var css = document.createElement("style");
  css.textContent =
    ".pv-switch{position:fixed;left:50%;bottom:var(--pv-switch-bottom,16px);transform:translateX(-50%);z-index:9999;display:flex;align-items:center;gap:4px;padding:4px;border-radius:999px;background:rgba(27,27,27,.94);box-shadow:0 8px 24px rgba(27,27,27,.25);font:500 13px/1 -apple-system,BlinkMacSystemFont,'Helvetica Neue',sans-serif;white-space:nowrap}" +
    ".pv-switch a{color:#fff;text-decoration:none;padding:10px 14px;border-radius:999px}" +
    ".pv-switch a:hover,.pv-switch a:focus-visible{background:rgba(255,255,255,.14);outline:none}" +
    ".pv-switch a[aria-current]{background:#f7f4fa;color:#1b1b1b}" +
    ".pv-switch span{color:rgba(255,255,255,.6);padding:0 12px 0 10px;font-weight:400}" +
    "@media(max-width:520px){.pv-switch span{display:none}.pv-switch a{padding:10px 12px}}" +
    "@media(min-width:621px){.site-footer{padding-bottom:88px}}" + /* room so the switch never covers the badge or the last line */
    "@media print{.pv-switch{display:none}}";
  document.head.appendChild(css);
  var nav = document.createElement("nav");
  nav.className = "pv-switch";
  nav.setAttribute("aria-label", "Switch sample");
  var tag = document.createElement("span");
  tag.textContent = "Concept by Filipe Valente";
  nav.appendChild(tag);
  samples.forEach(function (s) {
    var a = document.createElement("a");
    a.href = "../" + s.path + "/";
    a.textContent = s.label;
    if (here.indexOf("/" + s.path + "/") > -1) a.setAttribute("aria-current", "page");
    nav.appendChild(a);
  });
  document.body.appendChild(nav);
})();
