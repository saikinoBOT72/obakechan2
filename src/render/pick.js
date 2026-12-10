// 描き手をえらぶ：WebGL（きれい）か 2D（かるい）。WebGL が使えない・とちゅうで失われたときは 2D。
// 失われたとき（iPhone は裏にいる間に落とすことがある）は、新しい canvas にして、次にえらばれたときにやりなおす（3回まで）。
import { create2D } from './draw2d.js';
import { createGL } from '../gl/renderer.js';

let glr = null, failed = false, lost = 0;

// mode：'gl' か 'light'。onLost：WebGL が失われて 2D にかわったとき
export function pickRenderer(mode, cv2, cvgl, onLost) {
  if (mode !== 'light' && !failed) {
    if (!glr) {
      glr = createGL(cvgl, () => {
        glr = null; failed = ++lost >= 3;
        const fresh = cvgl.cloneNode(false); fresh.hidden = true; cvgl.replaceWith(fresh);   // 失われた canvas は使い回せない
        onLost();
      });
      if (!glr) failed = true;
    }
    if (glr) { cvgl.hidden = false; cv2.hidden = true; return glr; }
  }
  cvgl.hidden = true; cv2.hidden = false;
  return create2D(cv2);
}
export const glUsable = () => !failed;
