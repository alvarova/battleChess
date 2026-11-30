// 51-cast — casas, escalas y alta/baja de piezas
const H = {
  A: { name: 'Casa Ámbar', cloth: 0xc1442a, metal: 0xc9a45c, stone: 0xb8a48a, horse: 0x7a5236, fire: 0xff8a3d, ring: 0x8a2f1e, dir: PI },
  B: { name: 'Casa Ceniza', cloth: 0x3f6c96, metal: 0x9aa6b2, stone: 0x5b5f66, horse: 0x8d8f94, fire: 0x7fb4ff, ring: 0x2b4c6e, dir: 0 }
};
const SCL = { p: 1, n: 1, b: 1.05, r: 1, q: 1.1, k: 1.22 };
const root = new T.Group(); S.add(root);
const pieces = new Set();
let board = {}; // casilla → pieza visual

function spawn(t, side, sq) {
  const f = H[side], g = new T.Group();
  g.rotation.order = 'YXZ'; // giro de facing primero, luego inclinación local
  const rig = t === 'n' ? horse(g, f) : t === 'r' ? tower(g, f) : humanoid(g, f, t);
  g.scale.setScalar(SCL[t]);
  const ring = add(g, Cy(.36, .38, .04, 20), m(f.ring, .08), 0, .02, 0);
  ring.scale.setScalar(1 / SCL[t]);
  g.rotation.y = f.dir;
  const [x, z] = sqPos(sq);
  g.position.set(x, 0, z);
  g.userData.sq = sq;
  root.add(g);
  const P = { g, t, side, rig, face: f.dir, ph: Math.random() * 10, act: false, stepN: 0 };
  pieces.add(P); board[sq] = P;
  return P;
}
function despawn(P) { root.remove(P.g); pieces.delete(P); }
function clearPieces() { for (const P of pieces) root.remove(P.g); pieces.clear(); board = {}; }
