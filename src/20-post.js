// 20-post — post-proceso en un solo pase: tilt-shift por profundidad, brillo del fuego,
// ACES + sRGB, cielo en degradé, viñeta, grano y dithering Bayer 4×4.
// La escena se dibuja en una textura (HDR + profundidad) a media resolución y este shader la compone.
const POST = { on: true, blur: 3, grain: .045, rt: null, focus: new T.Vector3(), focusZ: 22, ok: true };

const postMat = new T.ShaderMaterial({
  toneMapped: false, depthTest: false, depthWrite: false,
  uniforms: {
    tColor: { value: null }, tDepth: { value: null }, res: { value: new T.Vector2(1, 1) },
    near: { value: 1 }, far: { value: 40 }, focusZ: { value: 22 }, blur: { value: 3 },
    time: { value: 0 }, grain: { value: .045 }, exposure: { value: 1.05 },
    bgTop: { value: new T.Color(0x1c2230) }, bgBot: { value: new T.Color(0x0a0c11) }
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: `
    uniform sampler2D tColor, tDepth; uniform vec2 res;
    uniform float near, far, focusZ, blur, time, grain, exposure;
    uniform vec3 bgTop, bgBot;
    varying vec2 vUv;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float bayer(vec2 p){
      vec2 q = mod(floor(p), 4.);
      float i = q.x + q.y * 4.;
      // matriz de Bayer 4x4 normalizada
      float m = 0.;
      if (i < .5) m = 0.; else if (i < 1.5) m = 8.; else if (i < 2.5) m = 2.; else if (i < 3.5) m = 10.;
      else if (i < 4.5) m = 12.; else if (i < 5.5) m = 4.; else if (i < 6.5) m = 14.; else if (i < 7.5) m = 6.;
      else if (i < 8.5) m = 3.; else if (i < 9.5) m = 11.; else if (i < 10.5) m = 1.; else if (i < 11.5) m = 9.;
      else if (i < 12.5) m = 15.; else if (i < 13.5) m = 7.; else if (i < 14.5) m = 13.; else m = 5.;
      return m / 16. - .5;
    }
    void main(){
      vec4 c0 = texture2D(tColor, vUv);
      float z = near + texture2D(tDepth, vUv).x * (far - near);
      float coc = blur * smoothstep(1.5, 8., abs(z - focusZ));
      vec3 acc = c0.rgb * c0.a; float aacc = c0.a; vec3 glow = vec3(0.);
      for (int i = 0; i < 12; i++) {
        float a = float(i) * 2.39996, r = sqrt((float(i) + .5) / 12.);
        vec2 o = vec2(cos(a), sin(a)) * r;
        vec4 s = texture2D(tColor, vUv + o * coc / res);
        acc += s.rgb * s.a; aacc += s.a;
        vec4 g = texture2D(tColor, vUv + o * 9. / res);
        glow += max(g.rgb - .9, 0.) * g.a;
      }
      vec3 col = acc / max(aacc, 1e-3);
      float alpha = clamp(aacc / 13., 0., 1.);
      col = pow(aces(col * exposure), vec3(1. / 2.2));
      vec3 bg = mix(bgBot, bgTop, smoothstep(0., 1., vUv.y));
      col = mix(bg, col, alpha);
      col += glow / 12. * vec3(1., .75, .5) * .55;
      vec2 v = vUv - .5;
      col *= 1. - .6 * pow(length(v * vec2(1.1, 1.25)), 2.4);
      col += (hash(gl_FragCoord.xy + fract(time) * 61.) - .5) * grain;
      col = floor(col * 30. + bayer(gl_FragCoord.xy) + .5) / 30.;
      gl_FragColor = vec4(col, 1.);
    }`
});
const postScene = new T.Scene(), postCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postQuad = new T.Mesh(new T.PlaneGeometry(2, 2), postMat);
postQuad.frustumCulled = false; postScene.add(postQuad);

function postResize() {
  const sz = R.getDrawingBufferSize(new T.Vector2());
  if (POST.rt) POST.rt.dispose();
  const rt = new T.WebGLRenderTarget(sz.x, sz.y, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  rt.depthTexture = new T.DepthTexture(sz.x, sz.y);
  rt.depthTexture.type = T.UnsignedIntType;
  POST.rt = rt;
  postMat.uniforms.tColor.value = rt.texture;
  postMat.uniforms.tDepth.value = rt.depthTexture;
  postMat.uniforms.res.value.set(sz.x, sz.y);
}

// niveles: 2 completo, 1 suave, 0 apagado
function setPost(level) {
  POST.on = level > 0 && POST.ok && !QS.has('nopost');
  POST.blur = level === 2 ? 3 : 1.3;
  POST.grain = REDUCE ? 0 : level === 2 ? .045 : .025;
}

const _v = new T.Vector3();
function renderFrame(time) {
  if (!POST.on) { R.setRenderTarget(null); R.render(S, cam); return; }
  // el foco del tilt-shift: pieza elegida, o el centro del combate / tablero
  const f = UI.sel ? (() => { const [x, z] = sqPos(UI.sel); return _v.set(x, .3, z); })() : _v.set(CAM.fc.x, .3, CAM.fc.z);
  POST.focus.lerp(f, .15);
  const zf = -POST.focus.clone().applyMatrix4(cam.matrixWorldInverse).z;
  const u = postMat.uniforms;
  u.focusZ.value = zf; u.near.value = cam.near; u.far.value = cam.far;
  u.blur.value = UI.classic ? 0 : POST.blur / Math.max(1, CAM.z * .7);
  u.grain.value = POST.grain; u.time.value = time;
  try {
    R.setRenderTarget(POST.rt); R.setClearColor(0, 0); R.clear(); R.render(S, cam);
    R.setRenderTarget(null); R.render(postScene, postCam);
  } catch (e) { POST.ok = false; POST.on = false; R.setRenderTarget(null); }
}
