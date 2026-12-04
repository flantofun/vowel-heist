// Vowel Heist — DOM rendering with juice. render(state) repaints the active
// screen; a small diff against the previous frame drives the one-shot
// animations (tile flips, coin bursts, heart cracks, score pops) so the pure
// logic in game.js never has to know about any of it.
import { MAX_HEARTS, ROUND_SECONDS, BOSS_SECONDS } from './game.js';
import { coinBurst, coinRain, scorePop, shake, centerOf } from './fx.js';

const $ = (id) => document.getElementById(id);

// Best score survives in local storage; a sandboxed file:// page may refuse
// it, so every access is guarded and the game plays on without it.
function getBest() {
  try { return Number(localStorage.getItem('vowel-heist-best') || 0); } catch { return 0; }
}
function setBest(score) {
  try { localStorage.setItem('vowel-heist-best', String(score)); } catch { /* ignore */ }
}

// Seconds actually spent inside rounds, fed by the clock in main.js.
let playSeconds = 0;
export function setPlaySeconds(n) { playSeconds = n; }
export function resetPlaySeconds() { playSeconds = 0; }

const HEART_SVG = '<svg viewBox="0 0 32 30"><path d="M16 27 C6 19 3 13 3 8.5 C3 4.4 6.2 2 9.6 2 C12.4 2 14.9 3.6 16 6 C17.1 3.6 19.6 2 22.4 2 C25.8 2 29 4.4 29 8.5 C29 13 26 19 16 27 Z"/></svg>';

// ---- frame diffing -------------------------------------------------------
let prev = null; // {key, filled:[], hearts, score, wrongAt}
let wrongTimer = null;
let moodTimer = null;

function setMood(mood, revertMs = 0) {
  const thief = $('thief');
  if (!thief) return;
  thief.className = 'mood-' + mood;
  clearTimeout(moodTimer);
  if (revertMs) moodTimer = setTimeout(() => {
    thief.className = $('stage').dataset.boss === 'true' ? 'mood-panic-loop' : 'mood-idle';
  }, revertMs);
}

function showScreen(name) {
  $('stage').dataset.screen = name;
  if (name !== 'play') $('stage').dataset.boss = 'false';
  for (const s of ['start', 'play', 'roundEnd', 'over']) {
    $(`screen-${s}`).classList.toggle('hidden', s !== name);
  }
  if (name !== 'play') $('stage').classList.remove('alarm');
}

function heartsHtml(hearts, crackIdx) {
  let out = '';
  for (let i = 0; i < MAX_HEARTS; i++) {
    out += `<span class="heart ${i < hearts ? 'on' : 'off'}${i === crackIdx ? ' crack' : ''}">${HEART_SVG}</span>`;
  }
  return out;
}

function tileEl(cell, extra = '') {
  const el = document.createElement('span');
  let cls = 'tile';
  if (cell.shown) cls += ' consonant';
  else if (cell.filled) cls += ' filled' + (cell.hinted ? ' hinted' : '');
  else cls += ' vowel-slot';
  el.className = cls + extra;
  el.textContent = cell.shown || cell.filled ? cell.ch : '';
  return el;
}

function renderPlay(state) {
  const w = state.word;
  const key = `${state.round}:${w.w}`;
  const sameRound = prev && prev.key === key;
  const maxSec = w.boss ? BOSS_SECONDS : ROUND_SECONDS;

  $('round-label').textContent = w.boss ? `ROUND ${state.round + 1} — 👹 BOSS WORD` : `ROUND ${state.round + 1} / 10`;
  const scoreEl = $('score-value');
  scoreEl.textContent = state.score;
  if (sameRound && state.score > prev.score) {
    scoreEl.classList.remove('pop'); void scoreEl.offsetWidth; scoreEl.classList.add('pop');
  }
  $('streak-value').innerHTML = state.streak > 1 ? `<span class="flame">🔥</span> STREAK ×${state.streak}` : '';

  const chip = $('category-chip');
  chip.textContent = w.boss ? '👹 BOSS — NO CLUE' : w.c;
  chip.classList.toggle('boss', !!w.boss);
  $('clue-line').textContent = w.boss ? 'No clue. No mercy. The longest word of the night.' : w.h;

  const crackIdx = sameRound && state.hearts < prev.hearts ? state.hearts : -1;
  $('hearts').innerHTML = heartsHtml(state.hearts, crackIdx);

  const timer = $('timer');
  $('timer-fill').style.width = `${(state.secondsLeft / maxSec) * 100}%`;
  $('timer-text').textContent = `${state.secondsLeft}s`;
  const danger = state.secondsLeft <= 10 && state.secondsLeft > 0;
  timer.classList.toggle('danger', danger);
  $('stage').classList.toggle('alarm', danger);

  $('vault').classList.toggle('boss', !!w.boss);
  $('stage').dataset.boss = w.boss ? 'true' : 'false';
  if (w.boss) $('thief').className = 'mood-panic-loop';
  else if ($('thief').className === 'mood-panic-loop') $('thief').className = 'mood-idle';
  $('vault-caption').textContent = w.boss
    ? 'THE BOSS VAULT — CRACK IT AND THE MASTER GEM IS YOURS (DOUBLE LOOT)'
    : 'EVERY VOWEL YOU CRACK IS LOOT IN YOUR BAG. CRACK THE WORD TO OPEN THE VAULT.';

  const tiles = $('tiles');
  tiles.innerHTML = '';
  const nextIdx = state.slots.findIndex((s) => !s.shown && !s.filled);
  let newFilledEl = null;
  state.slots.forEach((cell, i) => {
    const justFilled = sameRound && cell.filled && !prev.filled[i];
    const el = tileEl(cell, (justFilled ? ' just-filled' : '') + (cell.wrong ? ' wrong' : ''));
    if (i === nextIdx) el.classList.add('next');
    el.dataset.idx = i;
    tiles.appendChild(el);
    if (justFilled) newFilledEl = el;
  });
  if (newFilledEl) {
    const c = centerOf(newFilledEl);
    coinBurst(c.x, c.y, 13);
  }

  const hintBtn = $('hint-btn');
  hintBtn.disabled = state.hintUsed || state.score < 50;
  hintBtn.textContent = state.hintUsed ? '💡 HINT USED' : '💡 HINT −50';
  $('undo-btn').disabled = !state.slots.some((s) => !s.shown && s.filled && !s.hinted);

  if (state.lastWrongAt >= 0 && (!sameRound || prev.wrongAt !== state.lastWrongAt)) {
    shake();
    setMood('panic', 480);
    clearTimeout(wrongTimer);
    wrongTimer = setTimeout(() => {
      if (state.lastWrongAt >= 0) {
        state.slots[state.lastWrongAt].wrong = false;
        state.lastWrongAt = -1;
        renderPlay(state);
      }
    }, 450);
  }

  prev = {
    key,
    filled: state.slots.map((s) => s.filled),
    hearts: state.hearts,
    score: state.score,
    wrongAt: state.lastWrongAt,
  };
}

