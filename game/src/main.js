// Boot and the game loop: build the match, wire input and sound,
// run the update at a capped delta, and draw every frame. The
// match is exposed on window for headless play-testing only.
import { CONFIG } from './config.js';
import { Input } from './input.js';
import { SoundFX } from './audio.js';
import { createMatch, updateMatch } from './match.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.canvasWidth;
canvas.height = CONFIG.canvasHeight;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const match = createMatch(seed);
const input = new Input(canvas);
const sounds = new SoundFX();

if (params.has('shot')) {
  applyShot(match, params);
}

window.__match = match;
window.__input = input;

let last = performance.now();
let time = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  updateMatch(match, input, sounds, dt);
  input.endFrame();
  render(ctx, match, time);
  requestAnimationFrame(frame);
}

// Sound needs a user gesture first; unlock it on the first one.
window.addEventListener('pointerdown', () => sounds.ensure(), { once: true });
window.addEventListener('keydown', () => sounds.ensure(), { once: true });
// M mutes the crowd and the whistle without stopping the match.
window.addEventListener('keydown', (event) => {
  if (event.key.toLowerCase() === 'm') sounds.toggleMute();
});

requestAnimationFrame(frame);
