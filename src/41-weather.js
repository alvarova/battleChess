// 41-weather — clima por territorio: ceniza, nieve, luciérnagas, brasas, polvo con viento
const WN = 420;
const wP = new Float32Array(WN * 3), wC = new Float32Array(WN * 3), wV = new Float32Array(WN * 3), wS = new Float32Array(WN);
const wgeo = new T.BufferGeometry();
wgeo.setAttribute('position', new T.BufferAttribute(wP, 3));
wgeo.setAttribute('color', new T.BufferAttribute(wC, 3));
const wmat = new T.PointsMaterial({ size: 3, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: .85, depthWrite: false });
const wpts = new T.Points(wgeo, wmat); wpts.frustumCulled = false; S.add(wpts);
const WX = { type: null, n: 0, col: new T.Color() };

const WCFG = {
  ash:       { n: 160, size: 2.5, add: false, col: 0x9a948c },
  snow:      { n: 380, size: 3, add: false, col: 0xf2f6ff },
  fireflies: { n: 60, size: 3.5, add: true, col: 0xc8ff6a },
  embers:    { n: 260, size: 2.5, add: true, col: 0xff7a2a },
  dust:      { n: 240, size: 2, add: false, col: 0xc89a6a }
};

function wSpawn(i, anywhere) {
  const j = i * 3, t = WX.type;
  wP[j] = rnd(-7, 7); wP[j + 2] = rnd(-7, 7); wS[i] = Math.random() * 10;
  if (t === 'fireflies') { wP[j + 1] = rnd(.15, 1.4); wV[j] = rnd(-.3, .3); wV[j + 1] = 0; wV[j + 2] = rnd(-.3, .3); }
  else if (t === 'embers') { wP[j] = rnd(-5.5, 5.5); wP[j + 2] = rnd(-5.5, 5.5); wP[j + 1] = anywhere ? rnd(0, 6) : 0; wV[j] = rnd(-.1, .1); wV[j + 1] = rnd(.4, 1.1); wV[j + 2] = rnd(-.1, .1); }
  else if (t === 'dust') { wP[j] = anywhere ? rnd(-8, 8) : -8; wP[j + 1] = rnd(0, 2.2); wV[j] = rnd(1.8, 3.2); wV[j + 1] = rnd(-.05, .05); wV[j + 2] = rnd(.4, .9); }
  else { wP[j + 1] = anywhere ? rnd(-.2, 8) : 8; wV[j] = rnd(-.1, .1); wV[j + 1] = t === 'snow' ? -rnd(.5, .9) : -rnd(.15, .35); wV[j + 2] = rnd(-.1, .1); }
}

function setWeather(type) {
  WX.type = REDUCE || QS.has('noweather') ? null : type;
  const c = WCFG[WX.type];
  wpts.visible = !!c;
  if (!c) return;
  WX.n = c.n; WX.col.setHex(c.col);
  wmat.size = c.size;
  wmat.blending = c.add ? T.AdditiveBlending : T.NormalBlending;
  wmat.needsUpdate = true;
  for (let i = 0; i < WN; i++) { if (i < WX.n) wSpawn(i, true); else wP[i * 3 + 1] = -99; }
}

function updateWeather(raw, time) {
  if (!WX.type) return;
  const t = WX.type, n = WX.n, c = WX.col;
  for (let i = 0; i < n; i++) {
    const j = i * 3, s = wS[i];
    if (t === 'fireflies') {
      wV[j] += rnd(-.6, .6) * raw; wV[j + 2] += rnd(-.6, .6) * raw;
      wV[j] = clamp(wV[j], -.35, .35); wV[j + 2] = clamp(wV[j + 2], -.35, .35);
      wP[j + 1] += Math.sin(time * 1.3 + s) * .2 * raw;
    } else if (t === 'snow' || t === 'ash') {
      wP[j] += Math.sin(time * .7 + s) * .25 * raw; wP[j + 2] += Math.cos(time * .5 + s) * .2 * raw;
    }
    wP[j] += wV[j] * raw; wP[j + 1] += wV[j + 1] * raw; wP[j + 2] += wV[j + 2] * raw;
    const out = t === 'dust' ? wP[j] > 8 : t === 'embers' ? wP[j + 1] > 6.5 : t === 'fireflies' ? Math.abs(wP[j]) > 6 || Math.abs(wP[j + 2]) > 6 : wP[j + 1] < -.25;
    if (out) wSpawn(i, false);
    let k = 1;
    if (t === 'fireflies') k = Math.max(0, Math.sin(time * 2.2 + s * 3)) ** 3;
    else if (t === 'embers') k = clamp(1 - wP[j + 1] / 6.5, 0, 1) * (.6 + .4 * Math.sin(time * 9 + s));
    else if (t === 'dust') k = .35 + .25 * Math.sin(s);
    wC[j] = c.r * k; wC[j + 1] = c.g * k; wC[j + 2] = c.b * k;
  }
  wgeo.attributes.position.needsUpdate = wgeo.attributes.color.needsUpdate = true;
}
