'use strict';
// 00-util — constantes, azar con semilla, easing, tweens y almacenamiento
const T = THREE, PI = Math.PI;
const QS = new URLSearchParams(location.search);
let SEED = Math.max(1, ((+QS.get('seed')) || Math.floor(Math.random() * 2147483646)) % 2147483647);
const rng = () => (SEED = SEED * 16807 % 2147483647) / 2147483647;
const rnd = (a, b) => a + Math.random() * (b - a);
const srnd = (a, b) => a + rng() * (b - a);
const lerp = (a, b, u) => a + (b - a) * u;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = u => u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
const seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
const angDiff = (a, b) => ((b - a) % (2 * PI) + 3 * PI) % (2 * PI) - PI;
const FILES = 'abcdefgh';
const sqPos = s => [FILES.indexOf(s[0]) - 3.5, 4.5 - (+s[1])];
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

const store = {
  get(k, d) { try { const v = localStorage.getItem('chessBattle.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('chessBattle.' + k, JSON.stringify(v)); } catch (e) { /* sin storage */ } }
};

// Tweens: promesas que avanzan en el loop principal. Tw.skip acelera todo para saltear escenas.
const Tw = { list: [], speed: 1, skip: false };
const tween = (d, fn) => new Promise(res => Tw.list.push({ t: 0, d, fn, res }));
const wait = d => tween(d, null);
function stepTweens(raw) {
  const k = raw * (Tw.skip ? 60 : Tw.speed);
  for (let i = Tw.list.length - 1; i >= 0; i--) {
    const w = Tw.list[i];
    w.t += k;
    const u = Math.min(1, w.t / w.d);
    if (w.fn) w.fn(u);
    if (u >= 1) { Tw.list.splice(i, 1); w.res(); }
  }
}
