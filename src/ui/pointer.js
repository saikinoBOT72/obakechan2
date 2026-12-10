// 画面のタッチ：横にずらすとカメラが動き（onDrag）、ずらさずに離すとタップ（onTap）
export function bindPointer(el, onDrag, onTap) {
  let down = null;
  el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, last: e.clientX, drag: false }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => {
    if (!down) return;
    if (!down.drag && Math.abs(e.clientX - down.x) > 8) down.drag = true;
    if (down.drag) { onDrag(e.clientX - down.last); down.last = e.clientX; }
  });
  el.addEventListener('pointerup', (e) => {
    if (down && !down.drag) { const r = el.getBoundingClientRect(); onTap(e.clientX - r.left, e.clientY - r.top); }
    down = null;
  });
  el.addEventListener('pointercancel', () => { down = null; });
}
