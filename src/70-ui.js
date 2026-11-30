// 70-ui — HUD, lista de jugadas, reloj, selección, vista 2D, menú, modales e input
const $ = id => document.getElementById(id);
const GLY = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const cfg = Object.assign({ mode: 'ai', side: 'w', level: 3, tc: '0', speed: 1, cine: 1, biome: 'rand', post: 2 }, store.get('cfg', {}));

const UI = {
  sel: null, legal: [], classic: store.get('classic', false),

  setStatus(a, b) { $('status').textContent = a; $('sub').textContent = b || ''; $('biome').textContent = BIOME ? BIOMES[BIOME].name : ''; },

  refresh() {
    // marcadores en el tablero 3D
    MK.last.forEach(p => p.visible = false);
    if (M.last) { placeMk(MK.last[0], M.last.from, .005); placeMk(MK.last[1], M.last.to, .005); }
    MK.check.visible = false;
    if (game.in_check()) for (const sq in board) { const P = board[sq]; if (P.t === 'k' && P.side === SIDE[game.turn()]) placeMk(MK.check, sq, .007); }
    MK.hint.forEach(p => p.visible = false);
    if (M.hint && M.hint.from) { placeMk(MK.hint[0], M.hint.from, .008); if (M.hint.to) placeMk(MK.hint[1], M.hint.to, .008); }
    this.status(); this.moves(); this.clocks(); this.buttons(); this.renderClassic();
  },

  status() {
    const t = game.turn(), lastTxt = M.last ? ES(M.last.san) : '';
    const chk = game.in_check() && !M.over ? ' · jaque' : '';
    let a, b;
    const hintTxt = M.hint && M.hint.from ? 'Pista: ' + (M.hint.san ? ES(M.hint.san) : M.hint.tip || 'mové la pieza marcada') : '';
    if (M.mode === 'puzzle' && M.pz) {
      const p = PUZZLES[M.pz.i];
      a = 'Problema ' + (M.pz.i + 1) + '/' + PUZZLES.length + ' · ' + p.name;
      b = M.over ? (M.pz.ok ? '¡Resuelto!' : M.over.txt) : hintTxt || (isHumanTurn() ? 'Mate en ' + M.pz.left + ' · juegan ' + NAME[t] : 'Responde ' + NAME[t] + '…');
      this.setStatus(a, b); return;
    }
    if (M.over) { a = M.over.winner ? 'Gana ' + NAME[M.over.winner] : 'Tablas'; b = M.over.txt; }
    else if (M.mode === 'watch') { a = 'Vigía · IA contra IA'; b = (lastTxt ? 'Última: ' + lastTxt : 'Empieza la partida') + chk + ' · C toma el mando'; }
    else if (isHumanTurn()) { a = M.mode === 'local' ? 'Juega ' + NAME[t] : 'Tu turno'; b = hintTxt || (this.sel ? 'Elegí el destino' : (lastTxt ? 'Última: ' + lastTxt : 'Tocá una pieza tuya') + chk); }
    else { a = 'Piensa ' + NAME[t] + (M.mode === 'ai' ? ' · ' + AI_LEVELS[M.level].name : ''); b = (lastTxt ? 'Última: ' + lastTxt : '') + chk; }
    this.setStatus(a, b);
  },

  moves() {
    const h = game.history(), n = h.length;
    let s = '';
    for (let i = 0; i < n; i += 2) s += '<li><span' + (i === n - 1 ? ' class="cur"' : '') + '>' + ES(h[i]) + '</span><span' + (i + 1 === n - 1 ? ' class="cur"' : '') + '>' + (h[i + 1] ? ES(h[i + 1]) : '') + '</span></li>';
    const el = $('moves'); el.innerHTML = s; el.scrollTop = el.scrollHeight; el.scrollLeft = el.scrollWidth;
  },

  clocks() {
    const on = !!M.tc && M.mode !== 'watch';
    $('clocks').hidden = !on;
    if (!on) return;
    const f = ms => { ms = Math.max(0, ms); const s = ms / 1000; if (s < 10) return s.toFixed(1); return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
    $('clkW').textContent = f(M.clk.w); $('clkB').textContent = f(M.clk.b);
    const t = game.turn(), run = !M.over && game.history().length >= 2;
    $('cW').classList.toggle('on', run && t === 'w'); $('cB').classList.toggle('on', run && t === 'b');
    $('cW').classList.toggle('low', M.clk.w < 10000); $('cB').classList.toggle('low', M.clk.b < 10000);
  },

  buttons() {
    $('bUndo').disabled = M.mode === 'watch' || M.mode === 'puzzle' || !game.history().length;
    $('bHint').disabled = !isHumanTurn() || M.busy;
    $('bCmd').hidden = M.mode === 'puzzle';
    $('pzbar').hidden = M.mode !== 'puzzle';
    $('bSkip').disabled = !M.busy;
    $('b2d').setAttribute('aria-pressed', String(this.classic));
    $('bCmd').textContent = M.mode === 'watch' ? 'Tomar mando' : 'Ceder mando';
    cv.style.cursor = isHumanTurn() ? 'pointer' : 'default';
  },

  onMoveStart(res) {
    this.clearSel();
    MK.last.forEach(p => p.visible = false);
    placeMk(MK.last[0], res.from, .005); placeMk(MK.last[1], res.to, .005);
    MK.check.visible = false;
    this.status(); this.moves(); $('bSkip').disabled = false;
  },

  hideMarks() { this.clearSel(); MK.last.forEach(p => p.visible = false); MK.check.visible = false; },

  clearSel() {
    this.sel = null; this.legal = [];
    MK.sel.visible = false; MK.dots.forEach(d => d.visible = false); MK.rings.forEach(d => d.visible = false);
    this.renderClassic();
  },

  showSel() {
    MK.dots.forEach(d => d.visible = false); MK.rings.forEach(d => d.visible = false);
    placeMk(MK.sel, this.sel, .006);
    let di = 0, ri = 0;
    const seen = new Set();
    for (const mv of this.legal) {
      if (seen.has(mv.to)) continue; seen.add(mv.to);
      if (mv.captured) { const d = MK.rings[ri++]; if (d) placeMk(d, mv.to, .012); }
      else { const d = MK.dots[di++]; if (d) placeMk(d, mv.to, .015); }
    }
    this.status(); this.renderClassic();
  },

  clickSq(sq) {
    if (!isHumanTurn() || M.busy) return;
    const cand = this.sel ? this.legal.filter(x => x.to === sq) : [];
    if (cand.length) {
      const from = cand[0].from, go = M.mode === 'puzzle' ? puzzleTry : humanMove;
      this.clearSel();
      SFX.move();
      if (cand.some(x => x.promotion)) askPromo().then(p => { if (p) go({ from, to: sq, promotion: p }); else this.refresh(); });
      else go(cand[0]);
      return;
    }
    const pc = game.get(sq);
    if (pc && pc.color === game.turn() && this.sel !== sq) { this.sel = sq; this.legal = game.moves({ square: sq, verbose: true }); this.showSel(); SFX.select(); }
    else { if (this.sel) SFX.deselect(); this.clearSel(); this.status(); }
  },

  flashSq(sq) { placeMk(MK.bad, sq, .009); MK.bad.material.opacity = .7; },

  gameOver(oc) {
    this.refresh();
    if (M.mode === 'watch') return;
    if (M.mode === 'puzzle') {
      $('overT').textContent = M.pz.ok ? '¡Resuelto!' : 'No era por ahí';
      $('overTxt').textContent = M.pz.ok ? PUZZLES[M.pz.i].name + ' · mate en ' + PUZZLES[M.pz.i].n + (M.pz.errors ? ' · ' + M.pz.errors + (M.pz.errors > 1 ? ' errores' : ' error') : ' · sin errores') + (M.pz.hints ? ' · con pista' : '') + ' · ' + pzSolved().length + '/' + PUZZLES.length + ' resueltos' : oc.txt;
      $('bRematch').textContent = M.pz.ok ? 'Siguiente problema' : 'Reintentar';
      openModal('over'); return;
    }
    $('bRematch').textContent = 'Revancha';
    let t = oc.winner ? 'Gana ' + NAME[oc.winner] : 'Tablas';
    if (M.mode === 'ai' && oc.winner) t = oc.winner === M.human ? 'Ganaste' : 'Perdiste';
    $('overT').textContent = t;
    $('overTxt').textContent = oc.txt + ' · ' + oc.res + ' · ' + Math.ceil(game.history().length / 2) + ' jugadas';
    openModal('over');
  },

  renderClassic() {
    const el = $('classic');
    if (!this.classic) { el.hidden = true; return; }
    el.hidden = false;
    const flip = ((CAM.steps % 4) + 4) % 4 >= 2;
    const b = game.board(), legalTo = {}, chk = game.in_check() ? game.turn() : null;
    for (const mv of this.legal) legalTo[mv.to] = mv.captured ? 'cap' : 'dot';
    let h = '';
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const rank = flip ? r + 1 : 8 - r, fi = flip ? 7 - f : f, sq = FILES[fi] + rank, c = b[8 - rank][fi];
      const cls = [(fi + rank) % 2 ? 'lt' : 'dk'];
      if (M.last && (M.last.from === sq || M.last.to === sq)) cls.push('last');
      if (this.sel === sq) cls.push('sel');
      if (legalTo[sq]) cls.push(legalTo[sq]);
      if (c && chk && c.type === 'k' && c.color === chk) cls.push('chk');
      const label = sq + (c ? ' ' + (c.color === 'w' ? 'Ámbar ' : 'Ceniza ') + { k: 'rey', q: 'dama', r: 'torre', b: 'monje', n: 'caballo', p: 'lancero' }[c.type] : '');
      h += '<button type="button" class="' + cls.join(' ') + '" data-sq="' + sq + '" aria-label="' + label + '">' + (c ? '<span class="' + (c.color === 'w' ? 'pa' : 'pc') + '">' + GLY[c.type] + '</span>' : '') + ((flip ? f === 7 : f === 0) || (r === 7) ? '<small>' + (r === 7 ? FILES[fi] : '') + (f === 0 ? rank : '') + '</small>' : '') + '</button>';
    }
    el.innerHTML = h;
  }
};

