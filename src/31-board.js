// 31-board — diorama, casillas, coordenadas, hogueras, pool de luces y marcadores
const tiles = [];
for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
  const c = new T.Color((i + j) % 2 ? 0x8f7b66 : 0x352a23);
  c.offsetHSL(0, 0, (rng() - .5) * .04);
  const t = new T.Mesh(Bx(.98, .18, .98), new T.MeshStandardMaterial({ color: c, roughness: .95, flatShading: true }));
  t.position.set(i - 3.5, -.09, 3.5 - j);
  t.receiveShadow = true;
  t.userData.sq = FILES[i] + (j + 1);
  S.add(t); tiles.push(t);
}
add(S, Bx(8.6, .22, 8.6), m(0x2a221d), 0, -.13, 0);
[[.5, -.45, 0x5a3b28], [.35, -.87, 0x7d6f63], [.55, -1.32, 0x3b2b22], [.25, -1.72, 0x8a7a6a]].forEach(([h, y, c]) => add(S, Bx(11, h, 11), m(c), 0, y, 0));
add(S, Bx(11, .04, 11), m(0x5b3d2a), 0, -.215, 0);

// coordenadas a-h / 1-8 sobre el marco
function label(txt, x, z) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#c9b79c'; g.font = 'bold 40px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(txt, 32, 34);
  const tx = new T.CanvasTexture(c); tx.magFilter = T.NearestFilter;
  const p = new T.Mesh(new T.PlaneGeometry(.24, .24), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }));
  p.rotation.x = -PI / 2; p.position.set(x, -.015, z);
  S.add(p);
}
for (let i = 0; i < 8; i++) { label(FILES[i], i - 3.5, 4.15); label(String(i + 1), -4.15, 3.5 - i); }

// decorado con semilla
for (let k = 0; k < 14; k++) {
  const a = rng() * 6.28, r = srnd(4.9, 5.3), s = srnd(.15, .4);
  const o = add(S, new T.DodecahedronGeometry(s, 0), m(0x6b6470), clamp(Math.cos(a) * r, -5.2, 5.2), -.2 + s * .5, clamp(Math.sin(a) * r, -5.2, 5.2));
  o.rotation.set(srnd(0, 3), srnd(0, 3), 0);
}
function tree(x, z) {
  const g = grp(S, x, -.2, z);
  add(g, Cy(.04, .08, 1.1, 6), m(0x3a2a20), 0, .55, 0);
  for (let b = 0; b < 4; b++) {
    const br = add(g, Cy(.015, .03, .5, 5), m(0x3a2a20), Math.cos(b * 1.7) * .12, .7 + b * .12, Math.sin(b * 1.7) * .12);
    br.rotation.set(srnd(-.9, .9), srnd(0, 6), srnd(.6, 1.1));
  }
}
tree(-4.9, 4.6); tree(4.7, -4.9); tree(4.9, 4.3);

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
  dots: [...Array(28)].map(() => { const d = new T.Mesh(Cy(.13, .13, .02, 16), new T.MeshBasicMaterial({ color: 0xffa04d })); d.visible = false; S.add(d); return d; }),
  rings: [...Array(10)].map(() => { const d = new T.Mesh(new T.RingGeometry(.34, .44, 24), new T.MeshBasicMaterial({ color: 0xff3b2a, side: T.DoubleSide })); d.rotation.x = -PI / 2; d.visible = false; S.add(d); return d; })
};
function placeMk(o, sq, y = .006) { const [x, z] = sqPos(sq); o.position.set(x, y, z); o.visible = true; }
