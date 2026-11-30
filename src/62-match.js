// 62-match — modos, turnos, reloj, IA, problemas, deshacer y orquestación de animaciones
// mode: 'watch' (IA vs IA), 'ai' (humano vs IA), 'local' (dos jugadores), 'puzzle' (problemas de mate)
const M = {
  mode: 'watch', human: 'w', level: 3, busy: false, thinking: false, pending: null, over: null, flag: null,
  tc: null, clk: { w: 0, b: 0 }, last: null, startFen: null, gen: 0, pz: null, hint: null
};
const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const parseTc = v => { if (!v || v === '0') return null; const [b, i] = v.split('+').map(Number); return { base: b, inc: i || 0, key: v }; };
const isHumanTurn = () => !M.over && (M.mode === 'local' || ((M.mode === 'ai' || M.mode === 'puzzle') && game.turn() === M.human));

function rebuild() {
  clearPieces();
  const b = game.board();
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const c = b[r][f]; if (c) spawn(c.type, SIDE[c.color], FILES[f] + (8 - r)); }
  const h = game.history({ verbose: true });
  M.last = h.length ? h[h.length - 1] : null;
  UI.refresh();
}

// territorio: el pedido, el de la configuración, o uno distinto al actual al azar
function pickBiome(o) {
  const want = o.biome || (!BIOME && QS.get('biome')) || (cfg.biome !== 'rand' && o.mode !== 'watch' ? cfg.biome : null);
  if (want && BIOMES[want]) return want;
  const opts = BIOME_IDS.filter(b => b !== BIOME);
  return opts[Math.floor(Math.random() * opts.length)];
}

function newGame(o = {}) {
  M.gen++;
  if (o.fen) game.load(o.fen); else game.reset();
  M.startFen = game.fen();
  setHeaders();
  if (o.fen) { game.header('SetUp', '1', 'FEN', o.fen); }
  const bio = pickBiome(o);
  if (bio !== BIOME) applyBiome(bio);
  game.header('Site', BIOMES[bio].name);
  if (o.mode) M.mode = o.mode;
  if (o.human) M.human = o.human;
  if (o.level) M.level = o.level;
  M.pz = o.pz || null;
  M.tc = M.mode === 'watch' || M.mode === 'puzzle' ? null : (o.tc !== undefined ? o.tc : M.tc);
  M.clk = { w: M.tc ? M.tc.base * 1000 : 0, b: M.tc ? M.tc.base * 1000 : 0 };
  M.over = null; M.flag = null; M.hint = null;
  CAM.steps = (M.mode === 'ai' || M.mode === 'puzzle') && M.human === 'b' ? 2 : 0;
  rebuild(); save();
}

function save() { if (M.mode !== 'watch' && M.mode !== 'puzzle') store.set('save', { pgn: game.pgn(), mode: M.mode, human: M.human, level: M.level, biome: BIOME }); }

async function animateMove(res) {
  M.last = res; M.hint = null;
  const P = board[res.from];
  let vsq = res.to;
  if (res.flags.includes('e')) vsq = res.to[0] + res.from[1];
  const V = res.captured ? board[vsq] : null;
  UI.onMoveStart(res);
  if (UI.classic || !P) { SFX.move(); if (res.captured) SFX.thud(); rebuild(); if (game.in_check()) SFX.check(); return; } // vista 2D: sin escenas
  const jobs = [V ? capture(P, V, res.to) : quiet(P, res.to)];
  if (res.flags.includes('k') || res.flags.includes('q')) { // enroque: la torre acompaña
    const rk = res.color === 'w' ? '1' : '8', rf = res.flags.includes('k') ? ['h', 'f'] : ['a', 'd'], RP = board[rf[0] + rk];
    if (RP) { delete board[rf[0] + rk]; board[rf[1] + rk] = RP; RP.g.userData.sq = rf[1] + rk; jobs.push(wait(.2).then(() => quiet(RP, rf[1] + rk))); }
  }
  delete board[res.from]; if (V) delete board[vsq];
  board[res.to] = P; P.g.userData.sq = res.to;
  try { await Promise.all(jobs); } finally { Tw.skip = false; }
  if (res.promotion) {
    despawn(P);
    const Q = spawn(res.promotion, P.side, res.to), p = chest(Q);
    flash(p, 0xffe2a0, 4); burst(p, 0xffe2a0, 40, 1, 2, 2, .9); SFX.promote();
  }
  if (game.in_check() && !game.in_checkmate()) SFX.check();
  UI.refresh();
}

async function playMove(mv) {
  const res = game.move({ from: mv.from, to: mv.to, promotion: mv.promotion || 'q' });
  if (!res) return;
  if (M.tc && game.history().length > 2) M.clk[res.color] += M.tc.inc * 1000;
  if (M.mode === 'puzzle' && res.color === M.human) M.pz.left--;
  save();
  await animateMove(res);
}

