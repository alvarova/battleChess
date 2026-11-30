// 53-combat — seis ataques, gesto defensivo de la víctima y su caída
// Captura: aproximación → preparación (la víctima se defiende) → impacto → reacción → ocupación.
const chest = V => new T.Vector3(V.g.position.x, .45, V.g.position.z);

// Gesto defensivo según la víctima: levanta escudo, báculo o espada; el caballo se encabrita; la torre tiembla.
function brace(V) {
  const r = V.rig; V.act = true;
  SFX.brace(V.g.position);
  if (r.kind === 'h') {
    if (V.t === 'p') return tween(.3, u => { const e = ease(u); r.arms[0].rotation.x = -1.25 * e; r.arms[0].rotation.z = -.12 + .35 * e; r.elbows[0].rotation.x = -.15 - .9 * e; r.body.position.z = -.04 * e; });
    if (V.t === 'b') return tween(.3, u => { const e = ease(u); r.arms[1].rotation.x = -1.2 * e; r.arms[0].rotation.x = -1.1 * e; r.s = PI / 2 * e * .9; r.body.position.z = -.03 * e; applyH(r); });
    return tween(.3, u => { const e = ease(u); r.arms[1].rotation.x = -1.7 * e; r.elbows[1].rotation.x = -.15 - .6 * e; r.body.position.z = -.03 * e; applyH(r); });
  }
  if (r.kind === 'n') { SFX.whinny(V.g.position); return tween(.35, u => { const s = Math.sin(u * PI); r.tilt.rotation.x = -.3 * s; r.head.rotation.x = -.4 * s; r.legs[2].rotation.x = -.6 * s; r.knees[2].rotation.x = .9 * s; }); }
  return tween(.35, u => { r.top.rotation.z = Math.sin(u * 50) * .02; r.boost = -.5 * Math.sin(u * PI); });
}

// el arma sale volando y queda en el piso
function dropWeapon(V, ux, uz) {
  const r = V.rig;
  if (r.kind !== 'h' || !r.w.parent) return null;
  const w = r.w; S.attach(w);
  const p0 = w.position.clone(), rx = w.rotation.x;
  tween(.6, u => { w.position.set(p0.x + ux * .35 * u, Math.max(.03, p0.y + 1.2 * u - 2.6 * u * u), p0.z + uz * .35 * u); w.rotation.x = rx + u * 2.2; w.rotation.z = u * 1.4; })
    .then(() => SFX.brace(w.position));
  return w;
}

// la torre se desarma: almenas que vuelan, cuerpo que se hunde entre polvo
async function crumble(V, ux, uz) {
  const r = V.rig, g = V.g, flying = [];
  SFX.crumble(g.position);
  for (const b of r.blocks) { S.attach(b); flying.push({ b, vx: rnd(-.8, .8) + ux * 1.2, vy: rnd(1, 2), vz: rnd(-.8, .8) + uz * 1.2, sp: rnd(-6, 6), x0: b.position.x, y0: b.position.y, z0: b.position.z, r0: b.rotation.x }); }
  burst({ x: g.position.x, y: .1, z: g.position.z }, 0x7a6a5c, 50, 1.6, 1.4, 3, 1.2);
  const y0 = g.position.y, s0 = g.scale.x;
  await tween(1, u => {
    g.position.y = y0 - .8 * ease(u); g.rotation.z = Math.sin(u * 40) * .04 * (1 - u); r.boost = -u;
    const t = u;
    for (const f of flying) { const k = Math.min(t, .55); f.b.position.x = f.x0 + f.vx * k; f.b.position.z = f.z0 + f.vz * k; f.b.position.y = Math.max(.04, f.y0 + f.vy * t - 4 * t * t); f.b.rotation.x = f.r0 + f.sp * k; f.b.rotation.z = f.sp * k * .7; }
    if (Math.random() < .5) emit(g.position.x + rnd(-.3, .3), .05, g.position.z + rnd(-.3, .3), rnd(-.4, .4), rnd(.3, .9), rnd(-.4, .4), 1, 0x6a5a4c, .3);
  });
  g.scale.setScalar(s0);
  await wait(.6);
  await tween(.5, u => flying.forEach(f => f.b.position.y = .04 - .2 * u));
  flying.forEach(f => S.remove(f.b));
  despawn(V);
}

