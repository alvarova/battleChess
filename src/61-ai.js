// 61-ai — motor de ajedrez propio (0x88 + alfa-beta) que corre en un Web Worker creado desde blob:.
// El motor es una sola función autocontenida (engineMain) para poder serializarla al worker,
// correrla en el hilo principal si el navegador no permite workers, y probarla en Node (tools/engine-test.js).

// ENGINE-START
function engineMain(host) {
  'use strict';
  const PV = [0, 100, 320, 330, 500, 900, 0];
  const PH = [0, 0, 1, 1, 2, 4, 0];
  // tablas posicionales (Michniewski), vista de las blancas, fila 0 = octava
  const PST = [null,
    [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
    [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
    [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
    [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
    [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
    [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20]];
  const KEG = [-50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30, -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50];
  const NDIR = [-33, -31, -18, -14, 14, 18, 31, 33], BDIR = [-17, -15, 15, 17], RDIR = [-16, -1, 1, 16], QDIR = [-17, -15, 15, 17, -16, -1, 1, 16];
  const CM = new Uint8Array(128).fill(15);
  CM[116] = 12; CM[119] = 14; CM[112] = 13; CM[4] = 3; CM[7] = 11; CM[0] = 7;
  const INF = 1e9, MATE = 100000;

  const board = new Int8Array(128); // 0 vacío; tipo 1..6 (P N B R Q K), +8 si es negra
  const kingSq = [0, 0];
  let side = 0, castle = 0, ep = -1, half = 0, hash = 0;
  const stack = [], hashHist = [];

  let seed = 0x2545F491;
  const r32 = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed >>> 0; };
  const ZP = new Uint32Array(16 * 128).map(r32), ZS = r32(), ZC = new Uint32Array(16).map(r32), ZE = new Uint32Array(128).map(r32);

  const sqOf = s => (8 - +s[1]) * 16 + (s.charCodeAt(0) - 97);
  const nameOf = sq => String.fromCharCode(97 + (sq & 7)) + (8 - (sq >> 4));

  function computeHash() {
    let h = 0;
    for (let sq = 0; sq < 128; sq++) { if (sq & 0x88) { sq += 7; continue; } if (board[sq]) h ^= ZP[board[sq] * 128 + sq]; }
    if (side) h ^= ZS;
    h ^= ZC[castle]; if (ep >= 0) h ^= ZE[ep];
    return h >>> 0;
  }
  function loadFen(fen) {
    board.fill(0); stack.length = 0;
    const [pos, s, c, e, h] = fen.trim().split(/\s+/);
    let r = 0, f = 0;
    for (const ch of pos) {
      if (ch === '/') { r++; f = 0; continue; }
      if (ch >= '1' && ch <= '8') { f += +ch; continue; }
      const lo = ch.toLowerCase(), t = 'pnbrqk'.indexOf(lo) + 1, black = ch === lo;
      const sq = r * 16 + f;
      board[sq] = t | (black ? 8 : 0);
      if (t === 6) kingSq[black ? 1 : 0] = sq;
      f++;
    }
    side = s === 'b' ? 1 : 0;
    castle = 0;
    if (c && c.includes('K')) castle |= 1; if (c && c.includes('Q')) castle |= 2;
    if (c && c.includes('k')) castle |= 4; if (c && c.includes('q')) castle |= 8;
    ep = e && e !== '-' ? sqOf(e) : -1;
    half = +h || 0;
    hash = computeHash();
    hashHist.length = 0; hashHist.push(hash);
  }

  function attacked(sq, by) {
    if (by === 0) { let s = sq + 15; if (!(s & 0x88) && board[s] === 1) return true; s = sq + 17; if (!(s & 0x88) && board[s] === 1) return true; }
    else { let s = sq - 15; if (!(s & 0x88) && board[s] === 9) return true; s = sq - 17; if (!(s & 0x88) && board[s] === 9) return true; }
    const o = by << 3, kn = 2 | o, bi = 3 | o, ro = 4 | o, qu = 5 | o, ki = 6 | o;
    for (let i = 0; i < 8; i++) { const s = sq + NDIR[i]; if (!(s & 0x88) && board[s] === kn) return true; }
    for (let i = 0; i < 8; i++) { const s = sq + QDIR[i]; if (!(s & 0x88) && board[s] === ki) return true; }
    for (let i = 0; i < 4; i++) { const d = BDIR[i]; let s = sq + d; while (!(s & 0x88)) { const p = board[s]; if (p) { if (p === bi || p === qu) return true; break; } s += d; } }
    for (let i = 0; i < 4; i++) { const d = RDIR[i]; let s = sq + d; while (!(s & 0x88)) { const p = board[s]; if (p) { if (p === ro || p === qu) return true; break; } s += d; } }
    return false;
  }
  const inCheck = () => attacked(kingSq[side], side ^ 1);

  // jugada: { f, t, pc, cap, pr, fl } fl: 1 al paso, 2 enroque, 4 doble paso
  function addPawn(ms, f, t, cap, promoR) {
    const p = board[f];
    if ((t >> 4) === promoR) for (const pr of [5, 4, 3, 2]) ms.push({ f, t, pc: p, cap, pr: pr | (p & 8), fl: 0, sc: 0 });
    else ms.push({ f, t, pc: p, cap, pr: 0, fl: 0, sc: 0 });
  }
  function gen(capsOnly) {
    const ms = [], us = side, them = us ^ 1;
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = board[sq];
      if (!p || (p >> 3) !== us) continue;
      const t = p & 7;
      if (t === 1) {
        const dir = us ? 16 : -16, startR = us ? 1 : 6, promoR = us ? 7 : 0, one = sq + dir;
        if (!(one & 0x88) && !board[one]) {
          if (!capsOnly || (one >> 4) === promoR) addPawn(ms, sq, one, 0, promoR);
          if (!capsOnly && (sq >> 4) === startR && !board[one + dir]) ms.push({ f: sq, t: one + dir, pc: p, cap: 0, pr: 0, fl: 4, sc: 0 });
        }
        for (const d of [dir - 1, dir + 1]) {
          const s = sq + d;
          if (s & 0x88) continue;
          const q = board[s];
          if (q && (q >> 3) === them) addPawn(ms, sq, s, q, promoR);
          else if (s === ep) ms.push({ f: sq, t: s, pc: p, cap: them ? 9 : 1, pr: 0, fl: 1, sc: 0 });
        }
      } else if (t === 2 || t === 6) {
        const dirs = t === 2 ? NDIR : QDIR;
        for (let i = 0; i < 8; i++) {
          const s = sq + dirs[i];
          if (s & 0x88) continue;
          const q = board[s];
          if (!q) { if (!capsOnly) ms.push({ f: sq, t: s, pc: p, cap: 0, pr: 0, fl: 0, sc: 0 }); }
          else if ((q >> 3) === them) ms.push({ f: sq, t: s, pc: p, cap: q, pr: 0, fl: 0, sc: 0 });
        }
        if (t === 6 && !capsOnly) {
          if (us === 0 && sq === 116) {
            if ((castle & 1) && !board[117] && !board[118] && board[119] === 4 && !attacked(116, 1) && !attacked(117, 1) && !attacked(118, 1)) ms.push({ f: 116, t: 118, pc: p, cap: 0, pr: 0, fl: 2, sc: 0 });
            if ((castle & 2) && !board[115] && !board[114] && !board[113] && board[112] === 4 && !attacked(116, 1) && !attacked(115, 1) && !attacked(114, 1)) ms.push({ f: 116, t: 114, pc: p, cap: 0, pr: 0, fl: 2, sc: 0 });
          } else if (us === 1 && sq === 4) {
            if ((castle & 4) && !board[5] && !board[6] && board[7] === 12 && !attacked(4, 0) && !attacked(5, 0) && !attacked(6, 0)) ms.push({ f: 4, t: 6, pc: p, cap: 0, pr: 0, fl: 2, sc: 0 });
            if ((castle & 8) && !board[3] && !board[2] && !board[1] && board[0] === 12 && !attacked(4, 0) && !attacked(3, 0) && !attacked(2, 0)) ms.push({ f: 4, t: 2, pc: p, cap: 0, pr: 0, fl: 2, sc: 0 });
          }
        }
      } else {
        const dirs = t === 3 ? BDIR : t === 4 ? RDIR : QDIR;
        for (let i = 0; i < dirs.length; i++) {
          const d = dirs[i]; let s = sq + d;
          while (!(s & 0x88)) {
            const q = board[s];
            if (!q) { if (!capsOnly) ms.push({ f: sq, t: s, pc: p, cap: 0, pr: 0, fl: 0, sc: 0 }); }
            else { if ((q >> 3) === them) ms.push({ f: sq, t: s, pc: p, cap: q, pr: 0, fl: 0, sc: 0 }); break; }
            s += d;
          }
        }
      }
    }
    return ms;
  }
  function rookCastle(t) { return t === 118 ? [119, 117] : t === 114 ? [112, 115] : t === 6 ? [7, 5] : [0, 3]; }
  function make(m) {
    stack.push({ m, castle, ep, half, hash });
    const us = side;
    let h = hash ^ ZC[castle]; if (ep >= 0) h ^= ZE[ep];
    board[m.f] = 0; h ^= ZP[m.pc * 128 + m.f];
    if (m.cap) {
      if (m.fl & 1) { const cs = m.t + (us ? -16 : 16); board[cs] = 0; h ^= ZP[m.cap * 128 + cs]; }
      else h ^= ZP[m.cap * 128 + m.t];
    }
    const np = m.pr || m.pc; board[m.t] = np; h ^= ZP[np * 128 + m.t];
    if ((m.pc & 7) === 6) {
      kingSq[us] = m.t;
      if (m.fl & 2) { const [rf, rt] = rookCastle(m.t), rp = board[rf]; board[rf] = 0; board[rt] = rp; h ^= ZP[rp * 128 + rf] ^ ZP[rp * 128 + rt]; }
    }
    castle &= CM[m.f] & CM[m.t];
    ep = (m.fl & 4) ? m.f + (us ? 16 : -16) : -1;
    half = (m.cap || (m.pc & 7) === 1) ? 0 : half + 1;
    h ^= ZC[castle]; if (ep >= 0) h ^= ZE[ep];
    side ^= 1; h ^= ZS;
    hash = h >>> 0;
  }
  function unmake() {
    const st = stack.pop(), m = st.m;
    side ^= 1;
    const us = side;
    board[m.t] = 0; board[m.f] = m.pc;
    if (m.cap) { if (m.fl & 1) board[m.t + (us ? -16 : 16)] = m.cap; else board[m.t] = m.cap; }
    if ((m.pc & 7) === 6) { kingSq[us] = m.f; if (m.fl & 2) { const [rf, rt] = rookCastle(m.t); board[rf] = board[rt]; board[rt] = 0; } }
    castle = st.castle; ep = st.ep; half = st.half; hash = st.hash;
  }
  function legalMoves() { const out = []; for (const m of gen(false)) { make(m); if (!attacked(kingSq[side ^ 1], side)) out.push(m); unmake(); } return out; }
  const uci = m => nameOf(m.f) + nameOf(m.t) + (m.pr ? 'nbrq'[(m.pr & 7) - 2] : '');
  function playUci(u) {
    const m = legalMoves().find(x => uci(x) === u || (uci(x).slice(0, 4) === u && !x.pr));
    if (!m) return false;
    make(m); hashHist.push(hash); return true;
  }

  function evaluate() {
    let s = 0, phase = 0, mat = 0;
    const k = [0, 0];
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = board[sq];
      if (!p) continue;
      const t = p & 7, c = p >> 3, r = sq >> 4, f = sq & 7, i = (c ? 7 - r : r) * 8 + f;
      phase += PH[t];
      if (t === 6) { k[c] = i; continue; }
      const v = PV[t] + PST[t][i];
      if (c) { s -= v; mat -= PV[t]; } else { s += v; mat += PV[t]; }
    }
    const ph = Math.min(phase, 24) / 24;
    s += (PST[6][k[0]] * ph + KEG[k[0]] * (1 - ph)) - (PST[6][k[1]] * ph + KEG[k[1]] * (1 - ph));
    // final ganado: empujar al rey rival al borde y acercar el propio
    if (ph < .35 && Math.abs(mat) >= 300) {
      const lose = mat > 0 ? 1 : 0, ls = kingSq[lose], ws = kingSq[lose ^ 1];
      const lr = ls >> 4, lf = ls & 7, wr = ws >> 4, wf = ws & 7;
      const cd = Math.max(3 - lf, lf - 4) + Math.max(3 - lr, lr - 4), kd = Math.abs(lr - wr) + Math.abs(lf - wf);
      const b = 12 * cd + 5 * (14 - kd);
      s += mat > 0 ? b : -b;
    }
    return side ? -s : s;
  }

  // búsqueda
  let nodes = 0, stopT = 0, stopped = false;
  const TT = new Map(), killers = [], histH = new Int32Array(16 * 128);
  const tick = () => { if ((++nodes & 2047) === 0 && Date.now() > stopT) stopped = true; };
  function scoreMoves(ms, ttm, ply) {
    const k = killers[ply] || [];
    for (const m of ms) {
      if (ttm && m.f === ttm.f && m.t === ttm.t && m.pr === ttm.pr) m.sc = 1e7;
      else if (m.cap) m.sc = 1e6 + PV[m.cap & 7] * 10 - PV[m.pc & 7] / 10;
      else if (m.pr) m.sc = 9e5;
      else if (k[0] && k[0].f === m.f && k[0].t === m.t) m.sc = 8e5;
      else if (k[1] && k[1].f === m.f && k[1].t === m.t) m.sc = 7e5;
      else m.sc = histH[m.pc * 128 + m.t];
    }
    return ms.sort((a, b) => b.sc - a.sc);
  }
  function qs(alpha, beta, ply) {
    tick(); if (stopped) return 0;
    const stand = evaluate();
    if (stand >= beta) return beta;
    if (stand > alpha) alpha = stand;
    if (ply > 40) return alpha;
    const ms = scoreMoves(gen(true), null, ply);
    for (const m of ms) {
      make(m);
      if (attacked(kingSq[side ^ 1], side)) { unmake(); continue; }
      const sc = -qs(-beta, -alpha, ply + 1);
      unmake();
      if (stopped) return 0;
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }
  const toTT = (s, ply) => s > MATE - 1000 ? s + ply : s < -MATE + 1000 ? s - ply : s;
  const fromTT = (s, ply) => s > MATE - 1000 ? s - ply : s < -MATE + 1000 ? s + ply : s;
  function search(depth, alpha, beta, ply) {
    if (ply > 0) {
      if (half >= 100) return 0;
      for (let i = hashHist.length - 3, lim = hashHist.length - 1 - half; i >= 0 && i >= lim; i -= 2) if (hashHist[i] === hash) return 0;
    }
    const chk = inCheck();
    if (chk) depth++;
    if (depth <= 0) return qs(alpha, beta, ply);
    tick(); if (stopped) return 0;
    const tt = TT.get(hash);
    let ttm = null;
    if (tt) {
      ttm = tt.m;
      if (tt.d >= depth && ply > 0) {
        const sc = fromTT(tt.s, ply);
        if (tt.fl === 0 || (tt.fl === 1 && sc >= beta) || (tt.fl === 2 && sc <= alpha)) return sc;
      }
    }
    const ms = scoreMoves(gen(false), ttm, ply), a0 = alpha;
    let best = -INF, bm = null, legal = 0;
    for (const m of ms) {
      make(m);
      if (attacked(kingSq[side ^ 1], side)) { unmake(); continue; }
      legal++;
      hashHist.push(hash);
      let sc;
      if (legal === 1) sc = -search(depth - 1, -beta, -alpha, ply + 1);
      else { sc = -search(depth - 1, -alpha - 1, -alpha, ply + 1); if (sc > alpha && sc < beta) sc = -search(depth - 1, -beta, -alpha, ply + 1); }
      hashHist.pop(); unmake();
      if (stopped) return 0;
      if (sc > best) { best = sc; bm = m; }
      if (sc > alpha) alpha = sc;
      if (alpha >= beta) {
        if (!m.cap) { const k = killers[ply] || (killers[ply] = []); if (!k[0] || k[0].f !== m.f || k[0].t !== m.t) { k[1] = k[0]; k[0] = m; } histH[m.pc * 128 + m.t] += depth * depth; }
        break;
      }
    }
    if (!legal) return chk ? -MATE + ply : 0;
    if (TT.size > 400000) TT.clear();
    TT.set(hash, { d: depth, s: toTT(best, ply), fl: best <= a0 ? 2 : best >= beta ? 1 : 0, m: bm });
    return best;
  }
  function think(timeMs, maxDepth, noise) {
    stopT = Date.now() + timeMs; stopped = false; nodes = 0; killers.length = 0; histH.fill(0);
    const root = legalMoves();
    if (!root.length) return null;
    if (root.length === 1) return { m: root[0], d: 0, s: 0 };
    const nz = new Map(root.map(m => [m, (Math.random() * 2 - 1) * noise]));
    let best = root[0], bestS = 0, depth = 0;
    for (let d = 1; d <= maxDepth; d++) {
      let alpha = -INF, cur = null, curS = -INF, curRaw = 0;
      for (const m of root) {
        make(m); hashHist.push(hash);
        const a = noise ? -INF : alpha;
        const sc = -search(d - 1, -INF, -a, 1);
        hashHist.pop(); unmake();
        if (stopped) break;
        const v = sc + nz.get(m);
        if (v > curS) { curS = v; cur = m; curRaw = sc; }
        if (sc > alpha) alpha = sc;
      }
      if (stopped && d > 1) break;
      if (cur) { best = cur; bestS = curRaw; depth = d; root.splice(root.indexOf(cur), 1); root.unshift(cur); }
      if (Math.abs(bestS) > MATE - 1000 || stopped) break;
    }
    return { m: best, d: depth, s: bestS };
  }
  function perft(d) { if (!d) return 1; let n = 0; for (const m of gen(false)) { make(m); if (!attacked(kingSq[side ^ 1], side)) n += perft(d - 1); unmake(); } return n; }

  host.onmessage = e => {
    const q = e.data;
    loadFen(q.fen);
    for (const u of q.moves || []) if (!playUci(u)) break;
    if (q.type === 'perft') { host.postMessage({ id: q.id, count: perft(q.depth) }); return; }
    if (q.type === 'mates') { // jugadas que fuerzan mate en n o menos
      stopT = Date.now() + (q.time || 8000); stopped = false; nodes = 0; TT.clear(); killers.length = 0;
      const out = [];
      for (const m of legalMoves()) {
        make(m); hashHist.push(hash);
        const sc = -search(2 * q.n - 1, -INF, INF, 1);
        hashHist.pop(); unmake();
        if (sc >= MATE - (2 * q.n - 1)) out.push(uci(m));
      }
      host.postMessage({ id: q.id, moves: out, timeout: stopped });
      return;
    }
    const r = think(q.time || 500, q.depth || 64, q.noise || 0);
    host.postMessage({ id: q.id, move: r ? uci(r.m) : null, depth: r ? r.d : 0, score: r ? r.s : 0, nodes });
  };
}
// ENGINE-END

// ---- puente con el motor: worker desde blob, o hilo principal si no se puede
const AI_LEVELS = [
  null,
  { name: 'Recluta', time: 200, depth: 1, noise: 180 },
  { name: 'Escudero', time: 300, depth: 2, noise: 70 },
  { name: 'Caballero', time: 500, depth: 3, noise: 25 },
  { name: 'Capitán', time: 1200, depth: 64, noise: 0 },
  { name: 'Señor de la guerra', time: 3000, depth: 64, noise: 0 }
];
const AI_WATCH = { time: 250, depth: 4, noise: 15 };
const AI_HINT = { time: 900, depth: 64, noise: 0 };

const AI = { w: null, host: null, seq: 0, wait: new Map() };
(function aiBoot() {
  const done = d => { const r = AI.wait.get(d.id); if (r) { AI.wait.delete(d.id); r(d); } };
  try {
    const url = URL.createObjectURL(new Blob(['(' + engineMain.toString() + ')(self);'], { type: 'text/javascript' }));
    AI.w = new Worker(url);
    AI.w.onmessage = e => done(e.data);
    AI.w.onerror = () => { AI.w = null; };
  } catch (e) { AI.w = null; }
  // respaldo: mismo motor en el hilo principal (la animación se pausa mientras piensa)
  AI.host = { postMessage: d => setTimeout(() => done(d), 0) };
  engineMain(AI.host);
})();

function aiAsk(msg) {
  const id = ++AI.seq;
  return new Promise(res => {
    AI.wait.set(id, res);
    const q = Object.assign({ id }, msg);
    if (AI.w) AI.w.postMessage(q); else setTimeout(() => AI.host.onmessage({ data: q }), 30);
  });
}
// posición de partida + jugadas: el motor reconstruye la historia para detectar repeticiones
function aiPosition() {
  return { fen: M.startFen, moves: game.history({ verbose: true }).map(m => m.from + m.to + (m.promotion || '')) };
}
async function aiMove(cfg) {
  const r = await aiAsk(Object.assign({ type: 'go' }, aiPosition(), cfg));
  if (!r.move) return null;
  return { from: r.move.slice(0, 2), to: r.move.slice(2, 4), promotion: r.move[4], depth: r.depth, score: r.score };
}
