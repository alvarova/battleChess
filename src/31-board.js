// 31-board — diorama, casillas, coordenadas, decorado por territorio, hogueras, pool de luces y marcadores
const tiles = [];
for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
  const t = new T.Mesh(Bx(.98, .18, .98), new T.MeshStandardMaterial({ roughness: .95, flatShading: true }));
  t.position.set(i - 3.5, -.09, 3.5 - j);
  t.receiveShadow = true;
  t.userData.sq = FILES[i] + (j + 1);
  t.userData.light = (i + j) % 2 === 1;
  t.userData.j = (rng() - .5) * .04;
  S.add(t); tiles.push(t);
}
const own = c => new T.MeshStandardMaterial({ color: c, roughness: .9, flatShading: true }); // material propio: se recolorea por territorio
const boardFrame = add(S, Bx(8.6, .22, 8.6), own(0x2a221d), 0, -.13, 0);
const strata = [[.5, -.45], [.35, -.87], [.55, -1.32], [.25, -1.72]].map(([h, y]) => add(S, Bx(11, h, 11), own(0), 0, y, 0));
const ground = add(S, Bx(11, .04, 11), own(0x5b3d2a), 0, -.215, 0);

// coordenadas a-h / 1-8 sobre el marco
function label(txt, x, z) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#d8c8ae'; g.font = 'bold 40px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(txt, 32, 34);
  const tx = new T.CanvasTexture(c); tx.magFilter = T.NearestFilter;
  const p = new T.Mesh(new T.PlaneGeometry(.24, .24), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }));
  p.rotation.x = -PI / 2; p.position.set(x, -.015, z);
  S.add(p);
}
for (let i = 0; i < 8; i++) { label(FILES[i], i - 3.5, 4.15); label(String(i + 1), -4.15, 3.5 - i); }

// ---- decorado: piezas sueltas en el anillo entre el marco y el borde, lejos de las hogueras
const decor = new T.Group(); S.add(decor);
function ringSpot(min = 4.75, max = 5.3) {
  for (let k = 0; k < 30; k++) {
    const side = Math.floor(srnd(0, 4)), along = srnd(-5.2, 5.2), off = srnd(min, max);
    const x = side === 0 ? along : side === 1 ? off : side === 2 ? along : -off;
    const z = side === 0 ? off : side === 1 ? along : side === 2 ? -off : along;
    if (Math.hypot(Math.abs(x) - 4.85, Math.abs(z) - 4.85) > .75 || Math.sign(x) !== Math.sign(z)) return [x, z];
  }
  return [0, 5];
}
const D = {
  rock(col) { const [x, z] = ringSpot(), s = srnd(.15, .4); const o = add(decor, new T.DodecahedronGeometry(s, 0), m(col), x, -.2 + s * .5, z); o.rotation.set(srnd(0, 3), srnd(0, 3), 0); },
  tree(col) {
    const [x, z] = ringSpot(), g = grp(decor, x, -.2, z);
    add(g, Cy(.04, .08, 1.1, 6), m(col), 0, .55, 0);
    for (let b = 0; b < 4; b++) { const br = add(g, Cy(.015, .03, .5, 5), m(col), Math.cos(b * 1.7) * .12, .7 + b * .12, Math.sin(b * 1.7) * .12); br.rotation.set(srnd(-.9, .9), srnd(0, 6), srnd(.6, 1.1)); }
  },
  pine() {
    const [x, z] = ringSpot(), g = grp(decor, x, -.2, z), s = srnd(.8, 1.2);
    g.scale.setScalar(s);
    add(g, Cy(.04, .06, .3, 6), m(0x3a2a20), 0, .15, 0);
    [[.32, .4, .4], [.25, .35, .65], [.17, .3, .88]].forEach(([r, h, y]) => { add(g, Co(r, h, 7), m(0x1f3a2e), 0, y, 0); add(g, Co(r * .55, h * .45, 7), m(0xd8e2ee), 0, y + h * .3, 0); });
  },
  mound() { const [x, z] = ringSpot(), o = add(decor, Sp(srnd(.2, .35)), m(0xd2dce8), x, -.2, z); o.scale.y = .45; },
  pool() { const [x, z] = ringSpot(4.8, 5.1), r = srnd(.3, .5); const o = new T.Mesh(Cy(r, r, .02, 16), new T.MeshStandardMaterial({ color: 0x15302c, roughness: .12, metalness: .5 })); o.position.set(x, -.19, z); o.receiveShadow = true; decor.add(o); },
  reeds() { const [x, z] = ringSpot(), g = grp(decor, x, -.2, z); for (let i = 0; i < 6; i++) { const h = srnd(.25, .55); add(g, Co(.02, h, 4), m(i % 2 ? 0x5a6a2c : 0x7a7a3a), srnd(-.12, .12), h / 2, srnd(-.12, .12)); } },
  crack() { const [x, z] = ringSpot(4.75, 5.05), o = add(decor, Bx(srnd(.3, .7), .02, .05), m(0xff5a1f, 1.8), x, -.19, z); o.rotation.y = (Math.abs(x) > Math.abs(z) ? PI / 2 : 0) + srnd(-.5, .5); o.castShadow = false; },
  mesa() { const [x, z] = ringSpot(5, 5.3), g = grp(decor, x, -.2, z), c = m(0x9a4a2a), c2 = m(0xb86a3e); add(g, Bx(.55, .55, .45), c, 0, .27, 0); add(g, Bx(.45, .06, .38), c2, 0, .57, 0); add(g, Bx(.3, .3, .3), c, .08, .75, .02); g.rotation.y = srnd(0, 3); },
  cactus() { const [x, z] = ringSpot(), g = grp(decor, x, -.2, z), c = m(0x3e6a3a); add(g, Cy(.05, .06, .5, 7), c, 0, .25, 0); add(g, Cy(.03, .03, .18, 6), c, .08, .3, 0, 0, -1.2); add(g, Cy(.03, .03, .16, 6), c, .13, .4, 0); add(g, Cy(.03, .03, .14, 6), c, -.07, .38, 0, 0, 1.2); }
};

