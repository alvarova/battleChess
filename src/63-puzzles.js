// 63-puzzles — problemas de mate. Cada posición está verificada con el motor (tools/engine-test.js --puzzles):
// tiene mate forzado en exactamente n jugadas. Se acepta cualquier jugada que mantenga el mate en las que quedan.
const PUZZLES = [
  { name: 'Pasillo', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', n: 1, tip: 'Sus propios lanceros le cierran la salida.' },
  { name: 'Escalera', fen: '6k1/8/6K1/8/8/8/8/R7 w - - 0 1', n: 1, tip: 'Tu rey ya cubre la séptima fila.' },
  { name: 'El pastor', fen: 'r1bqkbnr/ppp2ppp/2np4/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 4', n: 1, tip: 'f7 solo lo defiende el rey.' },
  { name: 'El loco', fen: 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', n: 1, tip: 'Jugás con Ceniza: la diagonal hacia e1 está abierta.' },
  { name: 'Mate árabe', fen: '7k/7p/5N2/8/8/8/8/6RK w - - 0 1', n: 1, tip: 'El caballo protege la casilla clave.' },
  { name: 'Mate ahogado', fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', n: 1, tip: 'El rey está encerrado por sus propias piezas.' },
  { name: 'Charreteras', fen: '3rkr2/8/8/8/8/1Q6/8/4K3 w - - 0 1', n: 1, tip: 'Las torres le tapan los costados.' },
  { name: 'Torres dobladas', fen: '2r3k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1', n: 2, tip: 'La primera torre se sacrifica, la segunda remata.' },
  { name: 'Contraataque', fen: '3r2k1/3r1ppp/8/8/8/8/5PPP/1R4K1 b - - 0 1', n: 2, tip: 'Jugás con Ceniza: la primera fila blanca es débil.' },
  { name: 'Rodillo', fen: '7k/8/8/8/8/8/R7/1R4K1 w - - 0 1', n: 2, tip: 'Una torre corta una fila, la otra da el mate.' },
  { name: 'Torre y rey', fen: '7k/8/5K2/8/8/8/8/R7 w - - 0 1', n: 2, tip: 'Primero acercá el rey.' },
  { name: 'Rey en el rincón', fen: 'k7/8/2K5/8/8/8/8/7R w - - 0 1', n: 2, tip: 'Quitale las casillas al rey antes de dar jaque.' },
  { name: 'Jugada tranquila', fen: '6k1/8/8/5K2/8/8/8/7Q w - - 0 1', n: 2, tip: 'No hace falta dar jaque en la primera jugada.' },
  { name: 'Philidor', fen: '1r5k/6pp/7N/3Q4/8/8/8/6K1 w - - 0 1', n: 2, tip: 'Sacrificá la dama para encerrar al rey.' },
  { name: 'Mate de Légal', fen: 'r2qkbnr/ppp2ppp/2np4/4N3/2B1P3/2N5/PPPP1PPP/R1BbK2R w KQkq - 0 6', n: 2, tip: 'Olvidate de la dama perdida: f7 es el punto débil.' },
  { name: 'Rey y torre', fen: '6k1/8/8/6K1/8/8/8/R7 w - - 0 1', n: 3, tip: 'Rey en oposición y la torre al final.' },
  { name: 'Fila final', fen: '6k1/5p1p/6p1/8/8/8/1Q3PPP/5RK1 w - - 0 1', n: 3, tip: 'Llevá la torre a una columna abierta.' }
];

const pzSolved = () => store.get('puzzles', []);
const pzMateCache = new Map();
function puzzleMates() {
  const key = game.fen() + '|' + M.pz.left;
  if (pzMateCache.has(key)) return Promise.resolve(pzMateCache.get(key));
  return aiAsk(Object.assign({ type: 'mates', n: M.pz.left, time: 8000 }, aiPosition())).then(r => { pzMateCache.set(key, r.moves); return r.moves; });
}

function startPuzzle(i) {
  i = clamp(i, 0, PUZZLES.length - 1);
  const p = PUZZLES[i];
  request(async () => {
    newGame({ mode: 'puzzle', fen: p.fen, human: p.fen.split(' ')[1], tc: null, biome: BIOME, pz: { i, left: p.n, errors: 0, hints: 0 } });
    game.header('Event', 'chessBattle · problema ' + (i + 1));
  });
}
const nextPuzzle = () => { const s = pzSolved(); let i = M.pz ? M.pz.i + 1 : 0; for (let k = 0; k < PUZZLES.length; k++) { const j = (i + k) % PUZZLES.length; if (!s.includes(j)) { i = j; break; } } startPuzzle(i % PUZZLES.length); };

// valida la jugada del jugador contra el motor antes de ejecutarla
async function puzzleTry(mv) {
  M.busy = true;
  const list = await puzzleMates();
  M.busy = false;
  const u = mv.from + mv.to + (mv.promotion || '');
  if (list.includes(u) || list.includes(u.slice(0, 4)) && !mv.promotion) { humanMove(mv); return true; }
  M.pz.errors++;
  SFX.deselect();
  UI.setStatus('Esa no es', M.pz.errors > 1 ? 'Probá con H para ver una pista' : 'Buscá el mate en ' + M.pz.left);
  UI.flashSq(mv.to);
  return false;
}

function puzzleDone(oc) {
  const ok = oc.winner && oc.winner === M.human && oc.txt === 'Jaque mate';
  if (ok) {
    const s = pzSolved(); if (!s.includes(M.pz.i)) { s.push(M.pz.i); store.set('puzzles', s); }
    SFX.end(true);
  } else SFX.end(false);
  M.pz.ok = ok;
}
