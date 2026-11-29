// 60-rules — partida (chess.js), notación en español y resultado
const game = new Chess();
const SIDE = { w: 'A', b: 'B' };
const NAME = { w: 'Casa Ámbar', b: 'Casa Ceniza' };
const ES = san => san.replace(/[NBRQK]/g, c => ({ N: 'C', B: 'A', R: 'T', Q: 'D', K: 'R' })[c]);

function setHeaders() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  game.header('Event', 'chessBattle', 'Date', d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate()), 'White', NAME.w, 'Black', NAME.b);
}

// null si la partida sigue; si terminó, { txt, winner, res }
function outcome() {
  if (M.flag) { const w = M.flag === 'w' ? 'b' : 'w'; return { txt: 'Se agotó el tiempo de ' + NAME[M.flag], winner: w, res: w === 'w' ? '1-0' : '0-1' }; }
  if (game.in_checkmate()) { const w = game.turn() === 'w' ? 'b' : 'w'; return { txt: 'Jaque mate', winner: w, res: w === 'w' ? '1-0' : '0-1' }; }
  if (game.in_stalemate()) return { txt: 'Tablas por ahogado', res: '1/2-1/2' };
  if (game.in_threefold_repetition()) return { txt: 'Tablas por triple repetición', res: '1/2-1/2' };
  if (game.insufficient_material()) return { txt: 'Tablas por material insuficiente', res: '1/2-1/2' };
  if (game.in_draw()) return { txt: 'Tablas por la regla de 50 jugadas', res: '1/2-1/2' };
  return null;
}