let BIOME = null;
function applyBiome(id) {
  const b = BIOMES[id] || BIOMES.ceniza;
  BIOME = id;
  hemi.color.setHex(b.hemi[0]); hemi.groundColor.setHex(b.hemi[1]); hemi.intensity = b.hemi[2];
  moon.color.setHex(b.moon[0]); moon.intensity = b.moon[1]; moon.position.set(b.moon[2], b.moon[3], b.moon[4]);
  S.fog.color.setHex(b.fog[0]); S.fog.near = b.fog[1]; S.fog.far = b.fog[2];
  postMat.uniforms.bgTop.value.setHex(b.sky[0]); postMat.uniforms.bgBot.value.setHex(b.sky[1]);
  document.body.style.background = 'radial-gradient(120% 90% at 50% 40%,#' + b.sky[0].toString(16).padStart(6, '0') + ',#' + b.sky[1].toString(16).padStart(6, '0') + ')';
  for (const t of tiles) { t.material.color.setHex(b.tiles[t.userData.light ? 0 : 1]); t.material.color.offsetHSL(0, 0, t.userData.j); }
  boardFrame.material.color.setHex(b.frame); ground.material.color.setHex(b.top);
  strata.forEach((s, i) => s.material.color.setHex(b.strata[i]));
  decor.clear();
  const d = b.decor;
  for (let i = 0; i < d.rocks[0]; i++) D.rock(d.rocks[1]);
  for (let i = 0; i < (d.trees || 0); i++) D.tree(d.treeCol);
  for (let i = 0; i < (d.pines || 0); i++) D.pine();
  for (let i = 0; i < (d.mounds || 0); i++) D.mound();
  for (let i = 0; i < (d.pools || 0); i++) D.pool();
  for (let i = 0; i < (d.reeds || 0); i++) D.reeds();
  for (let i = 0; i < (d.cracks || 0); i++) D.crack();
  for (let i = 0; i < (d.mesas || 0); i++) D.mesa();
  for (let i = 0; i < (d.cacti || 0); i++) D.cactus();
  setWeather(b.weather);
}

const fires = [];
function bonfire(x, z) {
  add(S, Cy(.25, .3, .25, 8), m(0x4a4048), x, -.08, z);
  const f = add(S, Co(.18, .5, 6), m(0xff8a3d, 1.1), x, .28, z); f.castShadow = false;
  const L = new T.PointLight(0xff8a3d, 3.2, 8, 2); L.position.set(x, .9, z); S.add(L);
  fires.push([L, 3.2, f]);
}
bonfire(-4.85, -4.85); bonfire(4.85, 4.85);

// Cantidad de luces fija: evita recompilar shaders cuando cae una torre.
const rookL = [0, 1, 2, 3].map(() => { const L = new T.PointLight(0xff8a3d, 0, 3.6, 2); S.add(L); return L; });
const flashL = new T.PointLight(0xffffff, 0, 5, 2); S.add(flashL);
const projL = new T.PointLight(0xffffff, 0, 3, 2); S.add(projL);
const focusL = new T.PointLight(0xffc89a, 0, 6, 1.6); S.add(focusL);
const proj = new T.Mesh(Sp(.07), new T.MeshBasicMaterial({ color: 0xffffff })); proj.visible = false; S.add(proj);

// marcadores
function mkPlane(col, op) {
  const p = new T.Mesh(new T.PlaneGeometry(.96, .96), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false }));
  p.rotation.x = -PI / 2; p.position.y = .006; p.visible = false; S.add(p);
  return p;
}
const MK = {
  last: [mkPlane(0xff8a3d, .26), mkPlane(0xff8a3d, .26)],
  sel: mkPlane(0xffc070, .55),
  check: mkPlane(0xff3b2a, .45),
  bad: mkPlane(0xff3b2a, .7),
  hint: [mkPlane(0x6ad0ff, .55), mkPlane(0x6ad0ff, .35)],
  dots: [...Array(28)].map(() => { const d = new T.Mesh(Cy(.13, .13, .02, 16), new T.MeshBasicMaterial({ color: 0xffa04d })); d.visible = false; S.add(d); return d; }),
  rings: [...Array(10)].map(() => { const d = new T.Mesh(new T.RingGeometry(.34, .44, 24), new T.MeshBasicMaterial({ color: 0xff3b2a, side: T.DoubleSide })); d.rotation.x = -PI / 2; d.visible = false; S.add(d); return d; })
};
function placeMk(o, sq, y = .006) { const [x, z] = sqPos(sq); o.position.set(x, y, z); o.visible = true; }