function humanMove(mv) {
  if (M.busy) return;
  M.busy = true;
  playMove(mv).then(() => { M.busy = false; next(); });
}

// configuración de búsqueda según el modo; con reloj, la IA no gasta más de ~1/30 de su tiempo
function aiConfig() {
  if (M.mode === 'watch') return AI_WATCH;
  if (M.mode === 'puzzle') return { time: 500, depth: 64, noise: 0 };
  const c = Object.assign({}, AI_LEVELS[M.level]);
  if (M.tc) c.time = Math.max(120, Math.min(c.time, M.clk[game.turn()] / 30));
  return c;
}

async function next() {
  if (M.busy) return;
  if (M.pending) { const f = M.pending; M.pending = null; M.busy = true; try { await f(); } finally { M.busy = false; } return next(); }
  if (!M.over) {
    const oc = outcome();
    if (oc) {
      M.over = oc; game.header('Result', oc.res); save();
      if (M.mode === 'puzzle') puzzleDone(oc);
      else if (!oc.winner) SFX.draw(); else SFX.end(M.mode !== 'ai' || oc.winner === M.human);
      UI.gameOver(oc);
    }
  }
  if (M.over) {
    if (M.mode === 'watch') { M.busy = true; await wait(4); M.busy = false; if (M.mode === 'watch' && M.over) newGame({ mode: 'watch', biome: null }); return next(); }
    return;
  }
  if (M.mode === 'watch' && game.history().length >= 200) { newGame({ mode: 'watch' }); return next(); }
  if (M.mode === 'watch' || ((M.mode === 'ai' || M.mode === 'puzzle') && game.turn() !== M.human)) {
    M.busy = true;
    const gen = M.gen;
    await wait(M.mode === 'watch' ? .2 : .3);
    if (M.pending || M.over || isHumanTurn() || gen !== M.gen) { M.busy = false; return next(); }
    M.thinking = true; UI.refresh();
    const mv = await aiMove(aiConfig());
    M.thinking = false;
    if (mv && gen === M.gen && !M.pending && !M.over) await playMove(mv);
    M.busy = false;
    return next();
  }
  UI.refresh();
}

function request(f) { M.pending = f; UI.clearSel(); next(); }

function undo() {
  if (M.busy || M.mode === 'watch' || M.mode === 'puzzle' || !game.history().length) return;
  M.gen++;
  game.undo();
  if (M.mode === 'ai' && game.turn() !== M.human && game.history().length) game.undo();
  M.over = null; M.flag = null; M.hint = null; game.header('Result', '*');
  rebuild(); save(); next();
}

function takeCommand() { // C: tomar o ceder el mando
  if (M.mode === 'puzzle') return;
  if (M.mode === 'watch') { M.mode = 'ai'; M.human = game.turn(); M.tc = null; CAM.steps = M.human === 'b' ? 2 : 0; }
  else M.mode = 'watch';
  M.gen++; M.hint = null;
  UI.refresh(); next();
}

function tickClock(raw) {
  if (!M.tc || M.mode === 'watch' || M.over || (M.busy && !M.thinking) || game.history().length < 2) return;
  const t = game.turn();
  M.clk[t] -= raw * 1000;
  if (M.clk[t] <= 0) { M.clk[t] = 0; M.flag = t; if (!M.busy) next(); }
}

// pista: la mejor jugada según el motor (en problemas, la casilla de la pieza que da el mate)
async function hint() {
  if (!isHumanTurn() || M.busy || M.hint === 'busy') return;
  M.hint = 'busy'; UI.setStatus('Pensando una pista…', '');
  const gen = M.gen;
  if (M.mode === 'puzzle') {
    const list = await puzzleMates();
    if (gen !== M.gen) return;
    M.pz.hints++;
    M.hint = list.length ? { from: list[0].slice(0, 2), tip: PUZZLES[M.pz.i].tip } : null;
  } else {
    const mv = await aiMove(AI_HINT);
    if (gen !== M.gen) return;
    M.hint = mv ? { from: mv.from, to: mv.to, san: game.moves({ verbose: true }).find(x => x.from === mv.from && x.to === mv.to)?.san } : null;
  }
  UI.refresh();
}

async function arena(t) {
  const AR = { p: ['e4', 'Lancero'], n: ['c3', 'Caballo'], b: ['a2', 'Monje'], r: ['d1', 'Torre'], q: ['h1', 'Dama'], k: ['e4', 'Rey'] };
  clearPieces(); UI.hideMarks();
  UI.setStatus('Arena de ataques', AR[t][1] + ' contra lancero');
  const A = spawn(t, 'A', AR[t][0]), V = spawn('p', 'B', 'd5');
  const st = CAM.steps; CAM.steps = 0;
  await wait(.6);
  try { await capture(A, V, 'd5', 2.6); } finally { Tw.skip = false; }
  await wait(1.2);
  CAM.steps = st;
  rebuild();
}
