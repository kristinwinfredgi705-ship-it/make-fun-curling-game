// Synthesised rink sounds: granite clicks, slide rumble, brush swish, chimes.
let ctx = null, master = null, slideGain = null, muted = false;
export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    slideGain = ctx.createGain(); slideGain.gain.value = 0;
    src.connect(filter).connect(slideGain).connect(master); src.start();
  } catch { ctx = null; }
}
export function setSlide(level) {
  if (!ctx || !slideGain) return;
  slideGain.gain.setTargetAtTime(muted ? 0 : Math.min(0.22, level), ctx.currentTime, 0.08);
}
function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(master); o.start(); o.stop(ctx.currentTime + dur);
}
export const click = (force) => { tone(1900 + Math.min(900, force * 3), 0.09, 'triangle', Math.min(0.4, 0.08 + force / 500)); tone(320, 0.12, 'sine', 0.12); };
export const release = () => tone(240, 0.25, 'sine', 0.12, 140);
export const sweepSwish = () => tone(900, 0.16, 'bandpass', 0.05, 1500);
export const scoreChime = (good) => { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(good ? f : f / 2, 0.35, 'sine', 0.16), i * 110)); };
export const toggleMute = () => { muted = !muted; if (muted) setSlide(0); return muted; };
export const isMuted = () => muted;