async function die(V, kind, from, col) {
  const g = V.g, dx = g.position.x - from.x, dz = g.position.z - from.z, d = Math.hypot(dx, dz) || 1;
  const ux = dx / d, uz = dz / d, x0 = g.position.x, z0 = g.position.z, s0 = g.scale.x;
  if (V.t === 'r' && kind !== 'dissolve') return crumble(V, ux, uz);
  if (V.t === 'n' && (kind === 'fall' || kind === 'slump')) kind = 'side';
  const weapon = kind === 'dissolve' ? null : dropWeapon(V, ux, uz);
  if (kind === 'fall') {           // cae de espaldas
    await tween(.55, u => { const e = ease(u); g.rotation.x = -1.45 * e; g.position.x = x0 + ux * .25 * e; g.position.z = z0 + uz * .25 * e; g.position.y = Math.sin(u * PI) * .08; });
  } else if (kind === 'launch') {  // sale despedida
    await tween(.75, u => { const t = u * .75; g.position.x = x0 + ux * 2 * t; g.position.z = z0 + uz * 2 * t; g.position.y = Math.max(0, 3.4 * t - 5.2 * t * t); g.rotation.x = -u * 5.5; });
    g.rotation.x = -PI / 2;
  } else if (kind === 'dissolve') { // se deshace en chispas
    SFX.dissolve(g.position);
    await tween(.9, u => {
      g.scale.setScalar(s0 * (1 - u)); g.position.y = u * .35;
      for (let k = 0; k < 2; k++) emit(x0 + rnd(-.15, .15), rnd(.1, .7), z0 + rnd(-.15, .15), rnd(-.2, .2), rnd(.5, 1.2), rnd(-.2, .2), rnd(.6, 1.1), col, -.2);
    });
    despawn(V); return;
  } else if (kind === 'spin') {    // gira y cae de costado
    const r0 = g.rotation.y;
    await tween(.7, u => { const e = ease(u); g.rotation.y = r0 + e * PI * 3; g.rotation.z = e * 1.45; g.position.y = Math.sin(u * PI) * .15; });
  } else if (kind === 'side') {    // caballo: cae de costado pataleando
    const r = V.rig;
    await tween(.7, u => { const e = ease(u); g.rotation.z = 1.5 * e; g.position.y = Math.sin(u * PI) * .06; r.legs.forEach((l, i) => l.rotation.x = Math.sin(u * 25 + i) * .5 * (1 - u)); });
  } else {                         // slump: se dobla y cae hacia adelante
    const r = V.rig;
    await tween(.3, u => { g.position.y = -.05 * u; g.rotation.x = .2 * u; if (r.kind === 'h') { r.knees[0].rotation.x = r.knees[1].rotation.x = .9 * u; r.legs[0].rotation.x = r.legs[1].rotation.x = -.5 * u; } });
    await tween(.4, u => { g.rotation.x = .2 + 1.25 * ease(u); });
  }
  SFX.thud(g.position);
  burst({ x: g.position.x, y: .03, z: g.position.z }, 0x5a4a3c, 16, .9, .5, 2, .6);
  await wait(.35);
  const y0 = g.position.y, s1 = g.scale.x;
  await tween(.6, u => { g.position.y = y0 - .5 * u; g.scale.setScalar(s1 * (1 - .5 * u)); if (weapon) weapon.position.y = .03 - .3 * u; });
  if (weapon) S.remove(weapon);
  despawn(V);
}

