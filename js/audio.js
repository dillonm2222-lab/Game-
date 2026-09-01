// Procedural audio via Web Audio API — no external files needed
'use strict';

const Audio = {
  ctx: null, master: null, enabled: true, heartbeatT: 0, hum: null, humGain: null,
};

Audio.init = function () {
  if (Audio.ctx) { if (Audio.ctx.state === 'suspended') Audio.ctx.resume(); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    Audio.ctx = new AC();
    Audio.master = Audio.ctx.createGain();
    Audio.master.gain.value = 0.35;
    Audio.master.connect(Audio.ctx.destination);
    // deep ambient hum
    const osc = Audio.ctx.createOscillator();
    osc.type = 'sine'; osc.frequency.value = 48;
    const g = Audio.ctx.createGain(); g.gain.value = 0;
    osc.connect(g); g.connect(Audio.master); osc.start();
    Audio.hum = osc; Audio.humGain = g;
  } catch (e) { Audio.enabled = false; }
};

Audio.tone = function (freq, dur, type, vol, slide) {
  if (!Audio.ctx || !Audio.enabled) return;
  const t = Audio.ctx.currentTime;
  const o = Audio.ctx.createOscillator();
  const g = Audio.ctx.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
  g.gain.setValueAtTime(vol || 0.3, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(Audio.master);
  o.start(t); o.stop(t + dur + 0.05);
};

Audio.noise = function (dur, vol, lowpass) {
  if (!Audio.ctx || !Audio.enabled) return;
  const ctx = Audio.ctx, t = ctx.currentTime;
  const buf = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lowpass || 800;
  const g = ctx.createGain(); g.gain.value = vol || 0.3;
  src.connect(f); f.connect(g); g.connect(Audio.master); src.start(t);
};

Audio.play = function (name, arg) {
  if (!Audio.ctx) return;
  switch (name) {
    case 'shoot': Audio.noise(0.12, 0.35, 2500); Audio.tone(320, 0.1, 'square', 0.12, 120); break;
    case 'lance': Audio.tone(140, 0.18, 'sawtooth', 0.25, 60); Audio.noise(0.1, 0.2, 1200); break;
    case 'shock': Audio.tone(900, 0.3, 'square', 0.15, 200); Audio.noise(0.25, 0.25, 5000); break;
    case 'rail': Audio.tone(60, 0.5, 'sawtooth', 0.4, 1200); Audio.noise(0.4, 0.4, 3000); break;
    case 'explode': Audio.noise(0.9, 0.7, 500); Audio.tone(70, 0.6, 'sine', 0.5, 25); break;
    case 'hit': Audio.tone(200, 0.08, 'triangle', 0.2, 100); break;
    case 'kill': Audio.tone(300, 0.25, 'triangle', 0.25, 90); Audio.noise(0.2, 0.2, 700); break;
    case 'hurt': Audio.noise(0.25, 0.5, 900); Audio.tone(110, 0.3, 'sawtooth', 0.25, 50); break;
    case 'breach': Audio.noise(0.6, 0.35, 2000); break;
    case 'patch': Audio.tone(500, 0.08, 'square', 0.15); Audio.tone(700, 0.08, 'square', 0.15); break;
    case 'pickup': {
      const base = { common: 520, uncommon: 620, rare: 740, epic: 880, legendary: 1046 }[arg] || 520;
      Audio.tone(base, 0.12, 'sine', 0.25); setTimeout(() => Audio.tone(base * 1.5, 0.25, 'sine', 0.25), 90);
      break;
    }
    case 'clink': Audio.tone(1800 + Math.random() * 600, 0.08, 'sine', 0.2); break;
    case 'alert': Audio.tone(220, 0.5, 'square', 0.25, 110); setTimeout(() => Audio.tone(220, 0.5, 'square', 0.25, 110), 500); break;
    case 'narcosis': Audio.tone(400, 1.4, 'sine', 0.3, 80); break;
    case 'dash': Audio.noise(0.2, 0.3, 3000); break;
    case 'flare': Audio.noise(0.4, 0.3, 4000); Audio.tone(1200, 0.3, 'sine', 0.1, 600); break;
    case 'decoy': for (let i = 0; i < 3; i++) setTimeout(() => Audio.tone(1500, 0.1, 'sine', 0.2), i * 140); break;
    case 'sonar': Audio.tone(1400, 0.8, 'sine', 0.25, 700); break;
    case 'splash': Audio.noise(0.3, 0.3, 1500); break;
    case 'unlock': Audio.tone(240, 0.2, 'square', 0.2, 480); break;
    case 'collapse': Audio.noise(1.2, 0.6, 300); Audio.tone(50, 1, 'sawtooth', 0.35, 30); break;
    case 'groan': Audio.tone(90, 1.6, 'sawtooth', 0.2, 60); break;
    case 'death': Audio.tone(200, 2.2, 'sine', 0.4, 30); Audio.noise(1.5, 0.3, 400); break;
    case 'roar': Audio.tone(80, 1.2, 'sawtooth', 0.5, 40); Audio.noise(1, 0.4, 350); break;
    case 'buy': Audio.tone(660, 0.1, 'sine', 0.25); setTimeout(() => Audio.tone(990, 0.15, 'sine', 0.25), 100); break;
    case 'deny': Audio.tone(160, 0.25, 'square', 0.2, 100); break;
    case 'click': Audio.tone(800, 0.04, 'square', 0.08); break;
    case 'stun': Audio.tone(1000, 0.4, 'square', 0.15, 300); break;
  }
};

// Heartbeat scales with panic; ambient hum deepens with depth
Audio.update = function (game, dt) {
  if (!Audio.ctx || game.state !== 'dive') { if (Audio.humGain) Audio.humGain.gain.value = 0; return; }
  const p = game.player;
  const depthFrac = Math.min(1, p.depth / game.world.biome.maxDepth);
  if (Audio.humGain) Audio.humGain.gain.value = 0.05 + depthFrac * 0.25;
  if (Audio.hum) Audio.hum.frequency.value = 48 - depthFrac * 18;
  const rate = 1.0 + (p.panic / 100) * 2.2;
  Audio.heartbeatT += dt * rate;
  if (Audio.heartbeatT >= 1) {
    Audio.heartbeatT = 0;
    const vol = 0.12 + p.panic / 100 * 0.5 + depthFrac * 0.1;
    Audio.tone(55, 0.12, 'sine', vol);
    setTimeout(() => Audio.tone(48, 0.14, 'sine', vol * 0.8), 160);
  }
};
