// 50-rig — humanoide articulado, caballo y torre de asedio
// Todas las figuras miran a +z en su espacio local; el grupo raíz las orienta.
const SK = m(0xc99a72), WD = m(0x5a4030), LG = m(0x2e2620), STEEL = m(0xd0d4da), GOLD = m(0xd9b45a);

function humanoid(g, f, t) {
  const body = grp(g), robe = t === 'b' || t === 'q', tc = t === 'k' ? f.metal : f.cloth;
  // piernas: pivote en la cadera
  const legs = [-1, 1].map(s => {
    const L = grp(body, s * .05, .27, 0);
    add(L, Bx(.07, .25, .08), LG, 0, -.125, 0);
    add(L, Bx(.075, .04, .11), m(0x241c16), 0, -.25, .015);
    return L;
  });
  if (robe) add(body, Cy(.09, .17, .3, 10), m(f.cloth), 0, .2, 0);
  add(body, Cy(.1, .12, .26), m(tc), 0, .39, 0);
  add(body, Cy(.125, .125, .03), m(0x3a2a1c), 0, .29, 0);
  const head = grp(body, 0, .6, 0);
  add(head, Sp(.075), SK);
  // brazos: pivote en el hombro, mano en -0.235
  const arms = [-1, 1].map(s => {
    const A = grp(body, s * .15, .5, 0);
    A.rotation.z = s * .12;
    add(A, Bx(.055, .22, .06), m(tc), 0, -.11, 0);
    add(A, Sp(.032), SK, 0, -.235, 0);
    return A;
  });
  const w = grp(arms[1], 0, -.235, 0); // arma en la mano
  let pole = false, orb = null;
  if (t === 'p') {
    add(head, Co(.085, .11), m(f.metal), 0, .09, 0);
    add(w, Cy(.012, .012, .95, 5), WD, 0, .1, 0);
    add(w, Co(.026, .09, 5), m(f.metal), 0, .62, 0);
    add(arms[0], Cy(.1, .1, .025, 10), m(f.metal), -.04, -.12, 0, 0, PI / 2);
    pole = true;
  }
  if (t === 'b') {
    add(head, Co(.065, .18), m(f.metal), 0, .13, 0);
    add(w, Cy(.012, .012, .85, 5), WD, 0, .1, 0);
    orb = add(w, Sp(.05), m(f.fire, 1), 0, .56, 0); orb.castShadow = false;
    pole = true;
  }
  if (t === 'q' || t === 'k') {
    const big = t === 'k', n = big ? 6 : 5, cm = big ? GOLD : m(f.metal);
    add(head, Cy(.07, .06, big ? .07 : .05, 8), cm, 0, .08, 0);
    for (let k = 0; k < n; k++) { const a = k / n * 6.283; add(head, Co(.016, big ? .08 : .06, 4), cm, Math.cos(a) * .06, big ? .15 : .13, Math.sin(a) * .06); }
    add(body, Bx(.28, .42, .03), m(f.cloth), 0, .33, -.13);
    add(w, Bx(.026, big ? .42 : .34, .012), STEEL, 0, big ? -.23 : -.19, 0);
    add(w, Bx(.1, .02, .03), cm, 0, -.02, 0);
  }
  // s = ángulo del asta en el mundo (0 vertical, PI/2 al frente)
  return { kind: 'h', body, legs, arms, w, head, orb, pole, s: 0 };
}

function horse(g, f) {
  const tilt = grp(g, 0, 0, -.17), B = grp(tilt, 0, 0, .17), h = m(f.horse); // tilt pivota en las patas traseras
  add(B, Bx(.2, .22, .5), h, 0, .4, 0);
  const neck = grp(B, 0, .48, .2);
  add(neck, Bx(.12, .3, .13), h, 0, .1, 0, -.5);
  add(neck, Bx(.11, .12, .25), h, 0, .24, .1);
  add(neck, Bx(.03, .06, .03), h, -.04, .32, .02);
  add(neck, Bx(.03, .06, .03), h, .04, .32, .02);
  add(neck, Bx(.04, .22, .1), LG, 0, .14, -.06, -.5);
  const legs = [[-.07, -.17], [.07, -.17], [-.07, .17], [.07, .17]].map(([x, z]) => {
    const L = grp(B, x, .3, z);
    add(L, Bx(.06, .3, .06), h, 0, -.15, 0);
    add(L, Bx(.065, .04, .07), LG, 0, -.29, 0);
    return L;
  });
  add(B, Bx(.04, .22, .04), LG, 0, .4, -.28, .5);
  add(B, Bx(.23, .12, .24), m(f.cloth), 0, .47, -.02);
  return { kind: 'n', tilt, legs, neck };
}

function tower(g, f) {
  const top = grp(g), s = m(f.stone);
  add(top, Cy(.24, .28, .55, 10), s, 0, .315, 0);
  add(top, Cy(.27, .27, .08, 10), s, 0, .63, 0);
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; add(top, Bx(.09, .1, .09), s, Math.cos(a) * .22, .72, Math.sin(a) * .22); }
  add(top, Cy(.1, .06, .08, 8), m(0x2b2b2b), 0, .72, 0);
  const flame = add(top, Co(.07, .2, 6), m(f.fire, 1.1), 0, .86, 0); flame.castShadow = false;
  add(top, Cy(.01, .01, .4, 4), WD, .2, .95, .2);
  add(top, Bx(.015, .14, .13), m(f.cloth), .2, 1.05, .13);
  return { kind: 'r', top, flame, boost: 0 };
}

function applyH(r) { if (r.kind === 'h') r.w.rotation.x = r.pole ? r.s - r.arms[1].rotation.x : 0; }

function rest(P) {
  const r = P.rig;
  if (r.kind === 'h') {
    r.legs.forEach(l => l.rotation.x = 0);
    r.arms.forEach((a, i) => { a.rotation.x = 0; a.rotation.z = (i ? 1 : -1) * .12; });
    r.body.position.set(0, 0, 0); r.s = 0;
    if (r.orb) r.orb.scale.setScalar(1);
    applyH(r);
  } else if (r.kind === 'n') {
    r.legs.forEach(l => l.rotation.x = 0); r.tilt.rotation.x = 0; r.neck.rotation.x = 0;
  } else {
    r.top.scale.set(1, 1, 1); r.top.position.set(0, 0, 0); r.top.rotation.z = 0; r.boost = 0;
  }
}
