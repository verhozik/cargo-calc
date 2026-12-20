  A.csv = function () {
    var d = A.boxRows();
    var text = C.brand.csvHeader()
      + [d.head].concat(d.rows).map(function (r) { return r.map(function (v) { return '"' + String(v).replace(/"/g,'""') + '"'; }).join(';'); }).join('\n')
      + C.brand.textFooter();
    U.download('cargo.csv', '\uFEFF' + text, 'text/csv;charset=utf-8');
    C.fx.toast('CSV скачан');
  };
  A.excel = function () {
    var d = A.boxRows();
    var paid = C.auth.access();
    var html = '<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body>'
      + '<table border="1" style="margin-bottom:8px"><tr><th>Источник</th><td>' + C.site + '</td></tr><tr><th>Тариф</th><td>' + (paid ? 'Подписка' : 'Демо / бесплатный') + '</td></tr></table>'
      + '<table border="1"><tr>' + d.head.map(function (h) { return '<th>' + C.U.esc(h) + '</th>'; }).join('') + '</tr>' + d.rows.map(function (r) { return '<tr>' + r.map(function (v) { return '<td>' + C.U.esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></body></html>';
    U.download('cargo.xls', html, 'application/vnd.ms-excel');
    C.fx.toast('Excel скачан');
  };
