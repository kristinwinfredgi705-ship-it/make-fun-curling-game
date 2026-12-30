// CPU skip: reads the house and calls a draw, guard, freeze or take-out.
import { HOUSE, HACK, STONE_R, PHYS, clamp, dist } from './config.js';

export function houseStones(stones) {
  return stones.filter((s) => !s.out && dist(s, HOUSE) <= HOUSE.rings[0] + STONE_R)
    .sort((a, b) => dist(a, HOUSE) - dist(b, HOUSE));
}
// Standard scoring: only the team closest to the button scores, one point
// for each of its stones nearer than the opponent's best.
export function scoreEnd(stones) {
  const inHouse = houseStones(stones);
  if (!inHouse.length) return { team: -1, points: 0, counting: [] };
  const winner = inHouse[0].team;
  const counting = [];
  for (const s of inHouse) {
    if (s.team !== winner) break;
    counting.push(s);
  }
  return { team: winner, points: counting.length, counting };
}
const drawPower = (targetX) =>
  Math.sqrt(2 * PHYS.friction * Math.max(60, targetX - HACK.x)) * 0.965;

// Choose a shot for `team`. stonesLeft includes this throw; hammer = throws last.
export function planShot(stones, team, stonesLeft, rng) {
  const inHouse = houseStones(stones);
  const mine = inHouse.filter((s) => s.team === team);
  const theirs = inHouse.filter((s) => s.team !== team);
  const guards = stones.filter((s) => !s.out && s.x > 560 && s.x < HOUSE.x - 150
    && Math.abs(s.y - HOUSE.y) < 70);
  const lastStone = stonesLeft === 1;
  let call, target, power;
  if (theirs.length && (!mine.length || dist(theirs[0], HOUSE) < dist(mine[0], HOUSE))) {
    // Opponent sits shot rock: take it out if it is exposed, else draw around.
    const shot = theirs[0];
    const blocked = guards.some((g) => Math.abs(g.y - shot.y) < 34 && g.x < shot.x);
    if (!blocked && (lastStone || theirs.length >= 2 || rng() < 0.72)) {
      call = 'Take-out'; target = { x: shot.x, y: shot.y };
      power = drawPower(shot.x) + 150 + rng() * 60;
    } else {
      call = 'Draw around'; target = { x: HOUSE.x - 6, y: HOUSE.y + (shot.y < HOUSE.y ? 44 : -44) };
      power = drawPower(target.x);
    }
  } else if (mine.length && stonesLeft > 2 && rng() < 0.55) {
    call = 'Guard'; target = { x: HOUSE.x - 215, y: HOUSE.y + (mine[0].y - HOUSE.y) * 0.55 };
    power = drawPower(target.x);
  } else if (mine.length && lastStone) {
    call = 'Freeze'; target = { x: mine[0].x - STONE_R * 2.1, y: mine[0].y };
    power = drawPower(target.x);
  } else {
    call = mine.length ? 'Draw for two' : 'Draw to the button';
    target = { x: HOUSE.x + (rng() - 0.5) * 36, y: HOUSE.y + (rng() - 0.5) * 56 };
    power = drawPower(target.x);
  }
  // Aim off for the curl: the stone bends toward its turn late in the slide.
  const turn = target.y >= HOUSE.y ? 1 : -1;
  const aimY = target.y - turn * 46;
  const angle = Math.atan2(aimY - HACK.y, target.x - HACK.x);
  return { call, angle, power: clamp(power, PHYS.minPower, PHYS.maxPower), turn, target };
}
export function addNoise(shot, diff, rng) {
  const gauss = () => (rng() + rng() + rng() - 1.5) / 1.5;
  return {
    ...shot,
    angle: shot.angle + gauss() * diff.aimNoise,
    power: clamp(shot.power + gauss() * diff.powerNoise, PHYS.minPower, PHYS.maxPower),
  };
}
