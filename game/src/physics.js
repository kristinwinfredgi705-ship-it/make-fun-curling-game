// Stone physics: ice friction, curl from the turn, sweeping, collisions.
import { SHEET, HOG_X, BACK_X, STONE_R, PHYS, clamp } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, moving: false, out: false,
           touched: false, trail: [], id: Math.random().toString(36).slice(2, 8) };
}
export function launch(stone, angle, power, turn) {
  stone.vx = Math.cos(angle) * power;
  stone.vy = Math.sin(angle) * power;
  stone.spin = turn;               // -1 in-turn, +1 out-turn (screen space)
  stone.moving = true;
  stone.touched = false;
  stone.trail = [];
}
const speed = (s) => Math.hypot(s.vx, s.vy);

// Advance every stone dt seconds. sweep: 0..1 brush pressure on the thrown
// stone. Returns events: {type:'hit', force} for sound and shake.
export function stepStones(stones, thrown, sweep, dt) {
  const events = [];
  for (const s of stones) {
    if (s.out || !s.moving) continue;
    const sp = speed(s);
    if (sp <= 0) { s.moving = false; continue; }
    const swept = s === thrown ? sweep : 0;
    const fric = PHYS.friction * (1 - swept * (1 - PHYS.sweptFriction));
    // Curl: lateral acceleration perpendicular to travel, stronger late in
    // the slide when the stone is slow — the classic curling bend.
    const curlAmt = PHYS.curl * s.spin * clamp(1.25 - sp / 420, 0.25, 1.25)
      * (1 - swept * (1 - PHYS.sweptCurl));
    const px = -s.vy / sp, py = s.vx / sp;
    s.vx += px * curlAmt * dt;
    s.vy += py * curlAmt * dt;
    const dec = Math.max(0, sp - fric * dt);
    const k = sp > 0 ? dec / sp : 0;
    s.vx *= k; s.vy *= k;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s === thrown) {
      s.trail.push({ x: s.x, y: s.y, sweep: swept });
      if (s.trail.length > 240) s.trail.shift();
    }
    if (speed(s) < PHYS.stopSpeed) { s.vx = 0; s.vy = 0; s.moving = false; }
  }
  // Equal-mass elastic collisions, a few relaxation passes so clusters settle.
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < stones.length; i++) {
      for (let j = i + 1; j < stones.length; j++) {
        const a = stones[i], b = stones[j];
        if (a.out || b.out) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy), min = STONE_R * 2;
        if (d === 0 || d >= min) continue;
        const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
        a.x -= nx * overlap; a.y -= ny * overlap;
        b.x += nx * overlap; b.y += ny * overlap;
        const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
        const along = rvx * nx + rvy * ny;
        if (along < 0) {
          const impulse = -(1 + PHYS.restitution) * along / 2;
          a.vx -= impulse * nx; a.vy -= impulse * ny;
          b.vx += impulse * nx; b.vy += impulse * ny;
          a.moving = b.moving = true;
          if (a === thrown) a.touched = true;
          if (b === thrown) b.touched = true;
          if (pass === 0) events.push({ type: 'hit', force: Math.abs(along) });
        }
      }
    }
  }
  for (const s of stones) {
    if (s.out) continue;
    if (s.y < SHEET.y + STONE_R || s.y > SHEET.y + SHEET.h - STONE_R ||
        s.x > BACK_X + STONE_R || s.x < SHEET.x + STONE_R) {
      s.out = true; s.moving = false;
    }
  }
  return events;
}
export const anyMoving = (stones) => stones.some((s) => !s.out && s.moving);

// Hog-line rule: the thrown stone must fully cross the hog line unless it
// struck another stone on the way.
export function applyHogRule(thrown) {
  if (thrown && !thrown.out && !thrown.touched && thrown.x - STONE_R < HOG_X) {
    thrown.out = true;
    return true;
  }
  return false;
}
// Preview path for aiming: simulate a ghost stone on empty ice.
export function previewPath(angle, power, turn, from) {
  const ghost = makeStone(0, from.x, from.y);
  launch(ghost, angle, power, turn);
  const pts = [];
  for (let i = 0; i < 420 && ghost.moving && !ghost.out; i++) {
    stepStones([ghost], ghost, 0, 1 / 60);
    if (i % 6 === 0) pts.push({ x: ghost.x, y: ghost.y });
  }
  return { pts, rest: { x: ghost.x, y: ghost.y }, out: ghost.out };
}
