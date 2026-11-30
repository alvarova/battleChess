// 50-rig — humanoide con rodillas y codos, caballo con patas de dos segmentos, torre de asedio rodante
// Todas las figuras miran a +z en su espacio local; el grupo raíz las orienta.
const SK = m(0xc99a72), WD = m(0x5a4030), LG = m(0x2e2620), STEEL = m(0xd0d4da), GOLD = m(0xd9b45a);
const LEATHER = m(0x5e4330), BOOT = m(0x241c16), EYE = m(0x1a1210), HAIR = m(0x3b2a1e);
const shade = (c, k) => new T.Color(c).multiplyScalar(k).getHex();

// pierna: cadera → muslo → rodilla → canilla → bota
function leg(body, x, mat) {
  const hip = grp(body, x, .27, 0);
  add(hip, Bx(.075, .13, .08), mat, 0, -.065, 0);
  const knee = grp(hip, 0, -.13, 0);
  add(knee, Bx(.068, .12, .072), mat, 0, -.06, 0);
  add(knee, Bx(.08, .05, .12), BOOT, 0, -.12, .015);
  return [hip, knee];
}
// brazo: hombro → brazo → codo → antebrazo → mano
function arm(body, s, matU, matF, w = .06) {
  const sh = grp(body, s * .15, .5, 0); sh.rotation.z = s * .12;
  add(sh, Bx(w, .11, w + .005), matU, 0, -.055, 0);
  const el = grp(sh, 0, -.11, 0); el.rotation.x = -.15;
  add(el, Bx(w - .005, .1, w), matF, 0, -.05, 0);
  add(el, Sp(.032), SK, 0, -.115, 0);
  return [sh, el];
}

function humanoid(g, f, t) {
  const body = grp(g), cloth = m(f.cloth), clothD = m(shade(f.cloth, .62)), metal = m(f.metal);
  const robe = t === 'b' || t === 'q';
  const legMat = t === 'k' ? metal : t === 'p' ? LEATHER : clothD;
  const [hipL, kneeL] = leg(body, -.05, legMat), [hipR, kneeR] = leg(body, .05, legMat);

  // torso y vestuario base
  const torsoMat = t === 'k' ? metal : t === 'p' ? cloth : cloth;
  if (robe) add(body, Cy(.09, .18, .32, 10), t === 'b' ? cloth : clothD, 0, .2, 0);
  add(body, Cy(.1, .12, .26), torsoMat, 0, .39, 0);
  add(body, Cy(.125, .125, .03), t === 'b' ? GOLD : LEATHER, 0, .29, 0);
  const head = grp(body, 0, .6, 0);
  add(head, Sp(.075), SK);
  add(head, Bx(.014, .014, .01), EYE, -.026, .012, .07); add(head, Bx(.014, .014, .01), EYE, .026, .012, .07);

  const upMat = t === 'p' ? LEATHER : t === 'k' ? metal : cloth;
  const [shL, elL] = arm(body, -1, upMat, t === 'p' ? LEATHER : upMat, t === 'b' ? .07 : .06);
  const [shR, elR] = arm(body, 1, upMat, t === 'p' ? LEATHER : upMat, t === 'b' ? .07 : .06);
  const w = grp(elR, 0, -.115, 0); // arma en la mano derecha
  let pole = false, orb = null, cape = null, shield = null;

  if (t === 'p') { // lancero: tabardo, faldón, casco con nasal, lanza y escudo
    add(body, Cy(.13, .155, .1, 10), clothD, 0, .26, 0);
    add(body, Bx(.14, .2, .02), m(shade(f.cloth, 1.15)), 0, .4, .11);
    add(head, Co(.085, .11), metal, 0, .09, 0);
    add(head, Cy(.086, .086, .02, 10), metal, 0, .04, 0);
    add(head, Bx(.014, .06, .014), metal, 0, .01, .077);
    add(w, Cy(.012, .012, .95, 5), WD, 0, .1, 0);
    add(w, Co(.026, .09, 5), metal, 0, .62, 0);
    add(w, Bx(.05, .04, .01), clothD, 0, .52, 0);
    shield = grp(elL, -.045, -.06, 0);
    add(shield, Cy(.1, .1, .025, 12), metal, 0, 0, 0, 0, PI / 2);
    add(shield, Cy(.085, .085, .03, 12), cloth, -.004, 0, 0, 0, PI / 2);
    add(shield, Sp(.025), metal, -.02, 0, 0);
    pole = true;
  }
  if (t === 'b') { // monje: hábito, capucha, mitra, cordón, báculo con farol
    add(head, Sp(.088), cloth, 0, .005, -.03);
    add(head, Co(.065, .18), metal, 0, .14, 0);
    add(head, Bx(.012, .14, .012), GOLD, 0, .14, .055);
    add(body, Bx(.02, .2, .015), GOLD, .04, .18, .13);
    add(w, Cy(.012, .012, .85, 5), WD, 0, .1, 0);
    add(w, Bx(.09, .012, .012), metal, 0, .5, 0);
    add(w, Co(.045, .05, 6), metal, 0, .62, 0);
    orb = add(w, Sp(.05), m(f.fire, 1), 0, .56, 0); orb.castShadow = false;
    pole = true;
  }
  if (t === 'q' || t === 'k') { // dama y rey: corona, capa con vuelo, espada
    const king = t === 'k', n = king ? 6 : 5, cm = king ? GOLD : metal;
    add(head, Cy(.07, .06, king ? .07 : .05, 8), cm, 0, .08, 0);
    for (let k = 0; k < n; k++) { const a = k / n * 6.283; add(head, Co(.016, king ? .08 : .06, 4), cm, Math.cos(a) * .06, king ? .15 : .13, Math.sin(a) * .06); }
    cape = grp(body, 0, .54, -.11);
    add(cape, Bx(.27, .44, .025), clothD, 0, -.22, 0);
    add(cape, Bx(.3, .04, .05), cloth, 0, -.01, .01);
    add(w, Bx(.026, king ? .42 : .34, .012), STEEL, 0, king ? -.23 : -.19, 0);
    add(w, Bx(.1, .02, .03), cm, 0, -.02, 0);
    add(w, Bx(.03, .06, .03), LEATHER, 0, .03, 0);
    if (king) {
      add(shL, Sp(.055), metal, 0, -.005, 0); add(shR, Sp(.055), metal, 0, -.005, 0);
      add(body, Bx(.12, .2, .02), cloth, 0, .37, .115);
      add(head, Bx(.07, .06, .04), HAIR, 0, -.05, .055);
      add(body, Cy(.126, .126, .035), GOLD, 0, .29, 0);
    } else {
      add(body, Cy(.106, .116, .15, 8), metal, 0, .43, 0);
      add(head, Bx(.13, .17, .06), HAIR, 0, -.04, -.05);
    }
  }
  // s = ángulo del asta en el mundo (0 vertical, PI/2 al frente)
  return { kind: 'h', body, head, legs: [hipL, hipR], knees: [kneeL, kneeR], arms: [shL, shR], elbows: [elL, elR], w, orb, pole, cape, shield, s: 0 };
}

