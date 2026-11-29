// 40-fx — partículas, destellos, proyectiles y temblor de cámara
const PN = 1000;
const pP = new Float32Array(PN * 3), pC = new Float32Array(PN * 3), pB = new Float32Array(PN * 3), pV = new Float32Array(PN * 3);
const pL = new Float32Array(PN), pM = new Float32Array(PN).fill(1), pGr = new Float32Array(PN);
let pI = 0;
const tc = new T.Color();
for (let i = 0; i < PN; i++) pP[i * 3 + 1] = -99;

function emit(x, y, z, vx, vy, vz, life, col, gr) {
  const i = pI, j = i * 3; pI = (pI + 1) % PN;
  pP[j] = x; pP[j + 1] = y; pP[j + 2] = z; pV[j] = vx; pV[j + 1] = vy; pV[j + 2] = vz;
  pL[i] = pM[i] = life; pGr[i] = gr;
  tc.setHex(col); pB[j] = tc.r; pB[j + 1] = tc.g; pB[j + 2] = tc.b;
}
function burst(p, col, n, sp = 1.2, up = 1.5, gr = 5, life = .7) {
  for (let k = 0; k < n; k++) emit(p.x + rnd(-.08, .08), p.y + rnd(0, .1), p.z + rnd(-.08, .08), rnd(-sp, sp), rnd(.2, up), rnd(-sp, sp), life * rnd(.6, 1.3), col, gr);
}
const pgeo = new T.BufferGeometry();
pgeo.setAttribute('position', new T.BufferAttribute(pP, 3));
pgeo.setAttribute('color', new T.BufferAttribute(pC, 3));
const pts = new T.Points(pgeo, new T.PointsMaterial({ size: 3, sizeAttenuation: false, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false }));
pts.frustumCulled = false; S.add(pts);

const flash = (p, col, I) => { flashL.position.set(p.x, p.y + .3, p.z); flashL.color.setHex(col); flashL.intensity = I; };

function shoot(from, to, dur, arc, col, size) {
  proj.material.color.setHex(col); proj.scale.setScalar(size); proj.visible = true;
  projL.color.setHex(col); projL.intensity = 2.5;
  return tween(dur, u => {
    proj.position.set(lerp(from.x, to.x, u), lerp(from.y, to.y, u) + Math.sin(u * PI) * arc, lerp(from.z, to.z, u));
    projL.position.copy(proj.position);
    for (let k = 0; k < 3; k++) emit(proj.position.x, proj.position.y, proj.position.z, rnd(-.2, .2), rnd(-.1, .3), rnd(-.2, .2), rnd(.25, .5), col, 0);
  }).then(() => { proj.visible = false; projL.intensity = 0; });
}

let emberAcc = 0;
function updateFx(raw) {
  const dt = raw * (Tw.skip ? 4 : Tw.speed);
  if (!REDUCE) {
    emberAcc += raw * 45;
    while (emberAcc > 1) {
      emberAcc--;
      const s = Math.random() < .5 ? -4.85 : 4.85;
      emit(s + rnd(-.12, .12), .45, s + rnd(-.12, .12), rnd(-.12, .12), rnd(.5, 1.1), rnd(-.12, .12), rnd(1.8, 3.2), 0xffa255, -.05);
    }
  }
  for (let i = 0; i < PN; i++) {
    if (pL[i] <= 0) continue;
    const j = i * 3;
    pL[i] -= dt; pV[j + 1] -= pGr[i] * dt;
    pP[j] += pV[j] * dt; pP[j + 1] += pV[j + 1] * dt; pP[j + 2] += pV[j + 2] * dt;
    const f = Math.max(0, pL[i] / pM[i]);
    pC[j] = pB[j] * f; pC[j + 1] = pB[j + 1] * f; pC[j + 2] = pB[j + 2] * f;
    if (pL[i] <= 0) pP[j + 1] = -99;
  }
  pgeo.attributes.position.needsUpdate = pgeo.attributes.color.needsUpdate = true;
  flashL.intensity *= Math.exp(-raw * 7);
}
