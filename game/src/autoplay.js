// Vowel Heist — attract mode: the game plays itself. A small driver watches
// the state machine and presses vowels with human-ish timing (it peeks at
// the answer, like every demo mode does), throws in the odd mistake for
// drama, advances rounds, and loops whole games. Any real input takes over
// instantly — main.js wires that to stop().
import { VOWELS } from './game.js';

const rand = (a, b) => a + Math.random() * (b - a);

export function createAutoplay(game, render, onToggle) {
  let active = false;
  let pending = null; // timeout id for the next action
  let roundKey = null;
  let pressesThisRound = 0;
  let wrongDone = false;

  function schedule(fn, ms) {
    clearTimeout(pending);
    pending = setTimeout(() => { if (active) fn(); }, ms);
  }

  function thinkTime() {
    const s = game.state;
    let base = rand(430, 980);
    if (Math.random() < 0.08) base += rand(700, 1300); // a human pause
    if (s.secondsLeft <= 12) base = rand(240, 460); // hurry near the wire
    if (s.word && s.word.boss) base *= 1.25;
    return base;
  }

  function step() {
    if (!active) return;
    const s = game.state;
    if (s.screen === 'start') {
      schedule(() => { game.startGame(); render(s); step(); }, rand(500, 900));
      return;
    }
    if (s.screen === 'roundEnd') {
      schedule(() => { game.nextRound(); render(s); step(); }, rand(1200, 1700));
      return;
    }
    if (s.screen === 'over') {
      schedule(() => { game.toStart(); render(s); schedule(() => { if (active) { game.startGame(); render(s); step(); } }, 900); }, rand(2400, 3200));
      return;
    }
    // screen === 'play'
    const key = `${s.round}:${s.word.w}`;
    if (key !== roundKey) { roundKey = key; pressesThisRound = 0; wrongDone = false; }
    schedule(() => {
      if (!active || game.state.screen !== 'play') { step(); return; }
      const st = game.state;
      const i = game.nextSlot();
      if (i < 0) { step(); return; }
      pressesThisRound += 1;
      // Show off the hint once in a long round.
      if (pressesThisRound >= 7 && !st.hintUsed && st.score >= 50 && Math.random() < 0.6) {
        game.useHint(); render(st); step(); return;
      }
      // One dramatic mistake per game at most, never at 1 heart.
      let vowel = st.slots[i].ch;
      if (!wrongDone && st.hearts === 3 && st.streak >= 2 && Math.random() < 0.16) {
        const wrong = VOWELS.filter((v) => v !== vowel);
        vowel = wrong[Math.floor(Math.random() * wrong.length)];
        wrongDone = true;
      }
      game.pressVowel(vowel);
      render(st);
      step();
    }, thinkTime());
  }

  return {
    get active() { return active; },
    start() {
      if (active) return;
      active = true;
      roundKey = null;
      if (onToggle) onToggle(true);
      step();
    },
    stop(takeover = false) {
      if (!active) return;
      active = false;
      clearTimeout(pending);
      if (onToggle) onToggle(false);
      if (takeover) {
        game.toStart();
        render(game.state);
      }
    },
  };
}