// ---- modales
function openModal(id) { $(id).hidden = false; const f = $(id).querySelector('.b'); if (f) f.focus(); }
function closeModal(id) { $(id).hidden = true; }
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => closeModal(b.dataset.close)));
document.querySelectorAll('.modal').forEach(md => md.addEventListener('click', e => { if (e.target === md && md.id !== 'promo') md.hidden = true; }));

let promoRes = null;
function askPromo() { openModal('promo'); return new Promise(r => promoRes = r); }
$('promo').querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => { closeModal('promo'); if (promoRes) { promoRes(b.dataset.p || null); promoRes = null; } }));

// ---- opciones del menú
function bindOpts(id, key, after) {
  const box = $(id), btns = [...box.querySelectorAll('[data-v]')];
  const paint = () => btns.forEach(b => b.setAttribute('aria-pressed', String(String(cfg[key]) === b.dataset.v)));
  btns.forEach(b => b.addEventListener('click', () => { cfg[key] = isNaN(+b.dataset.v) || key === 'tc' ? b.dataset.v : +b.dataset.v; store.set('cfg', cfg); paint(); if (after) after(); }));
  paint();
}
const applyCfg = () => { $('optLevel').style.display = cfg.mode === 'ai' ? '' : 'none'; setPost(cfg.post); Tw.speed = REDUCE ? Math.max(2, cfg.speed) : cfg.speed; CAM.cinematic = !!cfg.cine && !REDUCE; $('optSide').style.display = cfg.mode === 'ai' ? '' : 'none'; };
bindOpts('optMode', 'mode', applyCfg); bindOpts('optSide', 'side'); bindOpts('optLevel', 'level'); bindOpts('optTc', 'tc');
bindOpts('optBiome', 'biome'); bindOpts('optPost', 'post', applyCfg);
bindOpts('optSpeed', 'speed', applyCfg); bindOpts('optCine', 'cine', applyCfg);
cfg.snd = store.get('sound', true) ? 1 : 0;
bindOpts('optSnd', 'snd', () => setSound(!!cfg.snd));
const toggleSound = () => { setSound(!AU.on); cfg.snd = AU.on ? 1 : 0; store.set('cfg', cfg); $('optSnd').querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(cfg.snd)))); UI.setStatus(AU.on ? 'Sonido activado' : 'Silencio', ''); setTimeout(() => UI.status(), 1200); };

