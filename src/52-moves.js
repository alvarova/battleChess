// 52-moves — girar, caminar, galopar y rodar
const faceAng = (dx, dz) => Math.atan2(dx, dz);

function turnTo(P, a, d = .2) {
  const a0 = P.g.rotation.y, dl = angDiff(a0, a);
  if (Math.abs(dl) < .01) return Promise.resolve();
  return tween(d, u => P.g.rotation.y = a0 + dl * ease(u));
}

function gait(P, u, dist) {
  const r = P.rig, fade = Math.min(1, u * 6, (1 - u) * 6);
  if (r.kind === 'h') {
    const ph = u * dist * PI * 2.4, sw = Math.sin(ph) * .6 * fade;
    r.legs[0].rotation.x = sw; r.legs[1].rotation.x = -sw;
    r.arms[0].rotation.x = -sw * .6;
    r.arms[1].rotation.x = r.pole ? sw * .15 : sw * .5;
    r.body.position.y = Math.abs(Math.cos(ph)) * .025 * fade;
    applyH(r);
  } else if (r.kind === 'n') {
    const hop = Math.min(1, dist / 2), s = Math.sin(u * PI);
    P.g.position.y = s * .55 * hop;
    r.legs[2].rotation.x = r.legs[3].rotation.x = -.9 * s;
    r.legs[0].rotation.x = r.legs[1].rotation.x = .7 * s;
    r.tilt.rotation.x = -.25 * Math.cos(u * PI) * hop;
  } else {
    r.top.rotation.z = Math.sin(u * 70) * .025 * fade;
    if (Math.random() < .35) emit(P.g.position.x + rnd(-.25, .25), .02, P.g.position.z + rnd(-.25, .25), rnd(-.3, .3), rnd(.1, .4), rnd(-.3, .3), .6, 0x5a4a3c, .5);
  }
}

async function travel(P, x1, z1) {
  const g = P.g, x0 = g.position.x, z0 = g.position.z, dist = Math.hypot(x1 - x0, z1 - z0);
  if (dist < .02) return;
  await turnTo(P, faceAng(x1 - x0, z1 - z0), .16);
  const t = P.t, D = t === 'n' ? .45 + dist * .16 : t === 'r' ? .4 + dist * .22 : .3 + dist * .32;
  await tween(D, u => {
    const e = t === 'r' ? ease(u) : u;
    g.position.x = lerp(x0, x1, e); g.position.z = lerp(z0, z1, e);
    gait(P, u, dist);
  });
  g.position.y = 0; rest(P);
  if (t === 'n') burst({ x: x1, y: .02, z: z1 }, 0x5a4a3c, 12, .8, .5, 2, .5);
}

async function quiet(P, to) {
  const [x, z] = sqPos(to);
  await travel(P, x, z);
  await turnTo(P, P.face, .22);
}
