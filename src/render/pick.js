// 描き手をえらぶ：WebGL（きれい）か 2D（かるい）。WebGL が使えない・とちゅうで失われたときは 2D。
import { create2D } from './draw2d.js';
import { createGL } from '../gl/renderer.js';

let glr = null, failed = false;

// mode：'gl' か 'light'。onLost：WebGL が失われて 2D にかわったとき
export function pickRenderer(mode, cv2, cvgl, onLost) {
  if (mode !== 'light' && !failed) {
    if (!glr) { glr = createGL(cvgl, () => { failed = true; onLost(); }); if (!glr) failed = true; }
    if (glr) { cvgl.hidden = false; cv2.hidden = true; return glr; }
  }
  cvgl.hidden = true; cv2.hidden = false;
  return create2D(cv2);
}
export const glUsable = () => !failed;