function renderPuzzleMenu() {
  const s = pzSolved();
  $('pzProg').textContent = s.length + ' de ' + PUZZLES.length + ' resueltos';
  $('pzList').innerHTML = PUZZLES.map((p, i) => '<button class="b pz' + (s.includes(i) ? ' ok' : '') + '" type="button" data-pz="' + i + '" title="' + p.name + '">' + (i + 1) + '<small>mate ' + p.n + '</small></button>').join('');
}
function openMenu() { $('bResume').hidden = !store.get('save', null); renderPuzzleMenu(); openModal('menu'); }
$('pzList').addEventListener('click', e => { const b = e.target.closest('[data-pz]'); if (b) { closeModal('menu'); startPuzzle(+b.dataset.pz); } });
$('bPuzzles').addEventListener('click', () => { closeModal('menu'); M.pz = null; nextPuzzle(); });
$('pzPrev').addEventListener('click', () => M.pz && startPuzzle(M.pz.i - 1));
$('pzRetry').addEventListener('click', () => M.pz && startPuzzle(M.pz.i));
$('pzNext').addEventListener('click', () => M.pz && startPuzzle(M.pz.i + 1));
$('pzExit').addEventListener('click', () => request(async () => newGame({ mode: 'watch', biome: BIOME })));
$('bHint').addEventListener('click', hint);
$('bMenu').addEventListener('click', openMenu);
$('bStart').addEventListener('click', () => { closeModal('menu'); request(async () => newGame({ mode: cfg.mode, human: cfg.side, level: cfg.level, tc: parseTc(cfg.tc) })); });
$('bResume').addEventListener('click', () => {
  const sv = store.get('save', null); if (!sv) return;
  closeModal('menu');
  request(async () => { newGame({ mode: sv.mode, human: sv.human, level: sv.level || 3, tc: null, biome: sv.biome }); game.load_pgn(sv.pgn, { sloppy: true }); rebuild(); });
});
$('arena').querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => { closeModal('menu'); request(() => arena(b.dataset.a)); }));
$('bRematch').addEventListener('click', () => { closeModal('over'); if (M.mode === 'puzzle') { if (M.pz.ok) nextPuzzle(); else startPuzzle(M.pz.i); return; } request(async () => newGame({ mode: M.mode, human: M.human, tc: M.tc, biome: BIOME })); });
$('bOverMenu').addEventListener('click', () => { closeModal('over'); openMenu(); });

