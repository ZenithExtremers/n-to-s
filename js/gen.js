import { AREAS } from './data.js';
// コースの自動生成。地面は y=300。どのパーツも平らな地面で始まり、平らな地面で終わる
export const GY = 300;
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function ctx(L, x0, r, lv) {
  const c = {
    x: x0, lv, r, rnd: (a, b) => Math.round(a + r() * (b - a)), pole: () => r() < .5 ? 1 : -1,
    solid: (x, y, w, h, pole = 0, k = '', o = {}) => { const s = { x: x0 + x, y, w, h, pole, k, ...o }; L.solids.push(s); return s; },
    ground: (x, w) => c.solid(x, GY, w, 200, 0, 'g'), plate: (x, w, pole, y = GY, o) => c.solid(x, y, w, y === GY ? 200 : 18, pole, 'p', o),
    zone: o => { const z = { ...o, x: x0 + o.x }; L.zones.push(z); return z; },
    hook: (x, y, pole) => L.hooks.push({ x: x0 + x, y, pole }), foe: (t, x, y = GY - 20, pole = c.pole()) => L.foes.push({ t, x: x0 + x, y, pole }),
    scrap: (x, n = 3, y = GY - 16) => { for (let i = 0; i < n; i++) L.scraps.push({ x: x0 + x + i * 18, y }); }, bat: (x, y = GY - 18) => L.bats.push({ x: x0 + x, y }), deco: (x, k) => L.deco.push({ x: x0 + x, k }),
    mob: x => { const a = ['iron', 'iron', 'wood']; if (lv > 0) a.push('drone', 'wood', 'turret', 'swoop'); if (lv > 1) a.push('rubber', 'mine', 'mirror', 'shield', 'jelly'); if (lv > 2) a.push('flip', 'heavy', 'splitter', 'sniper'); if (lv > 3) a.push('mirror', 'heavy', 'turret', 'rubber', 'shield', 'jelly'); if (lv > 5) a.push('sniper', 'splitter', 'swoop'); const t = a[Math.floor(r() * a.length)]; c.foe(t, x, t === 'drone' || t === 'swoop' ? 180 : t === 'mine' || t === 'jelly' ? 225 : GY - 24); },
  }; return c;
}
export const PARTS = {
  // 平地：敵と鉄の箱
  yard(c) { const w = c.rnd(480, 620); c.ground(0, w); const h = c.rnd(34, 58); c.solid(200, GY - h, c.rnd(70, 120), h, 0, 'b'); c.foe('crate', 140); c.mob(350); c.mob(w - 110); if (c.lv > 1) c.mob(w - 170); c.scrap(150, 3); return w; },
  // 穴をふつうのジャンプでこえる
  gaps(c) { let x = 150; c.ground(0, x); const n = c.rnd(1, 2); for (let i = 0; i < n; i++) { x += c.rnd(70, 98); const w = c.rnd(120, 190); c.ground(x, w); if (c.r() < .6) c.mob(x + w - 40); c.scrap(x + 20, 2); x += w; } c.ground(x, 60); return x + 60; },
  // 床の磁石ではね飛んで、高い壁をこえる
  wall(c) { const p = c.pole(), h = c.rnd(95, 140), w = c.rnd(60, 150); c.ground(0, 170); c.plate(170, 70, p); c.ground(240, 50 + w + 190); c.solid(290, GY - h, w, h, 0, 'b'); if (w > 110 && c.lv) c.foe('drone', 290 + w / 2, GY - h - 80); c.scrap(290 + w / 2 - 18, 3, GY - h - 16); c.mob(290 + w + 110); return 480 + w; },
  // 天井に吸いついて穴をこえる
  ceiling(c) { const p = c.pole(), g = c.rnd(230, 380); c.ground(0, 170); c.plate(110, g + 120, p, c.rnd(176, 190)); c.ground(170 + g, 220); c.mob(170 + g + 150); if (c.lv > 1) c.foe('drone', 170 + g / 2, 290); return 390 + g; },
  // 極のちがう天井が続く。すき間で切り替える
  ceiling2(c) { const p = c.pole(), a = c.rnd(150, 190), g = 46, y = 180; c.ground(0, 170); c.plate(110, a + 30, p, y); c.plate(140 + a + g, a, -p, y); const e = 140 + a * 2 + g - 40; c.ground(e, 230); c.scrap(e + 60, 3); c.mob(e + 170); return e + 230; },
  // 鉄球から鉄球へ、振り子で飛ぶ
  swing(c) { const p = c.pole(), n = c.rnd(2, 3 + Math.min(1, c.lv >> 1)), s = c.rnd(185, 205); c.ground(0, 170); let x = 170 + 75; for (let i = 0; i < n; i++) { c.hook(x + i * s, c.rnd(140, 152), i % 2 ? -p : p); if (i) c.deco(x + (i - .5) * s, 'arc'); } const e = x + (n - 1) * s + 95; c.ground(e, 240); c.scrap(e + 70, 3); c.mob(e + 180); return e + 240; },
  // 向かい合う柱を、切り替えながらのぼる
  shaft(c) { const p = c.pole(), g = c.rnd(96, 116), top = -c.rnd(0, 50); c.ground(0, 480 + g); c.solid(170, top - 60, 26, 286 - top, p, 'w'); c.solid(196 + g, top, 26, GY - top, -p, 'w'); c.solid(222 + g, top + 70, 60, GY - top - 70, 0, 'b'); c.scrap(232 + g, 3, top + 54); c.mob(222 + g + 180); return 480 + g; },
  // 穴の上の小さな床を、はね飛びながら渡る
  stones(c) { let x = 160, p = c.pole(); c.ground(0, x); const n = c.rnd(2, 3); for (let i = 0; i < n; i++) { x += i ? c.rnd(115, 165) : 70; c.plate(x, 66, p); x += 66; p = c.r() < .5 ? p : -p; } x += c.rnd(110, 160); c.ground(x, 210); c.mob(x + 150); return x + 210; },
  // はね床から、高い鉄球へ
  // ベルトコンベア。向かい風なら上の磁石の天井を使ってもいい
  conveyor(c) { const d = c.r() < .6 ? -1 : 1, w = c.rnd(360, 460); c.ground(0, 150); c.solid(150, GY, w, 200, 0, 'conv', { conv: d * 115 }); c.plate(150 + w * .25, w * .5, c.pole(), 182); if (c.r() < .6) c.foe('crate', 150 + w * .7); let e = 150 + w; if (d > 0) e += c.rnd(90, 130); c.ground(e, 230); c.mob(e + 160); c.scrap(e + 40, 2); return e + 230; },
  // 電気の床。光っている間は乗るとしびれる。上の天井に吸いついて渡ってもいい
  zap(c) { const n = c.rnd(3, 4); c.ground(0, 160); let x = 160; for (let i = 0; i < n; i++) { c.solid(x, GY, 92, 200, 0, 'zap', { zap: true, off: i * .55 }); x += 92; if (i < n - 1) { c.ground(x, 34); x += 34; } } c.plate(130, x - 100, c.pole(), 180); c.ground(x, 230); c.mob(x + 160); return x + 230; },
  // 極が入れ替わる床。光ったら、もうすぐ入れ替わる
  flipper(c) { let x = 160, n = c.rnd(2, 3); c.ground(0, x); for (let i = 0; i < n; i++) { x += i ? c.rnd(80, 110) : 70; const p = c.pole(); c.plate(x, 70, p, GY, { flip: 1.2, p0: p, off: c.rnd(0, 4) * .3 }); x += 70; } x += c.rnd(90, 120); c.ground(x, 220); c.mob(x + 150); return x + 220; },
  // 行ったり来たりする磁石の床に乗って、穴を渡る
  mover(c) { const g = c.rnd(300, 380), p = c.pole(); c.ground(0, 170); const m = c.solid(172, GY, 86, 18, p, 'p', { mv: g - 90, off: c.rnd(0, 7) * .6 }); m.x0 = m.x; c.ground(170 + g, 230); c.mob(170 + g + 160); if (c.lv > 1) c.foe('drone', 170 + g / 2, 200); return 400 + g; },
  // 色の門。自分と同じ色のときだけ通りぬけられる
  door(c) { const n = c.rnd(2, 3), fl = c.lv > 1 && c.r() < .6; let x = 200; c.ground(0, 200 + n * 170 + 120); for (let i = 0; i < n; i++) { const p = c.pole(); c.solid(x, -260, 20, 560, 0, 'door', { door: true, dp: p, ...(fl ? { flip: 2.4, p0: p, off: i * .8 } : {}) }); if (i) c.mob(x - 80); x += 170; } c.scrap(x - 60, 3); return x + 120; },
  // 送風機の風に乗って、穴を渡る
  fan(c) { const g = c.rnd(330, 420); c.ground(0, 170); c.zone({ fan: true, x: 190, y: 60, w: g - 40, h: 380, f: 1900 }); c.ground(170 + g, 220); c.mob(170 + g + 150); if (c.lv > 2) c.foe('swoop', 170 + g / 2, 150); return 390 + g; },
  // 上から落ちてくるプレス。光ったら落ちてくる
  crusher(c) { const n = c.rnd(2, 3), w = 170 + n * 130 + 150; c.ground(0, w); for (let i = 0; i < n; i++) c.zone({ crush: true, x: 210 + i * 130, w: 64, top: c.rnd(150, 180), off: i * .7 + c.rnd(0, 3) * .2, y: 0 }); c.scrap(w - 90, 2); return w; },
  // 動く天井（磁石のレール）に吸いついて運ばれる
  rail(c) { const g = c.rnd(380, 480), p = c.pole(); c.ground(0, 170); c.plate(110, g + 120, p, c.rnd(176, 186), { conv: 150 }); c.ground(170 + g, 230); c.mob(170 + g + 160); return 400 + g; },
  lift(c) { const p = c.pole(); c.ground(0, 160); c.plate(160, 70, p); const g = c.rnd(250, 290), y = c.rnd(30, 60); c.hook(230 + 95, y, c.r() < .5 ? p : -p); c.ground(230 + g, 240); c.bat(230 + g + 60); c.mob(230 + g + 170); return 470 + g; },
};
const SETS = {
  factory: ['yard', 'gaps', 'wall', 'ceiling', 'stones', 'swing', 'conveyor', 'crusher'], ruins: ['yard', 'gaps', 'swing', 'ceiling', 'wall', 'stones', 'ceiling2', 'lift', 'flipper'],
  mine: ['yard', 'crusher', 'door', 'ceiling', 'rail', 'gaps', 'stones', 'conveyor'], port: ['mover', 'swing', 'yard', 'conveyor', 'stones', 'ceiling', 'gaps', 'flipper', 'door'],
  subway: ['rail', 'door', 'crusher', 'ceiling2', 'mover', 'yard', 'zap'], tower: ['shaft', 'swing', 'lift', 'ceiling2', 'stones', 'shaft', 'yard', 'ceiling', 'mover', 'fan'],
  power: ['zap', 'flipper', 'shaft', 'conveyor', 'ceiling2', 'mover', 'swing', 'zap', 'lift', 'door'], sky: ['fan', 'swing', 'lift', 'fan', 'stones', 'mover', 'swing', 'rail', 'flipper'],
};
const blank = () => ({ zones: [], solids: [], hooks: [], foes: [], scraps: [], bats: [], deco: [], cps: [], hints: [], w: 0 });
export function part(name, seed, lv) { const L = blank(), r = rng(seed); L.w = PARTS[name](ctx(L, 0, r, lv)); L.cps = [40]; return L; }
function bossRoom(L, x, kind) {
  const w = 700, c = ctx(L, x, () => .5, 0); c.ground(0, w + 260); L.boss = { kind, x, w };
  if (kind === 'giant') { c.plate(100, 70, 1); c.plate(w - 170, 70, -1); }   // 両はしの磁石の床ではね飛んで、突進を飛びこえる
  if (kind === 'train') for (let i = 0; i < 4; i++) c.plate(20 + i * 168, 160, i % 2 ? -1 : 1, 182, { flip: 3, p0: i % 2 ? -1 : 1, off: 0 });
  if (kind === 'ship') for (let i = 0; i < 4; i++) c.hook(130 + i * 147, 186, i % 2 ? -1 : 1);
  if (kind === 'golem') { c.plate(100, 70, 1); c.plate(w - 170, 70, -1); }   // 両はしの磁石の床ではね飛んで、ゴーレムを飛びこえる
  if (kind === 'crane' || kind === 'snake') { c.solid(150, 240, 90, 14, 0, 'b'); c.solid(w - 240, 240, 90, 14, 0, 'b'); }
  if (kind === 'core') { c.hook(190, 120, 1); c.hook(w - 190, 120, -1); c.solid(w / 2 - 50, 225, 100, 14, 0, 'b'); }
  L.cps.push(x - 60); L.exit = x + w + 170; return w + 260;
}
export function area(n, seed, bosses) {
  const L = blank(), r = rng(seed), set = SETS[AREAS[n % AREAS.length].bg], cnt = 6 + Math.min(4, n); let x = 0, prev = '', bag = [];
  L.solids.push({ x: -60, y: -600, w: 60, h: 1100, pole: 0, k: 'b' }); ctx(L, 0, r, 0).ground(0, 200); L.cps.push(60); x = 200;
  for (let i = 0; i < cnt; i++) {
    if (!bag.length) bag = [...set].sort(() => r() - .5); let j = bag.findIndex(b => b !== prev); if (j < 0) j = 0; const name = bag.splice(j, 1)[0]; prev = name; if (i) L.cps.push(x + 40);
    const c = ctx(L, x, r, n); x += PARTS[name](c); if (i === (cnt >> 1)) L.bats.push({ x: x - 90, y: GY - 18 });
  }
  ctx(L, x, r, 0).ground(0, 160); x += 160; x += bossRoom(L, x, AREAS[n % AREAS.length].boss); L.w = x; return sort(L);
}
const sort = L => { L.solids.sort((a, b) => a.x - b.x); return L; };
// 練習コース
export function practice() {
  const L = blank(), r = rng(5); let x = 0; L.solids.push({ x: -60, y: -600, w: 60, h: 1100, pole: 0, k: 'b' });
  const add = (hint, f) => { const c = ctx(L, x, r, 0); L.cps.push(x + 40); L.hints.push({ x, t: hint }); x += f(c); };
  add(['◀ ▶ で動く', 'ジャンプで穴をこえる'], c => { c.ground(0, 400); c.ground(480, 200); return 680; });
  add(['ちがう色の床には立てる', 'その上で極を切り替えると、はね飛ぶ'], c => { c.ground(0, 260); c.plate(260, 80, -1); c.ground(340, 340); c.solid(400, 190, 90, 110, 0, 'b'); return 680; });
  add(['ちがう色の天井には', 'ジャンプすると吸いつく。そのまま歩ける'], c => { c.ground(0, 260); c.plate(170, 350, -1, 184); c.ground(470, 160); return 630; });
  add(['ちがう色の鉄球には、ジャンプでぶら下がる', '前にふれたら極を切り替えて飛び出す'], c => { c.ground(0, 270); c.hook(345, 145, 1); c.hook(540, 145, -1); c.ground(635, 160); return 795; });
  add(['ちがう色の鉄の敵は、引き寄せられる', 'くっついたら切り替えて、吹き飛ばす'], c => { c.ground(0, 780); c.foe('iron', 380, 280, 1); c.foe('iron', 600, 280, -1); c.foe('iron', 660, 280, -1); return 780; });
  add(['木の敵に磁力は効かない。ふめば倒せる', '鉄くずを拾って切り替えると、弾になる'], c => { c.ground(0, 800); c.scrap(150, 6); c.foe('wood', 470); c.foe('wood', 620); return 800; });
  ctx(L, x, r, 0).ground(0, 260); L.exit = x + 150; x += 260; L.w = x; return sort(L);
}
