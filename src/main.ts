import { t } from './data/text.ts';
import { startGame } from './game.ts';
import { createSceneView } from './render/scene.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#scene');
const notice = document.querySelector<HTMLElement>('#notice');
const ui = document.querySelector<HTMLElement>('#ui');
if (!canvas || !notice || !ui) throw new Error('index.html is missing #scene, #notice or #ui');

canvas.setAttribute('aria-label', t('scene.label'));

try {
  startGame(canvas, ui, createSceneView(canvas));
} catch (error) {
  console.error(error);
  canvas.hidden = ui.hidden = true;
  notice.textContent = t('error.webgl');
  notice.hidden = false;
}
