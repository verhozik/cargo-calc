'use strict';
chrome.runtime.onMessage.addListener(function (m, sender, send) {
  if (m && m.type === 'CC_EXT_IMPORT' && m.item) {
    window.postMessage({ source: 'cargo-ext', item: m.item }, '*');
    if (send) send({ ok: true });
  }
});
chrome.storage.local.get('pendingImport', function (r) {
  if (r && r.pendingImport) {
    window.postMessage({ source: 'cargo-ext', item: r.pendingImport }, '*');
    chrome.storage.local.remove('pendingImport');
  }
});