function horse(g, f) {
  const tilt = grp(g, 0, 0, -.17), B = grp(tilt, 0, 0, .17), h = m(f.horse), hd = m(shade(f.horse, .8)), cloth = m(f.cloth);
  add(B, Bx(.2, .22, .5), h, 0, .42, 0);
  add(B, Sp(.12), h, 0, .44, .19);
  // gualdrapa, faldones y montura
  add(B, Bx(.235, .12, .3), cloth, 0, .48, -.02);
  add(B, Bx(.02, .15, .42), m(shade(f.cloth, .7)), -.113, .35, 0); add(B, Bx(.02, .15, .42), m(shade(f.cloth, .7)), .113, .35, 0);
  add(B, Bx(.13, .05, .15), LEATHER, 0, .55, -.02);
  const neck = grp(B, 0, .5, .21);
  add(neck, Bx(.12, .3, .13), h, 0, .1, 0, -.5);
  for (let i = 0; i < 3; i++) add(neck, Bx(.035, .09, .06), LG, 0, .06 + i * .07, -.05 - i * .03, -.5);
  const head = grp(neck, 0, .24, .06);
  add(head, Bx(.11, .12, .25), h, 0, 0, .05);
  add(head, Bx(.1, .08, .08), hd, 0, -.02, .16);
  add(head, Bx(.03, .07, .03), h, -.04, .09, -.03); add(head, Bx(.03, .07, .03), h, .04, .09, -.03);
  add(head, Bx(.014, .014, .01), EYE, -.056, .025, .06); add(head, Bx(.014, .014, .01), EYE, .056, .025, .06);
  add(head, Bx(.115, .02, .02), LEATHER, 0, -.01, .12);
  add(head, Co(.025, .1, 5), cloth, 0, .12, -.01);
  const legs = [], knees = [];
  [[-.07, -.17], [.07, -.17], [-.07, .17], [.07, .17]].forEach(([x, z]) => {
    const L = grp(B, x, .33, z);
    add(L, Bx(.07, .17, .08), h, 0, -.085, 0);
    const K = grp(L, 0, -.17, 0);
    add(K, Bx(.05, .13, .05), hd, 0, -.065, 0);
    add(K, Bx(.06, .04, .065), LG, 0, -.14, 0);
    legs.push(L); knees.push(K);
  });
  const tail = grp(B, 0, .48, -.25); tail.rotation.x = .5;
  add(tail, Bx(.045, .26, .05), LG, 0, -.12, 0);
  return { kind: 'n', tilt, legs, knees, neck, head, tail };
}

