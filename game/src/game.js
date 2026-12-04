// Vowel Heist — game state machine (pure logic, no DOM).
// The twist: every vowel was stolen from the word. The player puts vowels back,
// left to right, one key press at a time. A wrong vowel costs a heart.
import { WORD_BANK } from './words.js';

export const VOWELS = ['A', 'E', 'I', 'O', 'U'];
export const ROUNDS_PER_GAME = 10;
export const ROUND_SECONDS = 45;
export const BOSS_SECONDS = 60;
export const MAX_HEARTS = 3;
export const HINT_COST = 50;

export function isVowel(ch) { return VOWELS.includes(ch); }

/** The word as the player sees it: consonants shown, vowels as blanks. */
export function skeletonOf(word) {
  return [...word].map((ch) => ({ ch, shown: !isVowel(ch), filled: false, wrong: false }));
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Pick 10 words for a game: easy first, boss last. No repeats. */
export function dealWords() {
  const byTier = (t) => shuffle(WORD_BANK.filter((e) => e.t === t));
  const t1 = byTier(1), t2 = byTier(2), t3 = byTier(3);
  const picks = [...t1.slice(0, 3), ...t2.slice(0, 3), ...t3.slice(0, 3), t3[3]];
  return picks.map((entry, i) => ({ ...entry, boss: i === ROUNDS_PER_GAME - 1 }));
}

export function createGame(onChange) {
  const state = {
    screen: 'start', // start | play | roundEnd | over
    round: 0, // 0-based index into words
    words: [],
    word: null, // current entry {w, c, h, t, boss}
    slots: [], // skeleton cells
    hearts: MAX_HEARTS,
    secondsLeft: ROUND_SECONDS,
    score: 0,
    streak: 0,
    bestStreak: 0,
    solved: 0,
    correctPresses: 0,
    totalPresses: 0,
    hintUsed: false,
    lastResult: null, // {ok, points, reason} shown on the round-end screen
    lastWrongAt: -1, // slot index that just flashed wrong
  };

  function emit() { onChange(state); }

  function setupRound() {
    const entry = state.words[state.round];
    state.word = entry;
    state.slots = skeletonOf(entry.w);
    state.hearts = MAX_HEARTS;
    state.secondsLeft = entry.boss ? BOSS_SECONDS : ROUND_SECONDS;
    state.hintUsed = false;
    state.lastResult = null;
    state.lastWrongAt = -1;
    state.screen = 'play';
    emit();
  }

  function startGame(words) {
    state.words = words ?? dealWords();
    state.round = 0;
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.solved = 0;
    state.correctPresses = 0;
    state.totalPresses = 0;
    setupRound();
  }

  /** Next empty vowel slot, or -1 when the word is complete. */
  function nextSlot() {
    return state.slots.findIndex((s) => !s.shown && !s.filled);
  }

  function solveRound() {
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.solved += 1;
    const base = 100 + 10 * state.word.w.length + state.secondsLeft + 25 * state.streak;
    const points = state.word.boss ? base * 2 : base;
    state.score += points;
    state.lastResult = { ok: true, points, reason: state.word.boss ? 'BOSS WORD CRACKED — double points!' : 'Word cracked!' };
    state.screen = 'roundEnd';
    emit();
  }

  function failRound(reason) {
    state.streak = 0;
    state.lastResult = { ok: false, points: 0, reason };
    // reveal the stolen vowels so the player sees the answer
    for (const s of state.slots) if (!s.shown) s.filled = true;
    state.screen = 'roundEnd';
    emit();
  }

  /** A vowel key press. Returns 'right' | 'wrong' | 'ignored'. */
  function pressVowel(vowel) {
    if (state.screen !== 'play') return 'ignored';
    const i = nextSlot();
    if (i < 0) return 'ignored';
    state.totalPresses += 1;
    const cell = state.slots[i];
    if (cell.ch === vowel) {
      cell.filled = true;
      cell.wrong = false;
      state.correctPresses += 1;
      state.lastWrongAt = -1;
      emit();
      if (nextSlot() < 0) solveRound();
      return 'right';
    }
    cell.wrong = true;
    state.lastWrongAt = i;
    state.hearts -= 1;
    emit();
    if (state.hearts <= 0) failRound('Out of hearts — the thief got away with this one.');
    return 'wrong';
  }

  /** Reveal the next missing vowel for HINT_COST points. */
  function useHint() {
    if (state.screen !== 'play' || state.hintUsed || state.score < HINT_COST) return false;
    const i = nextSlot();
    if (i < 0) return false;
    state.slots[i].filled = true;
    state.slots[i].hinted = true;
    state.slots[i].wrong = false;
    state.score -= HINT_COST;
    state.hintUsed = true;
    emit();
    if (nextSlot() < 0) solveRound();
    return true;
  }

  /**
   * Take back the most recent vowel the PLAYER placed (hint reveals stay).
   * The slot empties and must be pressed again; press history is untouched.
   */
  function undoLast() {
    if (state.screen !== 'play') return false;
    for (let i = state.slots.length - 1; i >= 0; i--) {
      const s = state.slots[i];
      if (!s.shown && s.filled && !s.hinted) {
        s.filled = false;
        s.wrong = false;
        state.lastWrongAt = -1;
        emit();
        return true;
      }
    }
    return false;
  }

  /** One second of the round clock. */
  function tick() {
    if (state.screen !== 'play') return;
    state.secondsLeft -= 1;
    if (state.secondsLeft <= 0) {
      state.secondsLeft = 0;
      failRound('Time ran out — the thief vanished.');
      return;
    }
    emit();
  }

  function nextRound() {
    if (state.round + 1 >= ROUNDS_PER_GAME) {
      state.screen = 'over';
      emit();
      return;
    }
    state.round += 1;
    setupRound();
  }

  function toStart() {
    state.screen = 'start';
    emit();
  }

  return { state, startGame, pressVowel, useHint, undoLast, tick, nextRound, toStart, nextSlot };
}
