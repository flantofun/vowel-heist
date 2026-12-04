// Vowel Heist — juice: a tiny canvas particle system (gold coins), floating
// score pops and screen shake. Pure presentation; the game logic never
// depends on anything here.
let canvas = null, ctx = null, parts = [], raf = 0;

export function fxInit() {
  canvas = document.getElementById('fx-canvas');
  if (!canvas) return;
  ctx = canvas.getContext('2d');
  const fit = () => { canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; };
  fit();
  window.addEventListener('resize', fit);
}

function loop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const now = performance.now();
  parts = parts.filter((p) => now - p.born < p.life);
  for (const p of parts) {
    const t = (now - p.born) / 1000;
    const x = p.x + p.vx * t;
    const y = p.y + p.vy * t + 260 * t * t;
    const fade = 1 - (now - p.born) / p.life;
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.translate(x, y);
    ctx.rotate(p.rot + t * p.spin);
    // a coin is an ellipse whose width pulses — reads as a spinning disc
    const w = Math.abs(Math.cos(t * 9 + p.phase)) * p.r + 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, w, p.r, 0, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(122,91,0,.85)';
    ctx.stroke();
    ctx.restore();
  }
  if (parts.length) raf = requestAnimationFrame(loop);
  else { ctx.clearRect(0, 0, canvas.width, canvas.height); raf = 0; }
}

const COIN_COLORS = ['#ffd964', '#f5c542', '#ffe9a8', '#e8a91c'];

/** Burst of coins from a point given in client (viewport) coordinates. */
export function coinBurst(clientX, clientY, n = 16, spread = 1) {
  if (!canvas || !ctx) return;
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left, y = clientY - rect.top;
  const now = performance.now();
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9 * spread;
    const sp = 130 + Math.random() * 240;
    parts.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      r: 5 + Math.random() * 5, rot: Math.random() * 3, spin: (Math.random() - 0.5) * 9,
      phase: Math.random() * 6, born: now, life: 750 + Math.random() * 450,
      color: COIN_COLORS[i % COIN_COLORS.length],
    });
  }
  if (!raf) raf = requestAnimationFrame(loop);
}

/** Confetti-coin rain across the top of the stage (grade S/A celebration). */
export function coinRain(n = 60) {
  if (!canvas || !ctx) return;
  const now = performance.now();
  for (let i = 0; i < n; i++) {
    parts.push({
      x: Math.random() * canvas.width, y: -20 - Math.random() * 160,
      vx: (Math.random() - 0.5) * 60, vy: 40 + Math.random() * 60,
      r: 5 + Math.random() * 6, rot: Math.random() * 3, spin: (Math.random() - 0.5) * 8,
      phase: Math.random() * 6, born: now, life: 2100 + Math.random() * 700,
      color: COIN_COLORS[i % COIN_COLORS.length],
    });
  }
  if (!raf) raf = requestAnimationFrame(loop);
}

/** Floating score text at a client point. */
export function scorePop(clientX, clientY, text, bad = false) {
  const layer = document.getElementById('pop-layer');
  const stage = document.getElementById('stage');
  if (!layer || !stage) return;
  const rect = stage.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'score-pop' + (bad ? ' bad' : '');
  el.textContent = text;
  el.style.left = `${clientX - rect.left}px`;
  el.style.top = `${clientY - rect.top}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

export function shake() {
  const stage = document.getElementById('stage');
  if (!stage) return;
  stage.classList.remove('shake');
  void stage.offsetWidth; // restart the animation
  stage.classList.add('shake');
  setTimeout(() => stage.classList.remove('shake'), 420);
}

/** Center of an element in client coordinates (for bursts/pops). */
export function centerOf(el) {
  if (!el) return { x: window.innerWidth / 2, y: window.innerHeight / 3 };
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
