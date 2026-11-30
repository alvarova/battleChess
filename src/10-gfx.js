// 10-gfx — renderer, escena, cámara, cachés de geometría y material
const stage = document.getElementById('stage');
const R = new T.WebGLRenderer({ antialias: false });
R.setPixelRatio(Math.min(devicePixelRatio, 2) * (QS.has('noscale') ? 1 : .5));
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFSoftShadowMap;
R.outputEncoding = T.sRGBEncoding;
R.toneMapping = T.ACESFilmicToneMapping;
R.toneMappingExposure = 1.05;
R.setClearColor(0, 0);
stage.prepend(R.domElement);
const cv = R.domElement;

const S = new T.Scene();
S.fog = new T.Fog(0x0f1218, 18, 34);
const cam = new T.OrthographicCamera(-8, 8, 6, -6, 1, 40);
// steps: 0 = vista de Ámbar, 2 = vista de Ceniza. combat = zoom extra en capturas.
const CAM = { z: 1, base: { l: -8, r: 8, t: 6, b: -6 }, ang: PI / 4, steps: 0, userZoom: 1, combat: 1, focus: new T.Vector3(), fc: new T.Vector3(), shake: 0, cinematic: true };
CAM.angT = () => PI / 4 + CAM.steps * PI / 2;

const hemi = new T.HemisphereLight(0x3a4a70, 0x1a100a, .24);
S.add(hemi);
const moon = new T.DirectionalLight(0x8fa6d8, .34);
moon.position.set(-6, 12, 4);
moon.castShadow = true;
moon.shadow.mapSize.set(1024, 1024);
Object.assign(moon.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 });
S.add(moon);

const GC = {}, MC = {};
const G = (k, f) => GC[k] || (GC[k] = f());
const Bx = (w, h, d) => G('b' + [w, h, d], () => new T.BoxGeometry(w, h, d));
const Cy = (a, b, h, s = 8) => G('c' + [a, b, h, s], () => new T.CylinderGeometry(a, b, h, s));
const Sp = r => G('s' + r, () => new T.SphereGeometry(r, 8, 6));
const Co = (r, h, s = 8) => G('o' + [r, h, s], () => new T.ConeGeometry(r, h, s));
const m = (c, e) => {
  const k = c + '_' + (e || 0);
  return MC[k] || (MC[k] = new T.MeshStandardMaterial({ color: c, roughness: .85, flatShading: true, emissive: e ? c : 0, emissiveIntensity: e || 0 }));
};
function add(p, geo, mat, x = 0, y = 0, z = 0, rx = 0, rz = 0) {
  const o = new T.Mesh(geo, mat);
  o.position.set(x, y, z); o.rotation.x = rx; o.rotation.z = rz;
  o.castShadow = o.receiveShadow = true;
  p.add(o);
  return o;
}
function grp(p, x = 0, y = 0, z = 0) { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; }

function fit() {
  // Encuadra el diorama en el área libre de HUD/panel: el centro de esa área es el origen del mundo.
  const w = stage.clientWidth, h = stage.clientHeight, narrow = w <= 760;
  const pad = narrow ? { l: 60, r: 8, t: 64, b: 118 } : { l: 0, r: 260, t: 56, b: 0 };
  const uw = Math.max(200, w - pad.l - pad.r), uh = Math.max(200, h - pad.t - pad.b);
  const k = Math.max(2 * (narrow ? 6.3 : 7.9) / uw, 2 * 5.9 / uh); // unidades de mundo por píxel
  const cx = pad.l + uw / 2, cy = pad.t + uh / 2;
  R.setSize(w, h, false);
  postResize();
  // el zoom se aplica en el loop escalando este frustum base alrededor del origen (no del centro del canvas)
  CAM.base = { l: -cx * k, r: (w - cx) * k, t: cy * k, b: -(h - cy) * k };
  applyZoom();
}
function applyZoom() {
  const z = CAM.z, b = CAM.base;
  cam.left = b.l / z; cam.right = b.r / z; cam.top = b.t / z; cam.bottom = b.b / z;
  cam.updateProjectionMatrix();
}
