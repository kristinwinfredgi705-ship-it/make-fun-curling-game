// Sheet geometry, teams and tuning for Button & Broom.
export const W = 1280, H = 720;
export const SHEET = { x: 56, y: 84, w: 884, h: 552 };
export const HOUSE = { x: 788, y: 360, rings: [122, 82, 42, 15] };
export const HACK = { x: 148, y: 360 };
export const HOG_X = 560;          // a stone must fully cross this line
export const BACK_X = 924;         // ... and stay short of the back line
export const STONE_R = 16;
export const ENDS = 4;
export const STONES_PER_END = 6;   // per team, alternating throws
export const TEAMS = [
  { id: 'you', name: 'YOU', club: 'Aurora', color: '#0e7c86', light: '#35c4cf', dark: '#084e55' },
  { id: 'cpu', name: 'CPU', club: 'Ember', color: '#d97b16', light: '#ffb04a', dark: '#8a4a08' },
];
export const PHYS = {
  friction: 52,        // px/s^2 on unswept ice
  sweptFriction: 0.80, // multiplier while sweeping hard
  curl: 17,            // lateral px/s^2 at full turn, grows as stone slows
  sweptCurl: 0.45,      // sweeping straightens the line
  restitution: 0.92,   // stone-on-stone liveliness
  stopSpeed: 7,
  minPower: 150,
  maxPower: 640,
};
export const DIFFICULTY = [
  { name: 'Club', aimNoise: 0.030, powerNoise: 26, sweep: 0.35 },
  { name: 'Provincial', aimNoise: 0.017, powerNoise: 15, sweep: 0.6 },
  { name: 'Championship', aimNoise: 0.008, powerNoise: 8, sweep: 0.85 },
];
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
