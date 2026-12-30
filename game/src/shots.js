// Staged screenshot scenes (?shot=cover|aim|sweep|end): real game state,
// played forward by the real physics, frozen for the camera.
import { HOUSE, HACK } from './config.js';
import { makeStone, launch, stepStones } from './physics.js';

function settled(team, x, y, spin = 1) {
  const s = makeStone(team, x, y); s.spin = spin; return s;
}
export function stageShot(state, name) {
  state.end = 3; state.hammer = 0;
  state.endScores = [[2, 0], [0, 1]];
  state.total = [2, 1];
  if (name === 'cover' || name === 'sweep') {
    // End 3, late: both teams in the house, a guard up, your last-but-one
    // stone sliding in behind a shining brush trail.
    state.stones = [
      settled(1, HOUSE.x - 8, HOUSE.y - 26, -1),       // Ember shot rock
      settled(0, HOUSE.x + 34, HOUSE.y + 30),          // Aurora counting second
      settled(1, HOUSE.x - 58, HOUSE.y + 52, -1),
      settled(0, HOUSE.x - 196, HOUSE.y - 68),         // Aurora guard
      settled(1, HOUSE.x - 150, HOUSE.y + 88, -1),
      settled(0, HOUSE.x + 74, HOUSE.y - 44),
    ];
    if (name === 'sweep') { state.end = 2; state.endScores = [[2, 0]]; state.total = [2, 0]; state.stones.pop(); }
    const thrown = makeStone(0, HACK.x, HACK.y);
    launch(thrown, name === 'sweep' ? -0.03 : -0.09, name === 'sweep' ? 292 : 288, 1);
    state.stones.push(thrown);
    state.thrown = thrown;
    // Play the real physics forward, sweeping hard, then freeze mid-slide.
    for (let i = 0; i < (name === 'sweep' ? 115 : 135); i++) stepStones(state.stones, thrown, 0.9, 1 / 60);
    state.sweep = 0.95;
    state.phase = 'slide';
    state.remaining = [1, 1];
    state.power = 278; state.turn = 1;
    state.call = 'Skip calls: draw behind the guard!';
    state.message = 'Sweeping: longer + straighter.';
  } else if (name === 'aim') {
    state.stones = [
      settled(1, HOUSE.x - 14, HOUSE.y + 18, -1),
      settled(0, HOUSE.x - 190, HOUSE.y - 34),
      settled(1, HOUSE.x + 52, HOUSE.y - 38, -1),
      settled(0, HOUSE.x - 40, HOUSE.y + 66),
    ];
    state.phase = 'aim';
    state.remaining = [3, 2];
    state.aimAngle = -0.062; state.power = 264; state.turn = 1;
    state.nextStone = settled(0, HACK.x, HACK.y);
    state.call = 'Your throw — take-out weight?';
    state.message = 'Dotted line is the curl. Q/E flips the turn.';
  } else if (name === 'end') {
    state.end = 4; state.hammer = 1;
    state.endScores = [[2, 0], [0, 1], [1, 0], [2, 0]];
    state.total = [5, 1];
    state.stones = [
      settled(0, HOUSE.x - 4, HOUSE.y - 10),
      settled(0, HOUSE.x + 38, HOUSE.y + 26),
      settled(1, HOUSE.x - 64, HOUSE.y + 40, -1),
      settled(1, HOUSE.x + 70, HOUSE.y - 52, -1),
      settled(0, HOUSE.x - 188, HOUSE.y + 6),
    ];
    state.phase = 'matchEnd';
    state.remaining = [0, 0];
    state.power = 260; state.turn = -1;
    state.call = 'Final end complete';
    state.message = 'Aurora take the club trophy.';
    state.banner = {
      title: '🏆 YOU WIN 5–1',
      sub: 'Aurora lift the Aurora Club trophy. Shot rock on the button, hammer managed, brooms held high.',
      hint: 'Press R or tap to play the rematch',
    };
  }
  return state;
}
