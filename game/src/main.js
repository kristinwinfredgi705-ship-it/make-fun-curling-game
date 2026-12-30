// Button & Broom — a complete curling match: 4 ends, 6 stones a side,
// hammer, guards, draws, take-outs, sweeping and a CPU skip who reads the house.
import { W, H, HACK, HOUSE, TEAMS, ENDS, STONES_PER_END, DIFFICULTY, PHYS, clamp, mulberry } from './config.js';
import { makeStone, launch, stepStones, anyMoving, applyHogRule, previewPath } from './physics.js';
import { planShot, addNoise, scoreEnd } from './ai.js';
import { draw } from './render.js';
import { ensureAudio, setSlide, click, release, sweepSwish, scoreChime, toggleMute, isMuted } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const rng = mulberry(Number(params.get('seed') || 20261229));

const state = {
  phase: 'title', stones: [], thrown: null, nextStone: null,
  end: 1, hammer: 1, endScores: [], total: [0, 0],
  remaining: [STONES_PER_END, STONES_PER_END], thrownCount: [0, 0],
  turnTeam: 0, aimAngle: 0, power: 300, turn: 1, charging: 0,
  sweep: 0, sweepHeld: false, call: '', message: '', banner: null,
  preview: { pts: [], rest: { x: HOUSE.x, y: HOUSE.y }, out: false },
  difficulty: 1, paused: false, muted: false, timer: 0, cpuShot: null,
  mouse: { x: HOUSE.x, y: HOUSE.y, down: false, lastX: 0, rub: 0 },
};
const firstThrower = () => 1 - state.hammer;

