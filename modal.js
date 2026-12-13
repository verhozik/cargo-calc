/* ===== modal.js: полноэкранный просмотр фото (свайп, стрелки, кнопка «назад») ===== */
let _pv = { list: [], idx: 0 };
let _pvPushed = false;

function openPhotoFromThumb(img) {
  const gallery = img.closest('.photos-gallery');
  const imgs = Array.from(gallery.querySelectorAll('.photo-thumb img'));
  _pv.list = imgs.map(i => i.src);
  _pv.idx = Math.max(0, imgs.indexOf(img));
  showPv();
  document.getElementById('photoModal').classList.add('active');
  if (!_pvPushed) { history.pushState({ pv: 1 }, ''); _pvPushed = true; }
}
function showPv() {
  document.getElementById('modalPhoto').src = _pv.list[_pv.idx] || '';
  document.getElementById('pvCounter').textContent = (_pv.idx + 1) + ' / ' + (_pv.list.length || 0);
}
function pvStep(dir) {
  if (!_pv.list.length) return;
  _pv.idx = (_pv.idx + dir + _pv.list.length) % _pv.list.length;
  showPv();
}
function closePhotoModal() {
  const m = document.getElementById('photoModal');
  if (!m.classList.contains('active')) return;
  m.classList.remove('active');
  if (_pvPushed) { _pvPushed = false; history.back(); }
}
/* Кнопка «назад» на телефоне закрывает только фото, а не весь калькулятор */
window.addEventListener('popstate', () => {
  const m = document.getElementById('photoModal');
  if (m.classList.contains('active')) { m.classList.remove('active'); _pvPushed = false; }
});
/* Свайп влево/вправо для перелистывания */
(function () {
  let sx = 0, sy = 0;
  document.addEventListener('touchstart', e => {
    const m = document.getElementById('photoModal');
    if (!m || !m.classList.contains('active')) return;
    const t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY;
  }, { passive: true });
  document.addEventListener('touchend', e => {
    const m = document.getElementById('photoModal');
    if (!m || !m.classList.contains('active')) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - sx, dy = t.clientY - sy;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) pvStep(dx < 0 ? 1 : -1);
  }, { passive: true });
})();
