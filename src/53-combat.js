// 53-combat — seis coreografías de ataque y cinco reacciones de la víctima
// Cada captura: aproximación → preparación → impacto → reacción → ocupación.
const chest = V => new T.Vector3(V.g.position.x, .45, V.g.position.z);

async function die(V, kind, from, col) {
  const g = V.g, dx = g.position.x - from.x, dz = g.position.z - from.z, d = Math.hypot(dx, dz) || 1;
  const ux = dx / d, uz = dz / d, x0 = g.position.x, z0 = g.position.z, s0 = g.scale.x;
  if (kind === 'fall') {           // cae de espaldas
    await tween(.55, u => { const e = ease(u); g.rotation.x = -1.45 * e; g.position.x = x0 + ux * .25 * e; g.position.z = z0 + uz * .25 * e; g.position.y = Math.sin(u * PI) * .08; });
  } else if (kind === 'launch') {  // sale despedida
    await tween(.75, u => { const t = u * .75; g.position.x = x0 + ux * 2 * t; g.position.z = z0 + uz * 2 * t; g.position.y = Math.max(0, 3.4 * t - 5.2 * t * t); g.rotation.x = -u * 5.5; });
    g.rotation.x = -PI / 2;
  } else if (kind === 'dissolve') { // se deshace en chispas
    await tween(.9, u => {
      g.scale.setScalar(s0 * (1 - u)); g.position.y = u * .35;
      for (let k = 0; k < 2; k++) emit(x0 + rnd(-.15, .15), rnd(.1, .7), z0 + rnd(-.15, .15), rnd(-.2, .2), rnd(.5, 1.2), rnd(-.2, .2), rnd(.6, 1.1), col, -.2);
    });
    despawn(V); return;
  } else if (kind === 'spin') {    // gira y cae de costado
    const r0 = g.rotation.y;
    await tween(.7, u => { const e = ease(u); g.rotation.y = r0 + e * PI * 3; g.rotation.z = e * 1.45; g.position.y = Math.sin(u * PI) * .15; });
  } else {                         // slump: se dobla y cae hacia adelante
    await tween(.3, u => { g.position.y = -.05 * u; g.rotation.x = .2 * u; });
    await tween(.4, u => { g.rotation.x = .2 + 1.25 * ease(u); });
  }
  burst({ x: g.position.x, y: .03, z: g.position.z }, 0x5a4a3c, 16, .9, .5, 2, .6);
  await wait(.35);
  const y0 = g.position.y, s1 = g.scale.x;
  await tween(.6, u => { g.position.y = y0 - .5 * u; g.scale.setScalar(s1 * (1 - .5 * u)); });
  despawn(V);
}

