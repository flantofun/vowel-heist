// Vowel Heist — DOM rendering. One function per screen; render(state) picks.
// Everything the judge sees lives here: big readable tiles, the twist on the
// start screen, and clear green/red feedback on every vowel press.
import { MAX_HEARTS } from './game.js';

const $ = (id) => document.getElementById(id);

// Best score survives in local storage; a sandboxed file:// page may refuse
// it, so every access is guarded and the game plays on without it.
function getBest() {
  try { return Number(localStorage.getItem('vowel-heist-best') || 0); } catch { return 0; }
}
function setBest(score) {
  try { localStorage.setItem('vowel-heist-best', String(score)); } catch { /* ignore */ }
}

let wrongTimer = null;

function showScreen(name) {
  for (const s of ['start', 'play', 'roundEnd', 'over']) {
    $(`screen-${s}`).classList.toggle('hidden', s !== name);
  }
}

function heartsHtml(hearts) {
  let out = '';
  for (let i = 0; i < MAX_HEARTS; i++) out += `<span class="heart ${i < hearts ? 'on' : 'off'}">♥</span>`;
  return out;
}

function renderPlay(state) {
  const w = state.word;
  $('round-label').textContent = w.boss ? `ROUND ${state.round + 1} — BOSS WORD` : `ROUND ${state.round + 1} / 10`;
  $('score-value').textContent = state.score;
  $('streak-value').textContent = state.streak > 1 ? `🔥 ×${state.streak}` : '';
  $('category-chip').textContent = w.boss ? 'BOSS — NO CLUE' : w.c;
  $('clue-line').textContent = w.boss ? 'No clue. No mercy. The longest word of the night.' : w.h;
  $('hearts').innerHTML = heartsHtml(state.hearts);
  $('timer-fill').style.width = `${(state.secondsLeft / (w.boss ? 60 : 45)) * 100}%`;
  $('timer-text').textContent = `${state.secondsLeft}s`;

  const tiles = $('tiles');
  tiles.innerHTML = '';
  state.slots.forEach((cell, i) => {
    const el = document.createElement('span');
    el.className = 'tile' + (cell.shown ? ' consonant' : cell.filled ? ' vowel filled' : ' vowel empty') + (cell.wrong ? ' wrong' : '');
    el.textContent = cell.shown || cell.filled ? cell.ch : '';
    if (i === state.slots.findIndex((s) => !s.shown && !s.filled)) el.classList.add('next');
    tiles.appendChild(el);
  });

  const hintBtn = $('hint-btn');
  hintBtn.disabled = state.hintUsed || state.score < 50;
  hintBtn.textContent = state.hintUsed ? 'HINT USED' : 'HINT −50';

  // a wrong vowel flashes red, then the mark clears so the slot can be tried again
  if (state.lastWrongAt >= 0) {
    clearTimeout(wrongTimer);
    wrongTimer = setTimeout(() => {
      state.slots[state.lastWrongAt].wrong = false;
      state.lastWrongAt = -1;
      renderPlay(state);
    }, 450);
  }
}

function renderRoundEnd(state) {
  const r = state.lastResult;
  $('end-banner').textContent = r.ok ? '🔓 WORD CRACKED!' : '😈 THE THIEF ESCAPED';
  $('end-banner').className = 'banner ' + (r.ok ? 'good' : 'bad');
  $('end-word').textContent = state.word.w;
  $('end-reason').textContent = r.reason;
  $('end-points').textContent = r.ok ? `+${r.points} points` : 'No points this round';
  $('end-score').textContent = `Score: ${state.score}   •   Streak: ${state.streak}`;
  $('next-btn').textContent = state.round + 1 >= 10 ? 'SEE FINAL SCORE' : 'NEXT ROUND →';
}

function renderOver(state) {
  $('final-score').textContent = state.score;
  $('stat-solved').textContent = `${state.solved} / 10`;
  $('stat-streak').textContent = `×${state.bestStreak}`;
  const acc = state.totalPresses === 0 ? 100 : Math.round((state.correctPresses / state.totalPresses) * 100);
  $('stat-accuracy').textContent = `${acc}%`;
  const verdict = $('verdict');
  if (state.solved === 10) verdict.textContent = '🏆 PERFECT HEIST — every vowel recovered!';
  else if (state.solved >= 7) verdict.textContent = '🥇 Master thief-catcher. The vowels fear you.';
  else if (state.solved >= 4) verdict.textContent = '🥈 A solid haul. The thief will be back.';
  else verdict.textContent = '🕵️ The thief got away this time. Steal them back!';
  const best = getBest();
  if (state.score > best) {
    setBest(state.score);
    $('best-line').textContent = `🎉 NEW BEST SCORE! (was ${best})`;
  } else {
    $('best-line').textContent = `Best score: ${best}`;
  }
}

function renderStart() {
  const best = getBest();
  $('start-best').textContent = best > 0 ? `Best score: ${best}` : 'No heist yet — your first job awaits.';
}

export function render(state) {
  if (state.screen === 'start') { renderStart(); showScreen('start'); return; }
  if (state.screen === 'play') { renderPlay(state); showScreen('play'); return; }
  if (state.screen === 'roundEnd') { renderRoundEnd(state); showScreen('roundEnd'); return; }
  renderOver(state);
  showScreen('over');
}
