// 90-main — loop, cámara, luces y arranque
const wp = new T.Vector3();
let lastT = performance.now(), time = 0, uiT = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const raw = Math.min((now - lastT) / 1000, .05); lastT = now;
  if (document.hidden) return;
  time += raw;

  // cámara: ángulo por pasos de 90°, zoom del usuario × zoom de combate, foco y temblor
  CAM.ang += angDiff(CAM.ang, CAM.angT()) * (1 - Math.exp(-raw * 6));
  const a = CAM.ang + (M.mode === 'watch' && !REDUCE && !UI.classic ? Math.sin(time * .15) * .1 : 0);
  const kf = 1 - Math.exp(-raw * 3);
  CAM.fc.lerp(CAM.focus, kf);
  CAM.z += (CAM.userZoom * CAM.combat - CAM.z) * kf;
  applyZoom();
  const sh = CAM.shake;
  cam.position.set(CAM.fc.x + Math.sin(a) * 14 + rnd(-sh, sh), 11 + rnd(-sh, sh), CAM.fc.z + Math.cos(a) * 14);
  cam.lookAt(CAM.fc.x, -.75 + Math.min(.6, (CAM.z - 1) * .5), CAM.fc.z);
  CAM.shake *= Math.exp(-raw * 8);
  focusL.position.set(CAM.fc.x + 1.2, 2.2, CAM.fc.z + 1.2);
  focusL.intensity = Math.min(.45, Math.max(0, CAM.combat - 1) * .3);

  stepTweens(raw);
  updateFx(raw);
  auTick(raw);
  updateWeather(raw * (Tw.skip ? 1 : Tw.speed), time);
  for (const P of pieces) idle(P, time);

  // fuego: hogueras y braseros de torres (pool fijo de 4 luces)
  const fl = i => REDUCE ? 1 : .82 + .18 * Math.sin(time * 13 + i * 2.1) * Math.sin(time * 7.3 + i);
  fires.forEach(([L, b, f], i) => { const k = fl(i); L.intensity = b * k; f.scale.y = .85 + .3 * k; });
  let ri = 0;
  for (const P of pieces) if (P.t === 'r' && ri < 4) {
    const L = rookL[ri++], k = fl(ri + 3), fm = P.rig.flame;
    fm.getWorldPosition(wp); L.position.set(wp.x, wp.y + .15, wp.z);
    L.color.setHex(H[P.side].fire); L.intensity = 2 * k * (1 + P.rig.boost * .5);
    fm.scale.set(1 + P.rig.boost, (.85 + .3 * k) * (1 + P.rig.boost), 1 + P.rig.boost);
  }
  for (; ri < 4; ri++) rookL[ri].intensity = 0;

  const pul = 1 + .15 * Math.sin(time * 5);
  MK.dots.forEach(d => d.scale.set(pul, 1, pul));
  MK.check.material.opacity = .3 + .2 * Math.sin(time * 6);
  if (MK.bad.visible) { MK.bad.material.opacity -= raw * .9; if (MK.bad.material.opacity <= 0) MK.bad.visible = false; }
  if (MK.hint[0].visible) MK.hint[0].material.opacity = .4 + .2 * Math.sin(time * 4);

  tickClock(raw);
  if ((uiT += raw) > .1) { uiT = 0; UI.clocks(); $('bSkip').disabled = !M.busy; }

  renderFrame(time);
}

fit();
const ro = new ResizeObserver(fit); ro.observe(stage);
applyCfg();
{
  const manual = QS.has('manual');
  newGame(manual ? { mode: cfg.mode === 'watch' ? 'ai' : cfg.mode, human: cfg.side, tc: parseTc(cfg.tc) } : { mode: REDUCE ? 'ai' : 'watch' });
}
window.__booted = true;
requestAnimationFrame(frame);
next();
