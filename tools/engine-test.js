// Pruebas del motor en Node: perft (conteo exacto de jugadas legales) y hallazgo de mates.
// Uso: node tools/engine-test.js [--quick]
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'src', '61-ai.js'), 'utf8');
const body = src.slice(src.indexOf('// ENGINE-START'), src.indexOf('// ENGINE-END'));
const engineMain = new Function(body + '\nreturn engineMain;')();

function run(msg) {
  return new Promise(res => { const host = { postMessage: res }; engineMain(host); host.onmessage({ data: msg }); });
}
const quick = process.argv.includes('--quick');
const PERFT = [
  ['inicial', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', [20, 400, 8902, 197281]],
  ['kiwipete', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]],
  ['pos3', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
  ['pos4', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
  ['pos5', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]]
];
const MATES = [
  ['mate en 1 pasillo', '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'd1d8'],
  ['mate ahogado (Nf7)', '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', 'g5f7'],
  ['mate en 2 (Philidor)', '1r5k/6pp/7N/3Q4/8/8/8/6K1 w - - 0 1', null]
];

(async () => {
  let fail = 0;
  for (const [name, fen, counts] of PERFT) {
    for (let d = 1; d <= (quick ? Math.min(3, counts.length) : counts.length); d++) {
      const t0 = Date.now(), r = await run({ type: 'perft', fen, depth: d });
      const ok = r.count === counts[d - 1];
      if (!ok) fail++;
      console.log(`${ok ? 'ok ' : 'MAL'} perft ${name} d${d}: ${r.count} (esperado ${counts[d - 1]}) ${Date.now() - t0}ms`);
    }
  }
  for (const [name, fen, want] of MATES) {
    const r = await run({ type: 'go', fen, time: 2000 });
    const ok = !want || r.move === want;
    if (!ok) fail++;
    console.log(`${ok ? 'ok ' : 'MAL'} ${name}: ${r.move} prof ${r.depth} eval ${r.score} nodos ${r.nodes}`);
  }
  // problemas de mate del juego: cada uno debe tener mate forzado en exactamente n (y no antes)
  const pzSrc = fs.readFileSync(path.join(__dirname, '..', 'src', '63-puzzles.js'), 'utf8');
  const PUZZLES = new Function(pzSrc + '\nreturn PUZZLES;')();
  for (const [i, p] of PUZZLES.entries()) {
    let found = 0, sol = [];
    for (let n = 1; n <= p.n; n++) { const r = await run({ type: 'mates', fen: p.fen, n, time: 20000 }); if (r.moves.length) { found = n; sol = r.moves; break; } }
    const ok = found === p.n;
    if (!ok) fail++;
    console.log(`${ok ? 'ok ' : 'MAL'} problema ${i + 1} ${p.name}: mate en ${found || '>' + p.n} (declarado ${p.n}) · ${sol.join(', ')}`);
  }
  const t0 = Date.now(), r = await run({ type: 'go', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', time: 1500 });
  console.log(`apertura 1.5 s: ${r.move} prof ${r.depth} nodos ${r.nodes} (${Math.round(r.nodes / ((Date.now() - t0) / 1000))} n/s)`);
  console.log(fail ? `${fail} FALLAS` : 'Todo bien');
  process.exit(fail ? 1 : 0);
})();
