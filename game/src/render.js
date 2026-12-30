// All drawing: aurora-lit sheet from above, granite stones, brush trail, HUD.
import { W, H, SHEET, HOUSE, HACK, HOG_X, BACK_X, STONE_R, TEAMS, ENDS, mulberry, clamp } from './config.js';
import { scoreEnd } from './ai.js';

const pebbles = (() => {
  const rng = mulberry(20261229), pts = [];
  for (let i = 0; i < 900; i++) pts.push({ x: SHEET.x + rng() * SHEET.w, y: SHEET.y + rng() * SHEET.h, r: 0.6 + rng() * 1.5, a: 0.04 + rng() * 0.1 });
  return pts;
})();
const stars = (() => {
  const rng = mulberry(77), pts = [];
  for (let i = 0; i < 130; i++) pts.push({ x: rng() * W, y: rng() * H, r: rng() * 1.4 + 0.3, a: 0.25 + rng() * 0.6 });
  return pts;
})();

function roundRect(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function drawBackdrop(c, t) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#07182b'); g.addColorStop(0.55, '#0a2438'); g.addColorStop(1, '#06121f');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (const s of stars) { c.globalAlpha = s.a * (0.7 + 0.3 * Math.sin(t / 900 + s.x)); c.fillStyle = '#cfe9ff'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  // Aurora ribbons over the rink roofline.
  for (let band = 0; band < 3; band++) {
    c.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = 26 + band * 15 + Math.sin(x / 210 + t / 2600 + band) * 13 + Math.sin(x / 67 - t / 1700) * 4;
      x === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    c.strokeStyle = ['rgba(64,255,190,0.20)', 'rgba(80,200,255,0.15)', 'rgba(170,120,255,0.12)'][band];
    c.lineWidth = 13 - band * 3; c.lineCap = 'round'; c.stroke();
  }
}
function drawSheet(c) {
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 26; c.shadowOffsetY = 10;
  roundRect(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18);
  const ice = c.createLinearGradient(SHEET.x, SHEET.y, SHEET.x + SHEET.w, SHEET.y + SHEET.h);
  ice.addColorStop(0, '#dceef6'); ice.addColorStop(0.5, '#eef7fb'); ice.addColorStop(1, '#d4e8f2');
  c.fillStyle = ice; c.fill(); c.restore();
  c.save(); roundRect(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); c.clip();
  for (const p of pebbles) { c.globalAlpha = p.a; c.fillStyle = '#7fa8bd'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  // Lane sheen bands.
  for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(120,170,200,0.06)'; c.fillRect(SHEET.x, SHEET.y + i * SHEET.h / 6, SHEET.w, SHEET.h / 6); }
  const line = (x, color, width, dash = []) => {
    c.strokeStyle = color; c.lineWidth = width; c.setLineDash(dash);
    c.beginPath(); c.moveTo(x, SHEET.y + 8); c.lineTo(x, SHEET.y + SHEET.h - 8); c.stroke(); c.setLineDash([]);
  };
  line(HOG_X, '#c0392b', 5);                       // hog line
  line(HOUSE.x, 'rgba(40,90,120,0.55)', 2);        // tee line
  line(BACK_X, 'rgba(40,90,120,0.7)', 3);          // back line
  c.strokeStyle = 'rgba(40,90,120,0.4)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(SHEET.x + 10, HOUSE.y); c.lineTo(SHEET.x + SHEET.w - 10, HOUSE.y); c.stroke();
  // The house: 12 / 8 / 4 foot rings and the button.
  const ringColors = ['#2e6fb7', '#f4f9fc', '#c0392b', '#f7f7f7'];
  HOUSE.rings.forEach((r, i) => {
    c.beginPath(); c.arc(HOUSE.x, HOUSE.y, r, 0, 7);
    c.fillStyle = ringColors[i]; c.fill();
    c.strokeStyle = 'rgba(20,50,80,0.35)'; c.lineWidth = 1.5; c.stroke();
  });
  c.beginPath(); c.arc(HOUSE.x, HOUSE.y, 4, 0, 7); c.fillStyle = '#22303c'; c.fill();
  // Hack footholds.
  c.fillStyle = '#33566b';
  roundRect(c, HACK.x - 26, HACK.y - 30, 34, 13, 5); c.fill();
  roundRect(c, HACK.x - 26, HACK.y + 17, 34, 13, 5); c.fill();
  c.fillStyle = 'rgba(30,70,100,0.75)'; c.font = '700 13px system-ui, sans-serif'; c.textAlign = 'center';
  c.fillText('HOG LINE', HOG_X, SHEET.y + 24);
  c.fillText('THE HOUSE', HOUSE.x, HOUSE.y - HOUSE.rings[0] - 12);
  c.restore();
  roundRect(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18);
  c.strokeStyle = 'rgba(160,210,235,0.8)'; c.lineWidth = 2; c.stroke();
}
function drawStone(c, s, t, isThrown) {
  if (s.out) return;
  c.save(); c.translate(s.x, s.y);
  c.beginPath(); c.ellipse(3, 6, STONE_R * 1.02, STONE_R * 0.82, 0, 0, 7);
  c.fillStyle = 'rgba(20,50,80,0.28)'; c.fill();
  const body = c.createRadialGradient(-5, -6, 3, 0, 0, STONE_R + 2);
  body.addColorStop(0, '#8d99a4'); body.addColorStop(0.55, '#5b6771'); body.addColorStop(1, '#39434c');
  c.beginPath(); c.arc(0, 0, STONE_R, 0, 7); c.fillStyle = body; c.fill();
  c.strokeStyle = 'rgba(10,20,30,0.5)'; c.lineWidth = 1.2; c.stroke();
  c.beginPath(); c.arc(0, 0, STONE_R * 0.72, 0, 7);
  c.strokeStyle = 'rgba(230,240,248,0.35)'; c.lineWidth = 2; c.stroke();
  const team = TEAMS[s.team];
  const spinAngle = s.moving ? t / 240 * s.spin : (s.spin || 1) * 0.6;
  c.rotate(spinAngle);
  c.fillStyle = team.color;
  roundRect(c, -11, -4.5, 22, 9, 4.5); c.fill();
  c.fillStyle = team.light; roundRect(c, -11, -4.5, 22, 3.4, 1.7); c.fill();
  c.beginPath(); c.arc(0, 0, 4.6, 0, 7); c.fillStyle = team.dark; c.fill();
  c.restore();
  if (isThrown && s.moving) {
    c.beginPath(); c.arc(s.x, s.y, STONE_R + 6 + Math.sin(t / 140) * 2, 0, 7);
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 2; c.setLineDash([5, 5]); c.stroke(); c.setLineDash([]);
  }
}
function drawTrailAndBrush(c, state, t) {
  const s = state.thrown;
  if (!s || s.out) return;
  // Brush trail: the swept lane left shining behind the stone.
  for (let i = 1; i < s.trail.length; i++) {
    const p = s.trail[i];
    c.beginPath(); c.arc(p.x, p.y, 5 + p.sweep * 8, 0, 7);
    c.fillStyle = `rgba(64,140,190,${0.08 + p.sweep * 0.20})`; c.fill();
    c.beginPath(); c.arc(p.x, p.y, 3 + p.sweep * 5, 0, 7);
    c.fillStyle = `rgba(255,255,255,${0.10 + p.sweep * 0.35})`; c.fill();
  }
  if (s.moving && state.sweep > 0.05) {
    const sp = Math.hypot(s.vx, s.vy) || 1;
    const bx = s.x + (s.vx / sp) * 34, by = s.y + (s.vy / sp) * 34;
    const wob = Math.sin(t / 38) * 13;
    c.save(); c.translate(bx, by); c.rotate(Math.atan2(s.vy, s.vx) + Math.PI / 2);
    c.strokeStyle = '#7a4a21'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(wob, -46); c.lineTo(0, -6); c.stroke();
    c.fillStyle = TEAMS[s.team].color; roundRect(c, -24 + wob * 0.4, -8, 48, 13, 5); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 1.6;
    for (let i = -20; i <= 20; i += 5) { c.beginPath(); c.moveTo(i + wob * 0.4, 5); c.lineTo(i + wob * 0.4, 11); c.stroke(); }
    c.restore();
    c.fillStyle = '#0a5a61'; c.font = '900 15px system-ui, sans-serif'; c.textAlign = 'center';
    c.fillText('SWEEP!', bx, by - 58);
  }
}
function drawAim(c, state, t) {
  if (state.phase !== 'aim' && state.phase !== 'cpuAim') return;
  const { pts, rest, out } = state.preview;
  c.save();
  pts.forEach((p, i) => {
    c.beginPath(); c.arc(p.x, p.y, 3.4, 0, 7);
    c.fillStyle = `rgba(14,124,134,${0.25 + 0.55 * (i / Math.max(1, pts.length))})`; c.fill();
  });
  c.beginPath(); c.arc(rest.x, rest.y, STONE_R, 0, 7);
  c.strokeStyle = out ? '#c0392b' : '#0e7c86'; c.lineWidth = 2.4; c.setLineDash([6, 5]); c.stroke(); c.setLineDash([]);
  c.fillStyle = out ? '#c0392b' : '#0a5a61'; c.font = '800 13px system-ui, sans-serif'; c.textAlign = 'center';
  c.fillText(out ? 'OUT!' : 'RESTS HERE', rest.x, rest.y - STONE_R - 9);
  c.restore();
}
function drawPanel(c, state) {
  const x = 962, y = 84, w = 262, h = 552;
  roundRect(c, x, y, w, h, 18);
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, 'rgba(16,44,66,0.96)'); g.addColorStop(1, 'rgba(9,28,44,0.96)');
  c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(120,200,235,0.45)'; c.lineWidth = 1.6; c.stroke();
  c.textAlign = 'left'; c.fillStyle = '#eaf6fd';
  c.font = '900 25px system-ui, sans-serif'; c.fillText('BUTTON & BROOM', x + 20, y + 40);
  c.font = '600 13px system-ui, sans-serif'; c.fillStyle = '#9fd3e8';
  c.fillText('Aurora Curling Club · 4 ends', x + 20, y + 62);
  // End + hammer
  c.fillStyle = '#eaf6fd'; c.font = '800 19px system-ui, sans-serif';
  c.fillText(`END ${Math.min(state.end, ENDS)} / ${ENDS}`, x + 20, y + 102);
  const hammerTeam = TEAMS[state.hammer];
  c.font = '700 14px system-ui, sans-serif'; c.fillStyle = hammerTeam.light;
  c.fillText(`🔨 Hammer: ${hammerTeam.name} (${hammerTeam.club})`, x + 20, y + 126);
  // Score table
  const tx = x + 20, ty = y + 146, colW = 29;
  c.font = '800 13px system-ui, sans-serif'; c.fillStyle = '#9fd3e8';
  c.fillText('TEAM', tx, ty);
  for (let e = 0; e < ENDS; e++) c.fillText(String(e + 1), tx + 86 + e * colW, ty);
  c.fillText('TOT', tx + 86 + ENDS * colW, ty);
  TEAMS.forEach((team, ti) => {
    const ry = ty + 28 + ti * 34;
    c.fillStyle = team.color; roundRect(c, tx, ry - 15, 14, 14, 4); c.fill();
    c.fillStyle = '#eaf6fd'; c.font = '800 16px system-ui, sans-serif';
    c.fillText(team.name, tx + 22, ry);
    c.font = '700 16px system-ui, sans-serif';
    for (let e = 0; e < ENDS; e++) {
      const v = state.endScores[e] ? state.endScores[e][ti] : null;
      c.fillStyle = v ? '#ffd166' : '#5f8296';
      c.fillText(v === null ? '·' : String(v), tx + 86 + e * colW, ry);
    }
    c.fillStyle = '#ffffff'; c.font = '900 19px system-ui, sans-serif';
    c.fillText(String(state.total[ti]), tx + 86 + ENDS * colW, ry);
  });
  // Stones remaining this end
  let sy = ty + 118;
  TEAMS.forEach((team, ti) => {
    c.fillStyle = '#cfe9f5'; c.font = '700 13px system-ui, sans-serif';
    c.fillText(`${team.name} stones`, tx, sy);
    for (let i = 0; i < 6; i++) {
      c.beginPath(); c.arc(tx + 112 + i * 22, sy - 5, 8, 0, 7);
      c.fillStyle = i < state.remaining[ti] ? team.color : 'rgba(255,255,255,0.14)'; c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1; c.stroke();
    }
    sy += 30;
  });
  // Shot call + message
  c.fillStyle = 'rgba(255,255,255,0.07)'; roundRect(c, tx, sy + 2, w - 40, 86, 12); c.fill();
  c.fillStyle = '#ffd166'; c.font = '800 15px system-ui, sans-serif';
  wrapText(c, state.call || '', tx + 14, sy + 28, w - 68, 19, 2);
  c.fillStyle = '#dff2fb'; c.font = '600 13.5px system-ui, sans-serif';
  wrapText(c, state.message || '', tx + 14, sy + 68, w - 68, 17, 2);
  // Power + curl meters
  const my = sy + 112;
  c.fillStyle = '#9fd3e8'; c.font = '800 12px system-ui, sans-serif';
  c.fillText('WEIGHT', tx, my);
  roundRect(c, tx, my + 8, w - 40, 16, 8); c.fillStyle = 'rgba(255,255,255,0.14)'; c.fill();
  const frac = clamp((state.power - 150) / 490, 0, 1);
  const pg = c.createLinearGradient(tx, 0, tx + w - 40, 0);
  pg.addColorStop(0, '#35c4cf'); pg.addColorStop(0.62, '#ffd166'); pg.addColorStop(1, '#e4572e');
  roundRect(c, tx, my + 8, Math.max(10, (w - 40) * frac), 16, 8); c.fillStyle = pg; c.fill();
  c.fillStyle = '#dff2fb'; c.font = '700 11px system-ui, sans-serif';
  c.fillText('draw', tx + 52, my + 40); c.fillText('take-out', tx + w - 108, my + 40);
  c.fillStyle = '#9fd3e8'; c.font = '800 12px system-ui, sans-serif';
  c.fillText(`TURN  ${state.turn < 0 ? '◀ in-turn (bends up)' : 'out-turn (bends down) ▶'}`, tx, my + 66);
  if (state.phase === 'slide') {
    c.fillStyle = state.sweep > 0.05 ? '#7CFFB2' : '#9fd3e8'; c.font = '900 15px system-ui, sans-serif';
    c.fillText(state.sweep > 0.05 ? '🧹 SWEEPING!' : 'Hold SPACE to sweep!', tx, my + 94);
  }
}
function wrapText(c, text, x, y, maxW, lh, maxLines) {
  const words = String(text).split(' '); let line = '', lines = 0;
  for (const word of words) {
    if (c.measureText(line + word).width > maxW && line) {
      c.fillText(line.trim(), x, y + lines * lh); lines++; line = '';
      if (lines >= maxLines) return;
    }
    line += word + ' ';
  }
  if (line.trim() && lines < maxLines) c.fillText(line.trim(), x, y + lines * lh);
}
function drawBanner(c, state) {
  if (!state.banner) return;
  c.save();
  c.fillStyle = 'rgba(4,18,30,0.55)'; c.fillRect(0, 0, W, H);
  roundRect(c, W / 2 - 330, H / 2 - 118, 660, 236, 24);
  const g = c.createLinearGradient(0, H / 2 - 118, 0, H / 2 + 118);
  g.addColorStop(0, 'rgba(18,52,78,0.98)'); g.addColorStop(1, 'rgba(8,30,48,0.98)');
  c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(140,220,250,0.7)'; c.lineWidth = 2; c.stroke();
  c.textAlign = 'center';
  c.fillStyle = '#ffd166'; c.font = '900 44px system-ui, sans-serif';
  c.fillText(state.banner.title, W / 2, H / 2 - 42);
  c.fillStyle = '#eaf6fd'; c.font = '600 20px system-ui, sans-serif';
  wrapTextCenter(c, state.banner.sub, W / 2, H / 2 + 2, 580, 27);
  c.fillStyle = '#9fd3e8'; c.font = '800 17px system-ui, sans-serif';
  c.fillText(state.banner.hint, W / 2, H / 2 + 82);
  c.restore();
}
function wrapTextCenter(c, text, cx, y, maxW, lh) {
  const words = String(text).split(' '); let line = '', yy = y;
  for (const word of words) {
    if (c.measureText(line + word).width > maxW && line) { c.fillText(line.trim(), cx, yy); yy += lh; line = ''; }
    line += word + ' ';
  }
  if (line.trim()) c.fillText(line.trim(), cx, yy);
}
export function draw(c, state, t) {
  drawBackdrop(c, t);
  c.textAlign = 'left'; c.fillStyle = '#eaf6fd'; c.font = '900 30px system-ui, sans-serif';
  c.fillText('🥌 Button & Broom', 56, 48);
  c.font = '600 14.5px system-ui, sans-serif'; c.fillStyle = '#9fd3e8';
  c.fillText(state.phase === 'title'
    ? 'Mouse aim · hold-release weight · Q/E turn · SPACE sweep'
    : 'Aim: mouse/arrows · hold-release weight · Q/E turn · SPACE sweep · P/R/M', 392, 48);
  drawSheet(c);
  drawTrailAndBrush(c, state, t);
  drawAim(c, state, t);
  // Counting stones glow at rest.
  const counting = new Set(scoreEnd(state.stones).counting);
  for (const s of state.stones) {
    if (counting.has(s) && !s.moving) {
      c.beginPath(); c.arc(s.x, s.y, STONE_R + 5, 0, 7);
      c.strokeStyle = 'rgba(255,209,102,0.9)'; c.lineWidth = 2.6; c.stroke();
    }
    drawStone(c, s, t, s === state.thrown);
  }
  if ((state.phase === 'aim' || state.phase === 'cpuAim') && state.nextStone) {
    drawStone(c, state.nextStone, t, false);
  }
  drawPanel(c, state);
  c.textAlign = 'left'; c.fillStyle = 'rgba(190,225,242,0.85)'; c.font = '600 13px system-ui, sans-serif';
  c.fillText('Closest to the button scores · sweep to stretch a draw · heavy weight = take-out · mind the hog line', 56, H - 26);
  c.textAlign = 'right';
  c.fillText(state.muted ? '🔇 M' : '🔊 M', W - 40, H - 26);
  drawBanner(c, state);
}
