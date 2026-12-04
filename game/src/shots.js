// Vowel Heist — screenshot states. The app renders its own demo states from
// ?shot=start|play|boss|end&seed=1, so the screenshots are real renders of
// this code in a browser. The clock is frozen in shot mode so every capture
// is identical; the shot script fires the particle effects itself, a beat
// before capture, so bursts are caught mid-flight.
import { createGame, skeletonOf, ROUNDS_PER_GAME } from './game.js';
import { setPlaySeconds } from './render.js';

export function fixedWords() {
  // A fixed 10-round deal for the demo: COMPUTER is the round in progress.
  const mk = (w, c, h, t, boss = false) => ({ w, c, h, t, boss });
  return [
    mk('APPLE', 'Food', 'Keeps the doctor away', 1),
    mk('BANANA', 'Food', 'A yellow fruit monkeys love', 1),
    mk('TIGER', 'Animal', 'Striped big cat', 1),
    mk('COMPUTER', 'Tech', 'It runs programs and games', 2),
    mk('VOLCANO', 'Nature', 'A mountain that erupts', 2),
    mk('RAINBOW', 'Sky', 'Seven colours after the rain', 2),
    mk('CHOCOLATE', 'Food', 'Sweet, brown, made from cocoa', 2),
    mk('ELEPHANT', 'Animal', 'The largest land animal, with a trunk', 2),
    mk('LIBRARY', 'Place', 'Borrow a book, keep it quiet', 2),
    mk('CONSTELLATION', 'Space', 'A picture drawn by the stars', 3, true),
  ];
}

function jumpTo(game, idx) {
  const words = fixedWords();
  game.state.round = idx;
  game.state.word = words[idx];
  game.state.slots = skeletonOf(words[idx].w);
  game.state.hintUsed = false;
  game.state.lastResult = null;
  game.state.lastWrongAt = -1;
  game.state.screen = 'play';
}

/** Apply a demo state to a fresh game. Returns true when a shot was applied. */
export function applyShot(game, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  // Shot mode owns its storage: wipe any earlier run's best score so every
  // capture is identical, then seed a fixed previous best for the end shot.
  try { localStorage.clear(); } catch { /* storage unavailable: ignore */ }
  if (shot === 'start') {
    game.toStart();
    return true;
  }
  if (shot === 'play') {
    // Mid-round: COMPUTER with O and U already recovered, the E still blank,
    // streak x3, score 1240, 32 seconds on the clock, all hearts intact.
    game.startGame(fixedWords());
    jumpTo(game, 3);
    game.state.hearts = 3;
    for (const v of ['O', 'U']) game.pressVowel(v);
    game.state.secondsLeft = 32;
    game.state.score = 1240;
    game.state.streak = 3;
    game.state.bestStreak = 3;
    game.state.solved = 3;
    game.state.correctPresses = 9;
    game.state.totalPresses = 10;
    return true;
  }
  if (shot === 'boss') {
    // The boss vault: CONSTELLATION half-cracked (O, E, A back; I, O still
    // stolen), streak x6, 2 hearts, and the clock in the red at 8 seconds.
    game.startGame(fixedWords());
    jumpTo(game, 9);
    game.state.hearts = 2;
    for (const v of ['O', 'E', 'A']) game.pressVowel(v);
    game.state.secondsLeft = 8;
    game.state.score = 2350;
    game.state.streak = 6;
    game.state.bestStreak = 6;
    game.state.solved = 9;
    game.state.correctPresses = 34;
    game.state.totalPresses = 37;
    return true;
  }
  if (shot === 'end') {
    // A perfect heist: 10 of 10 cracked, 94% accuracy, grade S, score 3120.
    try { localStorage.setItem('vowel-heist-best', '2750'); } catch { /* ignore */ }
    game.startGame(fixedWords());
    game.state.round = ROUNDS_PER_GAME - 1;
    game.state.score = 3120;
    game.state.streak = 10;
    game.state.bestStreak = 7;
    game.state.solved = 10;
    game.state.correctPresses = 44;
    game.state.totalPresses = 47;
    game.state.screen = 'over';
    setPlaySeconds(96);
    return true;
  }
  return false;
}