// ---- PGN
$('bPgn').addEventListener('click', () => { closeModal('menu'); $('pgnText').value = game.pgn(); $('pgnMsg').textContent = ''; openModal('pgn'); });
$('bCopyPgn').addEventListener('click', () => {
  const t = $('pgnText'); t.select();
  const ok = () => $('pgnMsg').textContent = 'Copiado';
  if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(ok, () => { try { document.execCommand('copy'); ok(); } catch (e) { $('pgnMsg').textContent = 'Copialo a mano'; } });
  else { try { document.execCommand('copy'); ok(); } catch (e) { $('pgnMsg').textContent = 'Copialo a mano'; } }
});
$('bLoadPgn').addEventListener('click', () => {
  const txt = $('pgnText').value.trim(), probe = new Chess();
  if (!txt || !probe.load_pgn(txt, { sloppy: true })) { $('pgnMsg').textContent = 'No pude leer ese PGN'; return; }
  closeModal('pgn');
  request(async () => { newGame({ mode: 'local', tc: null, biome: BIOME }); game.load_pgn(txt, { sloppy: true }); rebuild(); save(); });
});

// ---- acciones
const rotate = d => { CAM.steps += d; UI.renderClassic(); };
const zoom = f => { CAM.userZoom = clamp(CAM.userZoom * f, .8, 2); };
const toggle2d = () => { UI.classic = !UI.classic; store.set('classic', UI.classic); UI.refresh(); };
const skip = () => { if (M.busy) Tw.skip = true; };
$('bUndo').addEventListener('click', undo);
$('bFlip').addEventListener('click', () => rotate(2));
$('b2d').addEventListener('click', toggle2d);
$('bSkip').addEventListener('click', skip);
$('bCmd').addEventListener('click', takeCommand);
$('bRotL').addEventListener('click', () => rotate(-1));
$('bRotR').addEventListener('click', () => rotate(1));
$('bZi').addEventListener('click', () => zoom(1.15));
$('bZo').addEventListener('click', () => zoom(1 / 1.15));
$('classic').addEventListener('click', e => { const b = e.target.closest('[data-sq]'); if (b) UI.clickSq(b.dataset.sq); });

