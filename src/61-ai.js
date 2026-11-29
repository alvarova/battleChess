// 61-ai — IA provisoria (fase 1): codiciosa a 2 medias jugadas.
// En la fase 4 se reemplaza por alfa-beta en un Web Worker con niveles.
const VAL = { p: 1, n: 3, b: 3.2, r: 5, q: 9, k: 0 };

function pickMove() {
  const ms = game.moves({ verbose: true });
  let best = null, bs = -1e9;
  for (const mv of ms) {
    game.move(mv);
    let sc = Math.random() * .5;
    if (game.in_checkmate()) sc += 1000;
    else if (game.in_check()) sc += .3;
    if (mv.captured) sc += VAL[mv.captured] * 1.2;
    if (mv.promotion) sc += 8;
    let worst = 0;
    if (!game.game_over()) for (const r of game.moves({ verbose: true })) if (r.captured) worst = Math.max(worst, VAL[r.captured]);
    sc -= worst * .9;
    if (game.in_draw()) sc -= 2;
    game.undo();
    if (sc > bs) { bs = sc; best = mv; }
  }
  return best;
}
