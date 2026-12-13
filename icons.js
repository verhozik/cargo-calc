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