const ATT = {
  p: { reach: .62, victim: 'fall', async strike(P, V, hit) { // lancero: estocada
    const r = P.rig; let h = 0;
    await tween(.8, u => {
      const a = seg(u, 0, .3), b = seg(u, .3, .42), c = seg(u, .58, 1);
      r.s = PI / 2 * ease(a) * (1 - ease(c));
      const ax = u < .3 ? .45 * ease(a) : u < .42 ? lerp(.45, -1.35, ease(b)) : u < .58 ? -1.35 : lerp(-1.35, 0, ease(c));
      r.arms[1].rotation.x = ax; r.arms[0].rotation.x = -ax * .3;
      const bz = u < .3 ? -.04 * ease(a) : u < .42 ? lerp(-.04, .12, ease(b)) : u < .58 ? .12 : lerp(.12, 0, ease(c));
      r.body.position.z = bz; r.legs[0].rotation.x = -bz * 3; r.legs[1].rotation.x = bz * 2.5;
      applyH(r);
      if (!h && u >= .42) { h = 1; hit(); const c2 = chest(V); burst(c2, 0xe0d6c4, 16, .9, 1.2, 5, .4); flash(c2, 0xffc890, 1.6); }
    });
  } },
  n: { reach: .66, victim: 'launch', async strike(P, V, hit) { // caballo: se encabrita y patea
    const r = P.rig; let h = 0;
    await tween(1, u => {
      const a = seg(u, 0, .42), b = seg(u, .42, .52), c = seg(u, .6, 1);
      r.tilt.rotation.x = u < .42 ? -.75 * ease(a) : u < .52 ? lerp(-.75, 0, ease(b)) : 0;
      const kick = u < .42 ? -1.2 * ease(a) + Math.sin(u * 40) * .35 * a : u < .52 ? lerp(-1.2, 0, b) : 0;
      r.legs[2].rotation.x = kick; r.legs[3].rotation.x = kick + Math.sin(u * 40 + 1) * .2 * a;
      r.neck.rotation.x = .35 * a * (1 - c);
      if (!h && u >= .5) { h = 1; hit(); const p = chest(V); burst({ x: p.x, y: .05, z: p.z }, 0x6a5848, 30, 1.6, 1.2, 4, .8); flash(p, 0xffb070, 1.4); CAM.shake = .06; }
    });
  } },
  b: { ranged: true, victim: 'dissolve', async strike(P, V, hit) { // monje: orbe de luz
    const r = P.rig, col = H[P.side].fire;
    const up = tween(1.25, u => {
      const a = seg(u, 0, .32), c = seg(u, .62, 1);
      r.arms[1].rotation.x = -2.6 * ease(a) * (1 - ease(c)); r.arms[0].rotation.x = .3 * a * (1 - c);
      r.s = 0; applyH(r);
      r.orb.scale.setScalar(1 + 1.3 * a * (1 - c) + Math.sin(u * 30) * .1 * a);
    });
    await wait(.42);
    const o = r.orb.getWorldPosition(new T.Vector3());
    await shoot(o, chest(V), .38, .15, col, 1.1);
    hit(); flash(chest(V), col, 4); burst(chest(V), col, 40, 1.5, 1.8, 2, .9);
    await up;
  } },
  r: { ranged: true, victim: 'launch', async strike(P, V, hit) { // torre: bola de fuego
    const r = P.rig, col = H[P.side].fire;
    tween(.45, u => { const s = Math.sin(u * PI); r.top.scale.set(1 + .06 * s, 1 - .12 * s, 1 + .06 * s); r.top.position.z = -.1 * s; r.boost = 1.5 * s; });
    await wait(.12);
    const o = r.flame.getWorldPosition(new T.Vector3());
    burst(o, col, 14, .6, 1.2, 3, .4);
    await shoot(o, chest(V), .62, 1.5, col, 1.7);
    hit();
    const c = chest(V);
    burst(c, col, 70, 2.4, 2.6, 5, 1); burst(c, 0xffe0a0, 26, 1.2, 1.5, 3, .5); flash(c, col, 7); CAM.shake = .2;
  } },
  q: { reach: .46, victim: 'spin', async strike(P, V, hit) { // dama: barrido giratorio
    const r = P.rig, g = P.g, r0 = g.rotation.y; let h = 0;
    await tween(.9, u => {
      const a = seg(u, 0, .2), b = seg(u, .2, .62), c = seg(u, .72, 1);
      r.arms[1].rotation.z = lerp(.12, 1.45, ease(a) * (1 - ease(c)));
      r.arms[0].rotation.z = -.12 - .5 * a * (1 - c);
      g.rotation.y = r0 + 2 * PI * ease(b);
      r.legs[0].rotation.x = .3 * Math.sin(b * PI); r.legs[1].rotation.x = -.3 * Math.sin(b * PI);
      if (!h && u >= .46) { h = 1; hit(); const p = chest(V); burst(p, 0xe8eef5, 24, 1.4, 1, 5, .35); flash(p, 0xffffff, 2); }
    });
    g.rotation.y = r0;
  } },
  k: { reach: .46, victim: 'slump', async strike(P, V, hit) { // rey: tajo desde arriba
    const r = P.rig; let h = 0;
    await tween(1, u => {
      const a = seg(u, 0, .42), b = seg(u, .46, .58), c = seg(u, .72, 1);
      const ax = u < .46 ? -2.9 * ease(a) : u < .58 ? lerp(-2.9, -.7, ease(b)) : lerp(-.7, 0, ease(c));
      r.arms[1].rotation.x = ax; r.arms[0].rotation.x = ax * .85;
      r.body.position.z = u < .46 ? -.03 * a : u < .58 ? .07 * b : .07 * (1 - c);
      r.legs[0].rotation.x = -r.body.position.z * 4;
      if (!h && u >= .56) { h = 1; hit(); const p = chest(V); burst(p, 0xffd27a, 30, 1.2, 1.6, 5, .45); flash(p, 0xffd27a, 2.6); CAM.shake = .08; }
    });
  } }
};

async function capture(P, V, to, zoom = 1.7) {
  const A = ATT[P.t], [tx, tz] = sqPos(to), vp = V.g.position;
  if (CAM.cinematic) {
    CAM.focus.set((P.g.position.x + vp.x) / 2, 0, (P.g.position.z + vp.z) / 2);
    CAM.combat = Math.max(1, Math.min(zoom, 9 / (2 + Math.hypot(P.g.position.x - vp.x, P.g.position.z - vp.z))));
  }
  if (!A.ranged) {
    const dx = vp.x - P.g.position.x, dz = vp.z - P.g.position.z, d = Math.hypot(dx, dz);
    if (d > A.reach + .03) await travel(P, vp.x - dx / d * A.reach, vp.z - dz / d * A.reach);
  }
  await Promise.all([
    turnTo(P, faceAng(vp.x - P.g.position.x, vp.z - P.g.position.z), .18),
    turnTo(V, faceAng(P.g.position.x - vp.x, P.g.position.z - vp.z), .25)
  ]);
  let death = Promise.resolve();
  await A.strike(P, V, () => { death = die(V, A.victim, P.g.position.clone(), H[P.side].fire); });
  rest(P);
  await wait(.3);
  await travel(P, tx, tz);
  await turnTo(P, P.face, .25);
  await death;
  CAM.focus.set(0, 0, 0); CAM.combat = 1;
}
