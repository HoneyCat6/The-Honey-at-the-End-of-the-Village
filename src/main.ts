import { text } from './data/text.ts';
import { createSceneView } from './render/scene.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#scene');
const notice = document.querySelector<HTMLElement>('#notice');
if (!canvas || !notice) throw new Error('index.html is missing #scene or #notice');

canvas.setAttribute('aria-label', text['scene.label']);

try {
  const view = createSceneView(canvas);
  // Nothing moves yet, so draw only when the size changes. The game loop arrives in M2.
  const draw = () => {
    view.resize();
    view.render();
  };
  window.addEventListener('resize', draw);
  draw();
} catch (error) {
  console.error(error);
  canvas.hidden = true;
  notice.textContent = text['error.webgl'];
  notice.hidden = false;
}
