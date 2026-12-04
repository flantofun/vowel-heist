// Vowel Heist — bootstrap: wire the state machine, the renderer and input,
// run the round clock, and honour ?shot= demo states for screenshots.
import { createGame } from './game.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { applyShot } from './shots.js';

const game = createGame((state) => render(state));
bindInput(game, render);

const params = new URLSearchParams(location.search);
const isShot = applyShot(game, params);
render(game.state);

// The round clock ticks once a second during play — frozen in shot mode so
// screenshots are stable, and frozen on every other screen.
setInterval(() => {
  if (isShot) return;
  if (game.state.screen !== 'play') return;
  game.tick();
  render(game.state);
}, 1000);
