// Vowel Heist — input: physical keyboard (A E I O U, Enter, H) and the
// on-screen vowel buttons. One press = one vowel into the next empty slot.
import { VOWELS } from './game.js';

export function bindInput(game, render) {
  const onVowel = (v) => {
    game.pressVowel(v);
    render(game.state);
  };
  document.querySelectorAll('.vowel-key').forEach((btn) => {
    btn.addEventListener('click', () => onVowel(btn.dataset.vowel));
  });
  document.addEventListener('keydown', (ev) => {
    if (game.state.screen !== 'play') {
      if (ev.key === 'Enter') {
        if (game.state.screen === 'start') { game.startGame(); render(game.state); }
        else if (game.state.screen === 'roundEnd') { game.nextRound(); render(game.state); }
        else if (game.state.screen === 'over') { game.startGame(); render(game.state); }
      }
      return;
    }
    const k = ev.key.toUpperCase();
    if (VOWELS.includes(k)) onVowel(k);
    else if (k === 'H') { game.useHint(); render(game.state); }
  });
  document.getElementById('play-btn').addEventListener('click', () => { game.startGame(); render(game.state); });
  document.getElementById('hint-btn').addEventListener('click', () => { game.useHint(); render(game.state); });
  document.getElementById('next-btn').addEventListener('click', () => { game.nextRound(); render(game.state); });
  document.getElementById('again-btn').addEventListener('click', () => { game.startGame(); render(game.state); });
  document.getElementById('menu-btn').addEventListener('click', () => { game.toStart(); render(game.state); });
}