function renderRoundEnd(state) {
  const r = state.lastResult;
  $('end-banner').textContent = r.ok ? '🔓 WORD CRACKED!' : '😈 THE THIEF ESCAPED';
  $('end-banner').className = 'banner ' + (r.ok ? 'good' : 'bad');
  const wordEl = $('end-word');
  wordEl.innerHTML = '';
  [...state.word.w].forEach((ch, i) => {
    const cell = state.slots[i] || { ch, shown: true };
    const el = tileEl({ ...cell, ch, filled: true });
    el.style.animation = `flipIn .45s ${i * 0.06}s cubic-bezier(.2,1.6,.4,1) both`;
    wordEl.appendChild(el);
  });
  $('end-reason').textContent = r.reason;
  $('end-points').textContent = r.ok ? `+${r.points} LOOT 🪙` : 'No loot this round — the thief keeps it';
  $('end-score').textContent = `Score: ${state.score}   •   Streak: ${state.streak}`;
  $('next-btn').textContent = state.round + 1 >= 10 ? 'SEE FINAL SCORE' : 'NEXT ROUND →';
  setMood(r.ok ? 'happy' : 'panic', 650);
  if (r.ok) {
    const c = centerOf(wordEl);
    coinBurst(c.x, c.y, 26, 1.5);
    scorePop(c.x, c.y - 56, `+${r.points}`);
  }
  prev = null;
}

export function gradeOf(state) {
  const acc = state.totalPresses === 0 ? 100 : (state.correctPresses / state.totalPresses) * 100;
  if (state.solved === 10 && acc >= 85) return 'S';
  if (state.solved >= 8 || (state.solved >= 7 && acc >= 75)) return 'A';
  if (state.solved >= 5) return 'B';
  return 'C';
}

function renderOver(state) {
  const grade = gradeOf(state);
  const stamp = $('grade-stamp');
  stamp.textContent = grade;
  stamp.className = 'grade-stamp grade-' + grade;
  $('final-score').textContent = state.score;
  $('stat-solved').textContent = `${state.solved} / 10`;
  $('stat-streak').textContent = `×${state.bestStreak}`;
  const acc = state.totalPresses === 0 ? 100 : Math.round((state.correctPresses / state.totalPresses) * 100);
  $('stat-accuracy').textContent = `${acc}%`;
  $('stat-time').textContent = `${playSeconds}s`;
  const verdict = $('verdict');
  if (grade === 'S') verdict.textContent = '🏆 PERFECT HEIST — every vowel recovered, barely a scratch!';
  else if (grade === 'A') verdict.textContent = '🥇 Master thief-catcher. The vowels fear you.';
  else if (grade === 'B') verdict.textContent = '🥈 A solid haul. The thief will be back.';
  else verdict.textContent = '🕵️ The thief got away this time. Steal them back!';
  const best = getBest();
  if (state.score > best) {
    setBest(state.score);
    $('best-line').textContent = `🎉 NEW BEST SCORE! (was ${best})`;
  } else {
    $('best-line').textContent = `Best score: ${best}`;
  }
  setMood(grade === 'S' || grade === 'A' ? 'happy' : 'idle', 700);
  if (grade === 'S' || grade === 'A') coinRain(70);
  prev = null;
}

function renderStart() {
  const best = getBest();
  $('start-best').textContent = best > 0 ? `Best score so far: ${best}` : 'No heist yet — your first job awaits.';
  setMood('sneak');
  prev = null;
}

export function render(state) {
  if (state.screen === 'start') { renderStart(); showScreen('start'); return; }
  if (state.screen === 'play') { renderPlay(state); showScreen('play'); return; }
  if (state.screen === 'roundEnd') { renderRoundEnd(state); showScreen('roundEnd'); return; }
  renderOver(state);
  showScreen('over');
}
