// 80-audio — sonido 100% sintetizado con WebAudio (sin archivos)
// Se habilita con el primer gesto del usuario (política de autoplay de los navegadores).
const AU = { ctx: null, out: null, noise: null, on: store.get('sound', true), vol: .75, crackle: 0 };

function auInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const c = AU.ctx = new AC();
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 6;
  AU.out = c.createGain(); AU.out.gain.value = AU.on ? AU.vol : 0;
  AU.out.connect(comp).connect(c.destination);
  const len = c.sampleRate;
  AU.noise = c.createBuffer(1, len, c.sampleRate);
  const d = AU.noise.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
}
['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, auInit, { passive: true }));

function setSound(on) { AU.on = on; store.set('sound', on); if (AU.out) AU.out.gain.setTargetAtTime(on ? AU.vol : 0, AU.ctx.currentTime, .05); }

const live = () => AU.ctx && AU.on && AU.ctx.state === 'running';
const panOf = p => { if (!p) return 0; const v = new T.Vector3(p.x, p.y || 0, p.z).project(cam); return clamp(v.x * .7, -.9, .9); };
function chain(node, gain, pan, at) {
  const c = AU.ctx, g = c.createGain(), pn = c.createStereoPanner ? c.createStereoPanner() : null;
  g.gain.value = 0;
  node.connect(g);
  if (pn) { pn.pan.value = pan; g.connect(pn).connect(AU.out); } else g.connect(AU.out);
  return g;
}
// ruido filtrado con envolvente
function nz({ dur = .15, f = 1000, f2, q = 1, type = 'bandpass', gain = .3, atk = .003, delay = 0, pan = 0 }) {
  if (!live()) return;
  const c = AU.ctx, t = c.currentTime + delay, src = c.createBufferSource(), fl = c.createBiquadFilter();
  src.buffer = AU.noise; src.loop = true;
  fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  src.connect(fl);
  const g = chain(fl, gain, pan);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + atk); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  src.start(t, Math.random() * .5); src.stop(t + dur + .05);
}
// tono con barrido y envolvente
function tn({ f = 440, f2, dur = .2, type = 'sine', gain = .2, atk = .005, delay = 0, pan = 0, vib = 0 }) {
  if (!live()) return;
  const c = AU.ctx, t = c.currentTime + delay, o = c.createOscillator();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 7; lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + .05); }
  const g = chain(o, gain, pan);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + atk); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  o.start(t); o.stop(t + dur + .05);
}

const SFX = {
  step: p => nz({ dur: .07, f: rnd(500, 750), q: 1.2, gain: .12, pan: panOf(p) }),
  hoof: p => { const pan = panOf(p); nz({ dur: .06, f: 1400, q: 3, gain: .14, pan }); tn({ f: 180, f2: 90, dur: .06, gain: .1, pan }); },
  roll: (p, dur) => { const pan = panOf(p); nz({ dur, f: 140, q: .8, type: 'lowpass', gain: .22, atk: .08, pan }); nz({ dur, f: 420, q: 6, gain: .05, atk: .1, pan }); },
  whoosh: p => nz({ dur: .22, f: 300, f2: 2200, q: 1.5, gain: .16, atk: .06, pan: panOf(p) }),
  stab: p => { const pan = panOf(p); nz({ dur: .1, f: 900, q: 2, gain: .25, pan }); tn({ f: 160, f2: 70, dur: .12, gain: .25, pan }); },
  clang: (p, heavy) => {
    const pan = panOf(p), b = heavy ? 380 : 520;
    [1, 2.76, 5.4, 8.9].forEach((k, i) => tn({ f: b * k, dur: heavy ? .9 : .6, type: 'triangle', gain: .09 / (i + 1), atk: .002, pan }));
    nz({ dur: .05, f: 4000, q: 1, gain: .2, pan });
    if (heavy) tn({ f: 110, f2: 50, dur: .25, gain: .3, pan });
  },
  thud: p => { const pan = panOf(p); tn({ f: 120, f2: 45, dur: .25, gain: .32, pan }); nz({ dur: .18, f: 300, type: 'lowpass', gain: .18, pan }); },
  orbCharge: p => tn({ f: 300, f2: 1200, dur: .5, type: 'sine', gain: .1, atk: .3, pan: panOf(p), vib: 18 }),
  orbFly: p => nz({ dur: .38, f: 2500, f2: 5000, q: 4, gain: .08, atk: .05, pan: panOf(p) }),
  orbHit: p => { const pan = panOf(p); [880, 1320, 1760, 2640].forEach((f, i) => tn({ f, dur: .9 - i * .15, gain: .07, delay: i * .03, pan })); nz({ dur: .5, f: 6000, q: 2, gain: .06, pan }); },
  fireLaunch: p => { const pan = panOf(p); tn({ f: 90, f2: 40, dur: .3, gain: .35, pan }); nz({ dur: .5, f: 600, f2: 200, q: .7, gain: .2, atk: .02, pan }); },
  boom: p => { const pan = panOf(p); tn({ f: 70, f2: 28, dur: .9, gain: .5, pan }); nz({ dur: 1.1, f: 1800, f2: 120, type: 'lowpass', q: .5, gain: .45, pan }); nz({ dur: .25, f: 3000, q: .7, gain: .15, delay: .02, pan }); },
  crumble: p => { const pan = panOf(p); for (let i = 0; i < 9; i++) nz({ dur: .12, f: rnd(250, 900), q: 2, gain: .16, delay: i * rnd(.05, .11), pan }); tn({ f: 60, f2: 30, dur: .9, gain: .3, pan }); },
  dissolve: p => { const pan = panOf(p); for (let i = 0; i < 6; i++) tn({ f: rnd(1500, 3200), dur: .25, gain: .04, delay: i * .08, pan }); },
  whinny: p => tn({ f: 520, f2: 760, dur: .55, type: 'sawtooth', gain: .05, atk: .04, pan: panOf(p), vib: 40 }),
  brace: p => tn({ f: 900, dur: .15, type: 'triangle', gain: .06, pan: panOf(p) }),
  select: () => { tn({ f: 660, dur: .06, type: 'square', gain: .03 }); },
  deselect: () => tn({ f: 440, dur: .05, type: 'square', gain: .02 }),
  move: () => tn({ f: 520, f2: 780, dur: .09, type: 'triangle', gain: .05 }),
  check: () => { tn({ f: 1046, dur: 1.2, type: 'sine', gain: .12 }); tn({ f: 1568, dur: 1, type: 'sine', gain: .06, delay: .01 }); },
  promote: () => [523, 659, 784, 1046].forEach((f, i) => tn({ f, dur: .4, type: 'triangle', gain: .08, delay: i * .07 })),
  end: win => (win ? [523, 659, 784] : [392, 466, 587]).forEach((f, i) => tn({ f, dur: 1.4, type: 'triangle', gain: .09, delay: i * .12 })),
  draw: () => [440, 554].forEach((f, i) => tn({ f, dur: 1, type: 'triangle', gain: .08, delay: i * .12 }))
};

// fuego ambiente: chasquidos al azar cerca de las hogueras
function auTick(raw) {
  if (!live() || REDUCE) return;
  AU.crackle -= raw;
  if (AU.crackle <= 0) {
    AU.crackle = rnd(.05, .35);
    const side = Math.random() < .5 ? -4.85 : 4.85;
    nz({ dur: rnd(.01, .03), f: rnd(2000, 6000), q: 3, type: 'highpass', gain: rnd(.01, .035), pan: panOf({ x: side, z: side }) });
  }
}
