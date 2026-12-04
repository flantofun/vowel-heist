// Vowel Heist — screenshot states. The app renders its own demo states from
// ?shot=start|play|end&seed=1, exactly like the kit's starter does, so the
// screenshots are real renders of this code in a browser. The clock is frozen
// in shot mode so every capture is identical.
import { createGame, skeletonOf, ROUNDS_PER_GAME } from './game.js';

function fixedWords() {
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
    // jump to round 4 (COMPUTER) and rebuild its skeleton from scratch
    game.state.round = 3;
    game.state.word = fixedWords()[3];
    game.state.slots = skeletonOf('COMPUTER');
    game.state.hearts = 3;
    game.state.hintUsed = false;
    game.state.lastResult = null;
    game.state.lastWrongAt = -1;
    game.state.screen = 'play';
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
  if (shot === 'end') {
    // Finished game: 9 of 10 cracked, best streak 5, final score 2480.
    try { localStorage.setItem('vowel-heist-best', '2100'); } catch { /* ignore */ }
    game.startGame(fixedWords());
    game.state.round = ROUNDS_PER_GAME - 1;
    game.state.score = 2480;
    game.state.streak = 0;
    game.state.bestStreak = 5;
    game.state.solved = 9;
    game.state.correctPresses = 41;
    game.state.totalPresses = 45;
    game.state.screen = 'over';
    return true;
  }
  return false;
}