const ATT = {
  p: { reach: .62, victim: 'fall', async strike(P, V, hit) { // lancero: estocada
    const r = P.rig; let h = 0, sw = 0;
    await tween(.8, u => {
      const a = seg(u, 0, .3), b = seg(u, .3, .42), c = seg(u, .58, 1);
      r.s = PI / 2 * ease(a) * (1 - ease(c));
      const ax = u < .3 ? .45 * ease(a) : u < .42 ? lerp(.45, -1.35, ease(b)) : u < .58 ? -1.35 : lerp(-1.35, 0, ease(c));
      r.arms[1].rotation.x = ax; r.arms[0].rotation.x = -ax * .3;
      r.elbows[1].rotation.x = u < .3 ? -.15 - .9 * ease(a) : u < .42 ? lerp(-1.05, 0, ease(b)) : u < .58 ? 0 : lerp(0, -.15, c);
      const bz = u < .3 ? -.04 * ease(a) : u < .42 ? lerp(-.04, .12, ease(b)) : u < .58 ? .12 : lerp(.12, 0, ease(c));
      r.body.position.z = bz; r.legs[0].rotation.x = -bz * 3; r.legs[1].rotation.x = bz * 2.5; r.knees[1].rotation.x = bz * 3;
      applyH(r);
      if (!sw && u >= .3) { sw = 1; SFX.whoosh(P.g.position); }
      if (!h && u >= .42) { h = 1; hit(); const c2 = chest(V); burst(c2, 0xe0d6c4, 16, .9, 1.2, 5, .4); flash(c2, 0xffc890, 1.6); SFX.stab(c2); if (V.t !== 'n' && V.t !== 'r') SFX.clang(c2, false); }
    });
  } },
  n: { reach: .66, victim: 'launch', async strike(P, V, hit) { // caballo: se encabrita y patea
    const r = P.rig; let h = 0;
    SFX.whinny(P.g.position);
    await tween(1, u => {
      const a = seg(u, 0, .42), b = seg(u, .42, .52), c = seg(u, .6, 1);
      r.tilt.rotation.x = u < .42 ? -.75 * ease(a) : u < .52 ? lerp(-.75, 0, ease(b)) : 0;
      const kick = u < .42 ? -1.2 * ease(a) + Math.sin(u * 40) * .35 * a : u < .52 ? lerp(-1.2, 0, b) : 0;
      r.legs[2].rotation.x = kick; r.legs[3].rotation.x = kick + Math.sin(u * 40 + 1) * .2 * a;
      r.knees[2].rotation.x = r.knees[3].rotation.x = Math.max(0, -kick) * .8;
      r.neck.rotation.x = .35 * a * (1 - c); r.head.rotation.x = -.3 * a * (1 - c);
      r.tail.rotation.x = .5 + .7 * a * (1 - c);
      if (!h && u >= .5) { h = 1; hit(); const p = chest(V); burst({ x: p.x, y: .05, z: p.z }, 0x6a5848, 30, 1.6, 1.2, 4, .8); flash(p, 0xffb070, 1.4); CAM.shake = .06; SFX.thud(p); SFX.hoof(p); }
    });
  } },
  b: { ranged: true, victim: 'dissolve', async strike(P, V, hit) { // monje: orbe de luz
    const r = P.rig, col = H[P.side].fire;
    SFX.orbCharge(P.g.position);
    const up = tween(1.25, u => {
      const a = seg(u, 0, .32), c = seg(u, .62, 1);
      r.arms[1].rotation.x = -2.6 * ease(a) * (1 - ease(c)); r.elbows[1].rotation.x = -.15 + .15 * a * (1 - c);
      r.arms[0].rotation.x = .3 * a * (1 - c);
      r.s = 0; applyH(r);
      r.orb.scale.setScalar(1 + 1.3 * a * (1 - c) + Math.sin(u * 30) * .1 * a);
    });
    await wait(.42);
    const o = r.orb.getWorldPosition(new T.Vector3());
    SFX.orbFly(o);
    await shoot(o, chest(V), .38, .15, col, 1.1);
    hit(); flash(chest(V), col, 4); burst(chest(V), col, 40, 1.5, 1.8, 2, .9); SFX.orbHit(chest(V));
    await up;
  } },
  r: { ranged: true, victim: 'launch', async strike(P, V, hit) { // torre: bola de fuego
    const r = P.rig, col = H[P.side].fire;
    tween(.45, u => { const s = Math.sin(u * PI); r.top.scale.set(1 + .06 * s, 1 - .12 * s, 1 + .06 * s); r.top.position.z = -.1 * s; r.boost = 1.5 * s; });
    await wait(.12);
    const o = r.flame.getWorldPosition(new T.Vector3());
    burst(o, col, 14, .6, 1.2, 3, .4); SFX.fireLaunch(o);
    await shoot(o, chest(V), .62, 1.5, col, 1.7);
    hit();
    const c = chest(V);
    burst(c, col, 70, 2.4, 2.6, 5, 1); burst(c, 0xffe0a0, 26, 1.2, 1.5, 3, .5); flash(c, col, 7); CAM.shake = .2; SFX.boom(c);
  } },
  q: { reach: .46, victim: 'spin', async strike(P, V, hit) { // dama: barrido giratorio
    const r = P.rig, g = P.g, r0 = g.rotation.y; let h = 0, sw = 0;
    await tween(.9, u => {
      const a = seg(u, 0, .2), b = seg(u, .2, .62), c = seg(u, .72, 1);
      r.arms[1].rotation.z = lerp(.12, 1.45, ease(a) * (1 - ease(c))); r.elbows[1].rotation.x = -.15 * (1 - a) ;
      r.arms[0].rotation.z = -.12 - .5 * a * (1 - c);
      g.rotation.y = r0 + 2 * PI * ease(b);
      if (r.cape) r.cape.rotation.x = -.7 * Math.sin(b * PI);
      r.legs[0].rotation.x = .3 * Math.sin(b * PI); r.legs[1].rotation.x = -.3 * Math.sin(b * PI);
      if (!sw && u >= .25) { sw = 1; SFX.whoosh(g.position); }
      if (!h && u >= .46) { h = 1; hit(); const p = chest(V); burst(p, 0xe8eef5, 24, 1.4, 1, 5, .35); flash(p, 0xffffff, 2); SFX.clang(p, false); }
    });
    g.rotation.y = r0;
  } },
  k: { reach: .46, victim: 'slump', async strike(P, V, hit) { // rey: tajo desde arriba
    const r = P.rig; let h = 0, sw = 0;
    await tween(1, u => {
      const a = seg(u, 0, .42), b = seg(u, .46, .58), c = seg(u, .72, 1);
      const ax = u < .46 ? -2.9 * ease(a) : u < .58 ? lerp(-2.9, -.7, ease(b)) : lerp(-.7, 0, ease(c));
      r.arms[1].rotation.x = ax; r.arms[0].rotation.x = ax * .85;
      r.elbows[1].rotation.x = r.elbows[0].rotation.x = -.15 - .4 * a * (1 - b);
      r.body.position.z = u < .46 ? -.03 * a : u < .58 ? .07 * b : .07 * (1 - c);
      r.body.rotation.x = u < .46 ? -.08 * a : u < .58 ? lerp(-.08, .15, b) : .15 * (1 - c);
      r.legs[0].rotation.x = -r.body.position.z * 4; r.knees[1].rotation.x = r.body.position.z * 5;
      if (r.cape) r.cape.rotation.x = -.3 * b * (1 - c);
      if (!sw && u >= .46) { sw = 1; SFX.whoosh(P.g.position); }
      if (!h && u >= .56) { h = 1; hit(); const p = chest(V); burst(p, 0xffd27a, 30, 1.2, 1.6, 5, .45); flash(p, 0xffd27a, 2.6); CAM.shake = .08; SFX.clang(p, true); }
    });
  } }
};