function tower(g, f) {
  const top = grp(g), s = m(f.stone), sd = m(shade(f.stone, .75)), wood = m(0x4a3424);
  add(top, Bx(.5, .08, .5), wood, 0, .1, 0);
  const wheels = [];
  for (const x of [-.26, .26]) for (const z of [-.16, .16]) wheels.push(add(top, Cy(.075, .075, .05, 10), m(0x2f241b), x, .075, z, 0, PI / 2));
  add(top, Cy(.22, .26, .5, 10), s, 0, .39, 0);
  add(top, Cy(.235, .235, .03, 10), sd, 0, .3, 0); add(top, Cy(.225, .225, .03, 10), sd, 0, .5, 0);
  add(top, Bx(.1, .15, .02), wood, 0, .22, .25);
  const win = m(f.fire, .45);
  add(top, Bx(.04, .07, .02), win, 0, .46, .225);
  add(top, Bx(.02, .07, .04), win, .225, .46, 0); add(top, Bx(.02, .07, .04), win, -.225, .46, 0);
  add(top, Cy(.27, .27, .08, 10), s, 0, .68, 0);
  const blocks = [];
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; blocks.push(add(top, Bx(.09, .1, .09), s, Math.cos(a) * .22, .77, Math.sin(a) * .22)); }
  add(top, Cy(.1, .06, .08, 8), m(0x2b2b2b), 0, .77, 0);
  const flame = add(top, Co(.07, .2, 6), m(f.fire, 1.1), 0, .91, 0); flame.castShadow = false;
  const pole = grp(top, .2, .72, .2);
  add(pole, Cy(.01, .01, .45, 4), WD, 0, .22, 0);
  const flag = grp(pole, 0, .38, 0);
  add(flag, Bx(.015, .14, .14), m(f.cloth), 0, 0, -.07);
  return { kind: 'r', top, flame, boost: 0, blocks, flag, wheels };
}

function applyH(r) { if (r.kind === 'h') r.w.rotation.x = r.pole ? r.s - r.arms[1].rotation.x - r.elbows[1].rotation.x : 0; }

function rest(P) {
  const r = P.rig;
  if (r.kind === 'h') {
    r.legs.forEach(l => l.rotation.x = 0); r.knees.forEach(k => k.rotation.x = 0);
    r.arms.forEach((a, i) => { a.rotation.x = 0; a.rotation.z = (i ? 1 : -1) * .12; });
    r.elbows.forEach(e => e.rotation.x = -.15);
    r.body.position.set(0, 0, 0); r.body.rotation.set(0, 0, 0); r.s = 0;
    if (r.orb) r.orb.scale.setScalar(1);
    if (r.cape) r.cape.rotation.x = 0;
    applyH(r);
  } else if (r.kind === 'n') {
    r.legs.forEach(l => l.rotation.x = 0); r.knees.forEach(k => k.rotation.x = 0);
    r.tilt.rotation.x = 0; r.neck.rotation.x = 0; r.head.rotation.x = 0;
  } else {
    r.top.scale.set(1, 1, 1); r.top.position.set(0, 0, 0); r.top.rotation.z = 0; r.boost = 0;
  }
}

// Reposo vivo: respiración, mirar alrededor, cola y estandarte. Solo si la pieza no está actuando.
function idle(P, t) {
  if (P.act) return;
  const r = P.rig, ph = P.ph;
  if (r.kind === 'h') {
    r.body.position.y = Math.sin(t * 1.7 + ph) * .006;
    const look = Math.sin(t * .23 + ph * 3), gate = Math.max(0, Math.abs(look) - .55) / .45;
    r.head.rotation.y = Math.sign(look) * gate * .5;
    if (r.cape) r.cape.rotation.x = -.04 - Math.sin(t * 1.3 + ph) * .03;
  } else if (r.kind === 'n') {
    r.tail.rotation.z = Math.sin(t * 2.1 + ph) * .25;
    r.head.rotation.x = Math.sin(t * .8 + ph) * .08;
    r.neck.rotation.x = Math.max(0, Math.sin(t * .31 + ph * 2) - .7) * .5;
  } else {
    r.flag.rotation.y = Math.sin(t * 2.4 + ph) * .35;
  }
}