document.addEventListener('keydown', e => {
  if (e.target.closest('textarea,input') || e.ctrlKey || e.metaKey || e.altKey) return;
  const anyModal = [...document.querySelectorAll('.modal')].find(md => !md.hidden);
  if (e.key === 'Escape') { if (anyModal) { if (anyModal.id === 'promo' && promoRes) { promoRes(null); promoRes = null; } anyModal.hidden = true; } else if (UI.sel) { UI.clearSel(); UI.status(); } else openMenu(); return; }
  if (anyModal) return;
  const k = e.key.toLowerCase();
  if (k === 'q') rotate(-1); else if (k === 'e') rotate(1);
  else if (k === 'f') rotate(2); else if (k === 'z') undo();
  else if (k === 't') toggle2d(); else if (k === 'c') takeCommand(); else if (k === 'm') toggleSound(); else if (k === 'h') hint();
  else if (k === '+' || k === '=') zoom(1.15); else if (k === '-') zoom(1 / 1.15);
  else if (k === ' ') { e.preventDefault(); skip(); }
  else return;
});

// ---- puntero: tocar casillas/piezas, rueda y pellizco para zoom
const ray = new T.Raycaster(), ndc = new T.Vector2(), ptrs = new Map();
let pinch0 = 0, downAt = null;
cv.addEventListener('pointerdown', e => { ptrs.set(e.pointerId, [e.clientX, e.clientY]); downAt = [e.clientX, e.clientY]; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 2 && pinch0) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom(d / pinch0); pinch0 = d; downAt = null; }
});
const ptrEnd = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0; };
cv.addEventListener('pointercancel', ptrEnd);
cv.addEventListener('pointerup', e => {
  const wasTap = downAt && ptrs.size === 1 && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 8;
  ptrEnd(e);
  if (!wasTap) return;
  const b = cv.getBoundingClientRect();
  ndc.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
  ray.setFromCamera(ndc, cam);
  for (const h of ray.intersectObjects([...root.children, ...tiles], true)) {
    let o = h.object; while (o && !o.userData.sq) o = o.parent;
    if (o) { UI.clickSq(o.userData.sq); return; }
  }
  UI.clearSel(); UI.status();
});
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1); }, { passive: false });