async function capture(P, V, to, zoom = 1.7) {
  const A = ATT[P.t], [tx, tz] = sqPos(to), vp = V.g.position;
  P.act = true;
  if (CAM.cinematic) {
    CAM.focus.set((P.g.position.x + vp.x) / 2, 0, (P.g.position.z + vp.z) / 2);
    CAM.combat = Math.max(1, Math.min(zoom, 9 / (2 + Math.hypot(P.g.position.x - vp.x, P.g.position.z - vp.z))));
  }
  if (!A.ranged) {
    const dx = vp.x - P.g.position.x, dz = vp.z - P.g.position.z, d = Math.hypot(dx, dz);
    if (d > A.reach + .03) await travel(P, vp.x - dx / d * A.reach, vp.z - dz / d * A.reach);
  }
  V.act = true;
  await Promise.all([
    turnTo(P, faceAng(vp.x - P.g.position.x, vp.z - P.g.position.z), .18),
    turnTo(V, faceAng(P.g.position.x - vp.x, P.g.position.z - vp.z), .25)
  ]);
  brace(V);
  let death = Promise.resolve();
  await A.strike(P, V, () => { death = die(V, A.victim, P.g.position.clone(), H[P.side].fire); });
  rest(P);
  await wait(.3);
  await travel(P, tx, tz);
  await turnTo(P, P.face, .25);
  P.act = false;
  await death;
  CAM.focus.set(0, 0, 0); CAM.combat = 1;
}