function refreshPreview() {
  state.preview = previewPath(state.aimAngle, state.power, state.turn, HACK);
}
function beginEnd() {
  state.stones = []; state.thrown = null;
  state.remaining = [STONES_PER_END, STONES_PER_END];
  state.thrownCount = [0, 0];
  state.turnTeam = firstThrower();
  state.banner = null;
  startTurn();
}
function startTurn() {
  state.thrown = null; state.sweep = 0; state.charging = 0;
  if (state.remaining[0] + state.remaining[1] === 0) return finishEnd();
  state.nextStone = makeStone(state.turnTeam, HACK.x, HACK.y);
  state.nextStone.spin = state.turn;
  if (state.turnTeam === 0) {
    state.phase = 'aim';
    state.aimAngle = Math.atan2(HOUSE.y - 46 - HACK.y, HOUSE.x - HACK.x);
    state.power = 285; state.turn = 1;
    state.call = state.remaining[0] === 1 && state.hammer === 0
      ? '🔨 Hammer stone — last throw of the end!' : 'Your throw, skip.';
    state.message = 'Aim with the mouse, hold to charge weight, release to deliver.';
    refreshPreview();
  } else {
    state.phase = 'cpuAim'; state.timer = 1.15;
    const plan = planShot(state.stones, 1, state.remaining[1], rng);
    state.cpuShot = addNoise(plan, DIFFICULTY[state.difficulty], rng);
    state.aimAngle = state.cpuShot.angle; state.power = state.cpuShot.power;
    state.turn = state.cpuShot.turn;
    state.call = `Ember skip calls: ${state.cpuShot.call}.`;
    state.message = 'Watch the line — you sweep the next one.';
    refreshPreview();
  }
}
function deliver(team, angle, power, turn) {
  ensureAudio(); release();
  const stone = state.nextStone || makeStone(team, HACK.x, HACK.y);
  stone.x = HACK.x; stone.y = HACK.y;
  launch(stone, angle, power, turn);
  state.stones.push(stone);
  state.thrown = stone; state.nextStone = null;
  state.remaining[team]--; state.thrownCount[team]++;
  state.phase = 'slide'; state.sweep = 0;
  state.call = team === 0 ? 'Delivered! Sweep it home!' : 'Ember stone away…';
  state.message = team === 0
    ? 'Hold SPACE or rub the mouse: sweeping = longer + straighter.'
    : 'Their sweepers are on it.';
}
function finishThrow() {
  setSlide(0);
  const hogged = applyHogRule(state.thrown);
  const thrownTeam = state.thrown.team;
  if (hogged) state.message = 'Hogged! Short of the hog line — stone removed.';
  state.thrown = null; state.sweep = 0;
  state.turnTeam = 1 - thrownTeam;
  if (state.remaining[0] + state.remaining[1] === 0) finishEnd();
  else { state.timer = 0.55; state.phase = 'between'; }
}
function finishEnd() {
  const result = scoreEnd(state.stones);
  const row = [0, 0];
  if (result.team >= 0) row[result.team] = result.points;
  state.endScores[state.end - 1] = row;
  state.total[0] += row[0]; state.total[1] += row[1];
  if (result.team >= 0) state.hammer = 1 - result.team; // scorer gives up hammer
  scoreChime(result.team === 0);
  const label = result.team < 0 ? 'Blank end — no score, hammer stays.'
    : `${TEAMS[result.team].name} score ${result.points} in end ${state.end}.`;
  state.call = label;
  state.message = `Score: YOU ${state.total[0]} — ${state.total[1]} CPU.`;
  if (state.end >= ENDS) {
    state.phase = 'matchEnd';
    const won = state.total[0] > state.total[1], tied = state.total[0] === state.total[1];
    state.banner = {
      title: tied ? '🤝 HONOURS EVEN' : won ? `🏆 YOU WIN ${state.total[0]}–${state.total[1]}` : `EMBER WIN ${state.total[1]}–${state.total[0]}`,
      sub: tied ? 'A drawn match under the aurora. The club demands a rematch.'
        : won ? 'Aurora lift the club trophy — hammer managed, button owned.'
        : 'Ember take the trophy this time. Read the house and run it back.',
      hint: 'Press R or tap to play the rematch',
    };
  } else {
    state.phase = 'endBanner';
    state.banner = {
      title: `END ${state.end} — ${label.split(' in end')[0].toUpperCase()}`,
      sub: `Score YOU ${state.total[0]} — ${state.total[1]} CPU · Hammer passes to ${TEAMS[state.hammer].name}.`,
      hint: 'Click or press SPACE for the next end',
    };
  }
}
function newMatch() {
  state.end = 1; state.hammer = 1; state.endScores = []; state.total = [0, 0];
  state.banner = null;
  beginEnd();
}
function update(dt) {
  if (state.paused) return;
  if (state.phase === 'cpuAim') {
    state.timer -= dt;
    if (state.timer <= 0) deliver(1, state.cpuShot.angle, state.cpuShot.power, state.cpuShot.turn);
  } else if (state.phase === 'between') {
    state.timer -= dt;
    if (state.timer <= 0) startTurn();
  } else if (state.phase === 'slide') {
    const cpuSweeping = state.thrown && state.thrown.team === 1;
    const target = cpuSweeping
      ? (Math.hypot(state.thrown.vx, state.thrown.vy) > 120 ? DIFFICULTY[state.difficulty].sweep : 0)
      : (state.sweepHeld || state.mouse.rub > 0.25 ? 1 : 0);
    state.sweep += (target - state.sweep) * Math.min(1, dt * 7);
    state.mouse.rub = Math.max(0, state.mouse.rub - dt * 2.2);
    if (state.sweep > 0.5 && Math.random() < dt * 5) sweepSwish();
    let events = [];
    const steps = 3;
    for (let i = 0; i < steps; i++) events = events.concat(stepStones(state.stones, state.thrown, state.sweep, dt / steps));
    for (const e of events) if (e.type === 'hit') click(e.force);
    const thrownSpeed = state.thrown ? Math.hypot(state.thrown.vx, state.thrown.vy) : 0;
    setSlide(thrownSpeed / 2600 + state.sweep * 0.03);
    if (!anyMoving(state.stones)) finishThrow();
  } else if (state.phase === 'aim' && state.charging) {
    state.power = clamp(state.power + state.charging * dt * 330, PHYS.minPower, PHYS.maxPower);
    if (state.power >= PHYS.maxPower) state.charging = -1;
    if (state.power <= PHYS.minPower) state.charging = 1;
    refreshPreview();
  }
}
// ---- input: mouse + keyboard + touch (pointer events cover all three) ----
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
canvas.addEventListener('pointermove', (e) => {
  const p = toGame(e);
  state.mouse.rub = Math.min(1, state.mouse.rub + Math.abs(p.x - state.mouse.lastX) / 90);
  state.mouse.lastX = p.x; state.mouse.x = p.x; state.mouse.y = p.y;
  if (state.phase === 'aim' && !state.charging) {
    state.aimAngle = clamp(Math.atan2(p.y - HACK.y, Math.max(60, p.x - HACK.x)), -0.42, 0.42);
    refreshPreview();
  }
});
canvas.addEventListener('pointerdown', (e) => {
  ensureAudio(); const p = toGame(e); state.mouse.down = true; state.mouse.lastX = p.x;
  if (state.phase === 'title') { newMatch(); return; }
  if (state.phase === 'endBanner') { state.end++; beginEnd(); return; }
  if (state.phase === 'matchEnd') { newMatch(); return; }
  if (state.phase === 'aim') { state.charging = 1; state.power = PHYS.minPower; }
  if (state.phase === 'slide') state.sweepHeld = true;
});
window.addEventListener('pointerup', () => {
  state.mouse.down = false;
  if (state.phase === 'aim' && state.charging) { state.charging = 0; deliver(0, state.aimAngle, state.power, state.turn); }
  state.sweepHeld = false;
});
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === ' ') {
    e.preventDefault(); ensureAudio();
    if (state.phase === 'title') newMatch();
    else if (state.phase === 'endBanner') { state.end++; beginEnd(); }
    else if (state.phase === 'matchEnd') newMatch();
    else if (state.phase === 'slide') state.sweepHeld = true;
    else if (state.phase === 'aim' && !state.charging) { state.charging = 1; state.power = PHYS.minPower; }
  }
  if (k === 'q' || k === 'e') { state.turn = k === 'q' ? -1 : 1; if (state.nextStone) state.nextStone.spin = state.turn; refreshPreview(); }
  if (k === 'arrowup' || k === 'arrowdown') {
    e.preventDefault();
    state.aimAngle = clamp(state.aimAngle + (k === 'arrowup' ? -0.006 : 0.006), -0.42, 0.42);
    refreshPreview();
  }
  if (k === 'arrowleft' || k === 'arrowright') {
    state.power = clamp(state.power + (k === 'arrowright' ? 8 : -8), PHYS.minPower, PHYS.maxPower);
    refreshPreview();
  }
  if (['1', '2', '3'].includes(k)) {
    state.difficulty = Number(k) - 1;
    state.message = `Difficulty: ${DIFFICULTY[state.difficulty].name}.`;
    if (state.phase === 'title') newMatch();
  }
  if (k === 'p') state.paused = !state.paused;
  if (k === 'r') newMatch();
  if (k === 'm') { state.muted = toggleMute(); }
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ') {
    state.sweepHeld = false;
    if (state.phase === 'aim' && state.charging) { state.charging = 0; deliver(0, state.aimAngle, state.power, state.turn); }
  }
});
function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas); fitCanvas();

// Title state: a dressed sheet behind the banner so the first frame sells it.
state.stones = [];
state.call = 'Four ends. Six stones a side.';
state.message = 'Closest to the button scores. Hammer throws last.';
state.banner = {
  title: '🥌 BUTTON & BROOM',
  sub: 'Draw, guard, freeze or take out — then sweep it home. Beat the Ember skip over 4 ends under the aurora.',
  hint: 'Click / SPACE to play · 1 Club · 2 Provincial · 3 Championship',
};
const shot = params.get('shot');
if (shot) {
  state.banner = null;
  stageShot(state, shot);
  refreshPreview();
  draw(ctx, state, 1200);
  document.title = `shot:${shot} stones=${state.stones.length} end=${state.end} score=${state.total.join('-')}`;
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    update(dt);
    draw(ctx, state, now);
    if (state.paused) {
      ctx.fillStyle = 'rgba(4,18,30,0.5)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff'; ctx.font = '900 44px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('PAUSED — P to resume', W / 2, H / 2);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
if (params.get('debug')) window.__curling = state;
