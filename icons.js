/* ===== icons.js: хелпер иконок + стили .ic (вставляются сами, styles.css трогать не надо) ===== */
(function(){
  const s = document.createElement('style');
  s.textContent = `.ic{width:1.05em;height:1.05em;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.18em;flex:none}
.ic.big{width:40px;height:40px;stroke-width:1.3}
button .ic, .tab .ic, label .ic{margin-right:0}
h1 .ic{width:1.1em;height:1.1em}`;
  document.head.appendChild(s);
})();
function ic(n){ return `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`; }
/* недостающие символы спрайта: добавляются только если их нет */
(function () {
  var extra = {
    grip: '<circle cx="9" cy="6" r="1.3"/><circle cx="15" cy="6" r="1.3"/><circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/><circle cx="9" cy="18" r="1.3"/><circle cx="15" cy="18" r="1.3"/>',
    van: '<path d="M3 7h10v9H3z"/><path d="M13 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="1.6"/><circle cx="16.5" cy="18" r="1.6"/>',
    print: '<path d="M7 8V3h10v5"/><rect x="4" y="8" width="16" height="8" rx="2"/><path d="M7 16h10v5H7z"/>',
    cu: '<path d="M6 15l6-6 6 6"/>',
    cd: '<path d="M6 9l6 6 6-6"/>',
    cl: '<path d="M15 6l-6 6 6 6"/>',
    cr: '<path d="M9 6l6 6-6 6"/>',
    cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.4"/>',
    img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
    life: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.6"/><path d="M5.6 5.6l3.8 3.8M14.6 14.6l3.8 3.8M18.4 5.6l-3.8 3.8M9.4 14.6l-3.8 3.8"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    sort: '<path d="M7 4v16M4 17l3 3 3-3"/><path d="M17 20V4M14 7l3-3 3 3"/>',
    eye: '<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.6"/>'
  };
  var host = document.querySelector("svg[style*='display:none']");
  if (!host) { host = document.createElementNS("http://www.w3.org/2000/svg", "svg"); host.style.display = "none"; document.body.appendChild(host); }
  Object.keys(extra).forEach(function (id) {
    if (document.getElementById("i-" + id)) return;
    var s = document.createElementNS("http://www.w3.org/2000/svg", "symbol");
    s.setAttribute("id", "i-" + id);
    s.setAttribute("viewBox", "0 0 24 24");
    s.innerHTML = extra[id];
    host.appendChild(s);
  });
})();
