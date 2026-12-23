// The key sounds, made on the spot from noise and one tone, so there are no sound files to load.
// Off until the writer turns them on.
let ctx, hiss;
export function ready() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    hiss = ctx.createBuffer(1, ctx.sampleRate * 0.06, ctx.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.008));
  }
  if (ctx.state === 'suspended') ctx.resume();
}
export function key(space) {
  if (!ctx) return;
  const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  n.buffer = hiss; n.playbackRate.value = 0.85 + Math.random() * 0.3;
  f.type = 'bandpass'; f.frequency.value = space ? 700 : 1900 + Math.random() * 500; f.Q.value = 0.9;
  g.gain.value = space ? 0.5 : 0.35;
  n.connect(f).connect(g).connect(ctx.destination); n.start();
}
export function bell() {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.frequency.value = 2350; g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.9);
}
