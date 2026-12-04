// Vowel Heist — bootstrap: wire the state machine, the renderer, input, the
// particle stage and the attract-mode autoplay; run the round clock; honour
// ?shot= demo states for screenshots.
import { createGame } from './game.js';
import { render, setPlaySeconds } from './render.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';
import { fxInit, coinBurst, coinRain, scorePop, centerOf } from './fx.js';
import { createAutoplay } from './autoplay.js';

fxInit();
const game = createGame((state) => render(state));

const badge = document.getElementById('demo-badge');
const autoplay = createAutoplay(game, render, (on) => {
  badge.classList.toggle('hidden', !on);
});
bindInput(game, render, { onDemo: () => autoplay.start() });

const params = new URLSearchParams(location.search);
const isShot = applyShot(game, params);
render(game.state);

// Take over from the demo the moment a human touches anything.
if (!isShot) {
  const takeover = (ev) => {
    if (!autoplay.active) return;
    if (ev.target && ev.target.closest && ev.target.closest('#demo-btn')) return;
    autoplay.stop(true);
  };
  document.addEventListener('pointerdown', takeover, true);
  document.addEventListener('keydown', takeover, true);
}

// Hooks for the screenshot script: fire effects on demand so captures catch
// coins mid-flight.
window.__vhFx = { coinBurst, coinRain, scorePop, centerOf };

// Round clock + time-in-vault stat + idle attract mode.
let playSecs = 0;
let idleSecs = 0;
setInterval(() => {
  if (isShot) return;
  const s = game.state.screen;
  if (s === 'play' && !autoplay.active) {
    game.tick();
    playSecs += 1;
    setPlaySeconds(playSecs);
    render(game.state);
    idleSecs = 0;
  } else if (s === 'play' && autoplay.active) {
    game.tick(); // the demo plays against the real clock
    render(game.state);
    idleSecs = 0;
  } else if (s === 'start') {
    playSecs = 0;
    setPlaySeconds(0);
    idleSecs += 1;
    if (idleSecs >= 12 && !autoplay.active) autoplay.start(); // attract mode
  } else {
    idleSecs = 0;
  }
}, 1000);
