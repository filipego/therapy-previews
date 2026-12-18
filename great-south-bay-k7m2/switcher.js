/* Sample switcher: lets you jump between the two versions. Not part of any design. */
(function () {
  var samples = [
    { path: "v1", label: "Version 1" },
    { path: "v2", label: "Version 2" }
  ];
  var here = location.pathname;
  var old = document.querySelector(".concept-tag");
  if (old) old.remove();
  var css = document.createElement("style");
  css.textContent =
    ".gsb-switch{position:fixed;left:50%;bottom:var(--gsb-switch-bottom,16px);transform:translateX(-50%);z-index:9999;display:flex;align-items:center;gap:4px;padding:4px;border-radius:999px;background:rgba(20,24,70,.92);box-shadow:0 8px 24px rgba(20,24,70,.25);font:500 13px/1 -apple-system,BlinkMacSystemFont,'Helvetica Neue',sans-serif;white-space:nowrap}" +
    ".gsb-switch a{color:#fff;text-decoration:none;padding:10px 14px;border-radius:999px}" +
    ".gsb-switch a:hover,.gsb-switch a:focus-visible{background:rgba(255,255,255,.14);outline:none}" +
    ".gsb-switch a[aria-current]{background:#9dc8d4;color:#141846}" +
    ".gsb-switch span{color:rgba(255,255,255,.6);padding:0 12px 0 10px;font-weight:400}" +
    "@media(max-width:520px){.gsb-switch span{display:none}.gsb-switch a{padding:10px 12px}}" +
    "@media print{.gsb-switch{display:none}}";
  document.head.appendChild(css);
  var nav = document.createElement("nav");
  nav.className = "gsb-switch";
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
