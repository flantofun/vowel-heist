// Vowel Heist — input: keyboard (A E I O U, H, Backspace, Enter), tapping
// the vowel plates, and dragging a plate onto the word. One gesture = one
// vowel into the next empty slot, exactly like one key press.
import { VOWELS } from './game.js';

export function bindInput(game, render, hooks = {}) {
  const onVowel = (v) => {
    game.pressVowel(v);
    render(game.state);
  };

  // ---- tray: tap + drag (pointer events cover mouse and touch) ----
  const tray = document.getElementById('tray');
  let drag = null; // {vowel, ghost, moved, x0, y0}
  let suppressClick = false;

  tray.addEventListener('pointerdown', (ev) => {
    const btn = ev.target.closest('.vowel-key');
    if (!btn || game.state.screen !== 'play') return;
    drag = { vowel: btn.dataset.vowel, ghost: null, moved: false, x0: ev.clientX, y0: ev.clientY };
  });
  window.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) > 9) {
      drag.moved = true;
      const ghost = document.createElement('div');
      ghost.className = 'drag-ghost';
      ghost.textContent = drag.vowel;
      const src = tray.querySelector(`[data-vowel="${drag.vowel}"]`);
      ghost.style.background = getComputedStyle(src).background;
      document.body.appendChild(ghost);
      drag.ghost = ghost;
    }
    if (drag.ghost) {
      drag.ghost.style.left = `${ev.clientX}px`;
      drag.ghost.style.top = `${ev.clientY}px`;
      const next = document.querySelector('.tile.vowel-slot.next');
      if (next) {
        const r = next.getBoundingClientRect();
        const over = ev.clientX >= r.left - 14 && ev.clientX <= r.right + 14 && ev.clientY >= r.top - 14 && ev.clientY <= r.bottom + 14;
        next.classList.toggle('drop-hover', over);
      }
    }
  });
  window.addEventListener('pointerup', (ev) => {
    if (!drag) return;
    const wasDrag = drag.moved;
    if (drag.ghost) drag.ghost.remove();
    document.querySelectorAll('.tile.drop-hover').forEach((t) => t.classList.remove('drop-hover'));
    if (wasDrag) {
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 60);
      onVowel(drag.vowel); // a drop anywhere commits — the plate flies to the next slot
    }
    drag = null;
  });
  tray.addEventListener('click', (ev) => {
    const btn = ev.target.closest('.vowel-key');
    if (!btn || suppressClick) return;
    onVowel(btn.dataset.vowel);
  });

  // ---- keyboard ----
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
    else if (ev.key === 'Backspace') { ev.preventDefault(); game.undoLast(); render(game.state); }
  });

  // ---- buttons ----
  document.getElementById('play-btn').addEventListener('click', () => { game.startGame(); render(game.state); });
  document.getElementById('demo-btn').addEventListener('click', () => { if (hooks.onDemo) hooks.onDemo(); });
  document.getElementById('hint-btn').addEventListener('click', () => { game.useHint(); render(game.state); });
  document.getElementById('undo-btn').addEventListener('click', () => { game.undoLast(); render(game.state); });
  document.getElementById('shuffle-btn').addEventListener('click', () => {
    const keys = [...tray.children];
    for (let i = keys.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [keys[i], keys[j]] = [keys[j], keys[i]];
    }
    keys.forEach((k) => tray.appendChild(k));
  });
  document.getElementById('next-btn').addEventListener('click', () => { game.nextRound(); render(game.state); });
  document.getElementById('again-btn').addEventListener('click', () => { game.startGame(); render(game.state); });
  document.getElementById('menu-btn').addEventListener('click', () => { game.toStart(); render(game.state); });
}
