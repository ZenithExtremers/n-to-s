import { P, AREAS, BOSS_HP, DMG, TIPS, loopHp, loopSpd } from './data.js';
import { step, newPlayer, tick, crushed } from './phys.js';
import { area, practice, GY } from './gen.js';
import { sfx, music, setPole } from './audio.js';
export const G = { seen: {}, phase: 'title', W: 680, t: 0, p: newPlayer(0, 0), n: 0, score: 0, kills: 0, hp: P.hp, scrap: 0, es: [], bl: [], sh: [], items: [], fx: [], L: null, cam: { x: 0, y: 0 }, shake: 0, flash: 0, stop: 0, msg: null, on: () => { } };
export const inp = { l: 0, r: 0, j: 0, jp: 0, sw: 0 };
const SIZE = { iron: [24, 34, 1], flip: [24, 34, 1], mirror: [24, 34, 1], drone: [30, 20, 1], wood: [24, 36, 2], rubber: [30, 30, 3], crate: [28, 28, 1], turret: [30, 26, 3], heavy: [34, 46, 4], mine: [24, 24, 1], swoop: [30, 20, 1], shield: [24, 36, 2], jelly: [26, 26, 2], splitter: [30, 40, 1], sniper: [24, 34, 2], golem: [100, 110], train: [210, 64], ship: [190, 56], press: [120, 86], giant: [86, 130], core: [74, 74], crane: [96, 44], snake: [36, 36] };
const HEAVY = { turret: 1, heavy: 1, mine: 1, sniper: 1 };   // 極はあるが、重くて引き寄せられない
const BASE = 46;   // 地面を画面の上めに置いて、操作ボタンと重ならないようにする
const R = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), iron = e => e.pole && !e.boss && !HEAVY[e.t], live = e => e.hp > 0;
export const loop = () => Math.floor(Math.max(0, G.n) / AREAS.length), info = () => AREAS[Math.max(0, G.n) % AREAS.length];
export function foe(t, x, y, pole = 1) { const [w, h, hp] = SIZE[t], e = { t, x, y, w, h, pole: ['wood', 'rubber', 'giant', 'shield', 'jelly', 'golem', 'train', 'ship'].includes(t) ? 0 : pole, sp: pole, hp, max: hp, vx: 0, vy: 0, face: -1, st: '', tm: R(1, 2.4), stun: 0, ground: false, ph: R(0, 6), y0: y, hit: 0 }; G.es.push(e); return e; }
export function part(x, y, o = {}) { if (G.fx.length < 260) G.fx.push({ k: 'dot', x, y, vx: 0, vy: 0, t: 0, d: .4, r: 3, c: 0, g: 0, ...o }); }
const burst = (x, y, n, c, v = 220, o = {}) => { for (let i = 0; i < n; i++) { const a = R(0, 6.28), s = R(.3, 1) * v; part(x, y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s, c, d: R(.25, .6), r: R(1.5, 4), g: 500, ...o }); } };
const ring = (x, y, c, r = 60, d = .35) => part(x, y, { k: 'ring', c, r, d }), word = (x, y, t, c = 0) => part(x, y, { k: 'word', t0: t, c, d: .8, vy: -50 });
const shake = n => { G.shake = Math.max(G.shake, n); }, say = (a, b = '', d = 2.4) => { G.msg = { a, b, t: 0, d }; };

// ---------- 始まりと終わり ----------
export function start(n, o = {}) {
  G.n = n; G.atBoss = o.atBoss; G.score = o.score || 0; G.kills = o.kills || 0; G.hp = o.hp || P.hp; G.scrap = o.scrap || 0; load(o.seed || (Math.random() * 1e9 | 0)); G.phase = 'play';
}
function load(seed) {
  G.seed = seed; const L = G.L = G.n < 0 ? practice() : area(G.n, seed, AREAS.map(a => a.boss)); Object.assign(G, { es: [], bl: [], sh: [], fx: [], items: [], boss: null, met: false, locked: false, inv: 1, cp: 0, done: false, wait: 0, dust: 0 });
  for (const f of L.foes) foe(f.t, f.x, f.y, f.pole); for (const s of L.scraps) G.items.push({ k: 'scrap', ...s, ph: R(0, 6) }); for (const b of L.bats) G.items.push({ k: 'bat', ...b, ph: R(0, 6) });
  const pole = G.p.pole; G.p = newPlayer(G.atBoss ? L.boss.x - 60 : L.cps[0], GY - 15); if (G.atBoss) { G.cp = L.cps.length - 1; G.atBoss = false; } G.p.pole = G.n < 0 ? 1 : pole; setPole(G.p.pole); G.cam.x = 0; G.cam.y = BASE;
  say(G.n < 0 ? '練習' : `エリア${G.n + 1}　${info().name}`, G.n < 0 ? '極を切り替えて進もう' : loop() ? `${loop() + 1}周目` : ''); music(G.n < 0 ? 0 : G.n % AREAS.length); if (G.n >= 0) G.on('area', { n: G.n, seed, score: G.score, kills: G.kills, hp: G.hp, scrap: G.scrap });
}
function next() { const was = G.n; if (G.n >= 0) { G.score += 1000; G.hp = Math.min(P.hp, G.hp + 2); } else { G.score = 0; G.kills = 0; G.hp = P.hp; G.on('practice'); } G.n = was + 1; load(Math.random() * 1e9 | 0); sfx('clear'); }
export function hurt(dx = -G.p.face, pit = false) {
  const p = G.p; if (G.inv > 0 && !pit || G.phase !== 'play') return; G.hp--; G.inv = P.inv; shake(9); G.flash = .25; sfx('hurt'); burst(p.x, p.y, 14, p.pole); p.hook = null; if (!pit) { p.vx = dx * 230; p.vy = -270; p.ground = false; p.detach = .25; G.stop = .07; }
  if (G.n < 0) G.hp = Math.max(1, G.hp); if (G.hp <= 0) { G.phase = 'over'; G.over = 0; G.lostAtBoss = !!G.met; burst(p.x, p.y, 40, p.pole, 380); ring(p.x, p.y, p.pole, 140, .6); music(null); sfx('over'); }
}

// ---------- 敵へのダメージ ----------
const PT = { iron: 100, flip: 200, mirror: 200, drone: 150, wood: 120, rubber: 200, crate: 0, turret: 180, heavy: 300, mine: 80, swoop: 150, shield: 180, jelly: 160, splitter: 150, sniper: 220 };
// 機雷の爆発。まわりの敵と、近ければ自分にも当たる
function explode(x, y) { burst(x, y, 26, 0, 340); ring(x, y, 0, 90, .45); ring(x, y, 1, 60); sfx('boom'); shake(9); for (const o of G.es) if (live(o) && !o.held && Math.hypot(o.x - x, o.y - y) < 70 + o.w / 2) damage(o, 3); if (Math.hypot(G.p.x - x, G.p.y - y) < 46) hurt(Math.sign(G.p.x - x) || 1); }
function damage(e, d) {
  if (!live(e) || e.st === 'in' || e.st === 'die') return;
  if (e.t === 'shield' && Math.sign(G.p.x - e.x) === e.face && G.p.y > e.y - 24) { sfx('metal'); ring(e.x + e.face * 14, e.y, e.sp, 30); return; }   // 盾で防ぐ
  if (e.t === 'golem' && e.blocks) { const on = e.blocks.filter(q => q.on); if (on.length >= 6) { const q = on[Math.random() * on.length | 0]; q.on = false; burst(q.x, q.y, 12, q.pole, 240); sfx('metal'); word(e.x, e.y - 70, 'はがれた'); shake(4); return; } }   // ブロックが多いうちは、はがれるだけ
  if (e.st === 'dizzy') { d *= 2; word(e.x, e.y - 80, 'ふらつき中！'); } e.hp -= d; e.hit = .12; shake(e.boss ? 5 : 3);
  if (e.hp > 0) { sfx(e.pole ? 'metal' : 'wood'); return; }
  if (e.boss) { e.hp = .001; e.st = 'die'; e.tm = 1.6; e.ph = 0; G.bl = []; for (const o of G.es) if (!o.boss) kill(o); music(null); sfx('bossdown'); G.stop = .25; return; } kill(e);
}
function kill(e) {
  e.hp = 0; e.held = false; const c = e.pole; if (e.t === 'mine') { explode(e.x, e.y); G.score += 80; return; }
  if (e.t === 'splitter' && G.boss?.st !== 'die') for (const s of [-1, 1]) { const o = foe('iron', e.x + s * 10, e.y, Math.random() < .5 ? 1 : -1); o.vx = s * 220; o.vy = -280; o.stun = .9; o.face = s; } burst(e.x, e.y, e.t === 'crate' ? 10 : 18, c, 280); burst(e.x, e.y, 6, 0, 200, { r: 5 }); ring(e.x, e.y, c, 46); sfx(e.t === 'wood' ? 'wood' : e.t === 'rubber' ? 'boing' : 'boom'); shake(5);
  if (PT[e.t]) { G.kills++; G.combo = G.comboT > 0 ? G.combo + 1 : 1; G.comboT = 1.2; const s = PT[e.t] * G.combo; G.score += s; word(e.x, e.y - 20, (G.combo > 1 ? G.combo + '連 ' : '') + '+' + s, c); }
  if (e.pole) for (let i = 0; i < 2; i++) G.items.push({ k: 'scrap', x: e.x, y: e.y, vx: R(-90, 90), vy: R(-220, -80), fall: true, ph: R(0, 6) }); else if (Math.random() < .14) G.items.push({ k: 'bat', x: e.x, y: e.y, vx: 0, vy: -150, fall: true, ph: 0 });
}
const aim = (from, max, ok) => { let b = null, bd = max; for (const e of G.es) { if (!live(e) || e.held || e.flung > 0 || e.st === 'die' || e.st === 'in' || e.st === 'wait' || e.st === 'warn' || !ok(e)) continue; const dx = e.x - from.x; if (dx * G.p.face < -10 && !e.boss) continue; const d = dist(e, from); if (d < bd) { bd = d; b = e; } } return b; };
function onSwitch() {
  const p = G.p; setPole(p.pole); sfx(p.pole > 0 ? 'n' : 's'); ring(p.x, p.y, p.pole, 44, .3); const held = G.es.filter(e => e.held);
  for (const e of held) {
    e.held = false; const t = aim(p, 440, o => o.t !== 'crate'), tx = t ? t.x - e.x : p.face * 100, ty = t ? t.y - e.y : -6, d = Math.hypot(tx, ty) || 1; e.vx = tx / d * 680; e.vy = ty / d * 680; e.flung = 1; e.aim = t; ring(e.x, e.y, p.pole, 70); sfx('throw'); G.stop = .04; shake(4); G.threw = true;
  }
  for (const e of G.es) if (e.t === 'mirror' && !e.held) e.mt = .7;   // ものまね兵は少し遅れて同じ色になる
  for (const e of G.es) if (iron(e) && live(e) && !e.flung && e.pole === p.pole && dist(e, p) < 80) { e.vx = Math.sign(e.x - p.x || 1) * 330; e.vy = -160; e.stun = .8; }
  if (!held.length && G.scrap) { const t = aim(p, 340, e => e.t !== 'crate' && (!iron(e) || e.t === 'drone' || e.t === 'mirror' || e.pole === p.pole)); if (t) { const n = Math.min(P.scrapShot, G.scrap); G.scrap -= n; for (let i = 0; i < n; i++) G.sh.push({ x: p.x, y: p.y - 8 + i * 8, t, v: 620 - i * 70, life: .9, c: p.pole, vx: 0, vy: 0 }); sfx('shot'); } }
}

// ---------- 敵の動き ----------
const over = (e, s) => e.x + e.w / 2 > s.x && e.x - e.w / 2 < s.x + s.w && e.y + e.h / 2 > s.y && e.y - e.h / 2 < s.y + s.h;
let near = [];
function walk(e, dt, g = 1300) {
  e.vy = Math.min(760, e.vy + g * dt); e.x += e.vx * dt; let w = 0; for (const s of near) if (over(e, s)) { w = Math.sign(e.vx); e.x = e.vx > 0 ? s.x - e.w / 2 : s.x + s.w + e.w / 2; }
  e.y += e.vy * dt; e.ground = false; for (const s of near) if (over(e, s)) { if (e.vy > 0) { e.y = s.y - e.h / 2; e.ground = true; } else e.y = s.y + s.h + e.h / 2; e.vy = 0; } return w;
}
const edge = e => !near.some(s => s.x < e.x + e.face * (e.w / 2 + 8) && s.x + s.w > e.x + e.face * (e.w / 2 + 8) && s.y > e.y && s.y < e.y + e.h / 2 + 30);
const bolt = (e, a, pole, v = 190) => G.bl.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, pole, own: e, life: 5 });
const BOX = (a, w, h, b) => Math.abs(a.x - b.x) < (w + b.w) / 2 && Math.abs(a.y - b.y) < (h + b.h) / 2;
function foes(dt) {
  const p = G.p, sp = loopSpd(loop()); let hn = 0;
  for (const e of G.es) {
    if (!live(e)) continue; e.hit -= dt; e.ph += dt; if (e.boss) { bosses(e, dt); continue; } if (Math.abs(e.x - p.x) > G.W + 120) continue; if (G.n >= 0 && !G.seen[e.t] && TIPS[e.t] && !G.msg && e.x > G.cam.x + 30 && e.x < G.cam.x + G.W - 30) { G.seen[e.t] = 1; say(...TIPS[e.t], 3.2); G.on('seen', e.t); } near = G.L.solids.filter(s => s.x < e.x + 140 && s.x + s.w > e.x - 140);
    if (e.flung > 0) {
      e.flung -= dt; if (e.aim && live(e.aim)) { const d = dist(e, e.aim) || 1; e.vx += ((e.aim.x - e.x) / d * 680 - e.vx) * dt * 9; e.vy += ((e.aim.y - e.y) / d * 680 - e.vy) * dt * 9; } else e.vy += 260 * dt;
      e.x += e.vx * dt; e.y += e.vy * dt; part(e.x, e.y, { c: e.pole, d: .25, r: 6 }); let done = e.flung <= 0 || near.some(s => over(e, s));
      for (const o of G.es) if (o !== e && live(o) && !o.held && !(o.flung > 0) && BOX(e, e.w + 6, e.h + 6, o)) { damage(o, DMG.throw); done = true; } if (done) { G.stop = .04; kill(e); } continue;
    }
    if (e.t === 'flip') { e.sw = (e.sw ?? 2.4) - dt; if (e.sw <= 0) { e.sw = 2.4; e.pole *= -1; ring(e.x, e.y, e.pole, 40); if (e.held) { e.held = false; e.stun = .6; hurt(Math.sign(p.x - e.x) || 1); } } }
    const d = dist(e, p);
    if (e.held) {
      if (e.pole === p.pole) { e.held = false; continue; } e.heldT += dt; const i = hn++; e.x += (p.x + p.face * (22 + i * 13) - e.x) * Math.min(1, dt * 22); e.y += (p.y - 2 - i * 5 - e.y) * Math.min(1, dt * 22);
      if (e.t !== 'crate' && e.heldT > P.holdMax) { e.held = false; e.stun = .9; e.vx = p.face * 260; e.vy = -200; e.pole *= -1; hurt(-p.face); } continue;
    }
    if (e.t === 'mirror') { if (e.mt === undefined) { e.mt = 0; e.pole = p.pole; } if (e.mt > 0) { e.mt -= dt; if (e.mt <= 0) { e.pole = p.pole; ring(e.x, e.y, e.pole, 36); } } }
    if (e.t === 'shield') { if (d < 200 && e.stun <= 0) e.face = Math.sign(p.x - e.x) || 1; if (Math.sign(p.x - e.x) === e.face && d < 140 && p.pole === -e.sp && G.phase === 'play' && G.es.filter(o => o.held).length < 3) { e.rip = (e.rip || 0) + dt; if (e.rip > .45) { e.t = 'wood'; e.hp = 2; e.stun = .8; const c = foe('crate', e.x + e.face * 16, e.y, e.sp); c.held = true; c.heldT = 0; sfx('stick'); ring(e.x, e.y, e.sp, 50); continue; } } else e.rip = 0; }
    e.tug = 0; if (e.t === 'shield' && e.rip > 0) e.tug = 1; if (e.t === 'heavy' && G.phase === 'play' && G.inv < P.inv - .3) { if (e.pole === -p.pole && d < 170) { p.vx += (e.x - p.x) / d * 620 * dt; e.tug = 1; } else if (e.pole === p.pole && d < 80) p.vx += (p.x - e.x) / d * 1500 * dt; }
    if (iron(e) && e.pole === -p.pole && d < 150 && G.phase === 'play' && G.inv < P.inv - .3) { const a = 2300; e.vx += (p.x - e.x) / d * a * dt; e.vy += ((p.y - e.y) / d * a - 900) * dt; e.vx *= 1 - dt * 3; e.pull = .1; if (d < 32 && G.es.filter(o => o.held).length < 3) { e.held = true; e.heldT = 0; e.vx = e.vy = 0; sfx('stick'); continue; } } else e.pull = 0;
    if (iron(e) && e.pole === p.pole && d < 56) { e.vx += Math.sign(e.x - p.x || 1) * 1500 * dt; e.stun = Math.max(e.stun, .15); }
    e.stun -= dt; e.tm -= dt; const calm = e.stun <= 0 && !e.pull;
    if (e.t === 'swoop') {
      if (e.st === 'dive') { e.x += e.vx * dt; e.y += e.vy * dt; part(e.x, e.y, { c: e.pole, d: .2, r: 4 }); if (G.phase === 'play' && BOX(p, P.w, P.h, e) && !(p.vy > 40 && p.y + 8 < e.y)) hurt(Math.sign(p.x - e.x) || 1); if (e.tm < 0 || e.y > GY - 14 || near.some(s => over(e, s))) { e.st = 'up'; e.tm = 1.4; } }
      else { if (e.st === 'aim') { e.x += Math.sin(G.t * 60) * .8; if (e.tm < 0 && calm) { const q = Math.hypot(p.x - e.x, p.y - e.y) || 1; e.vx = (p.x - e.x) / q * 330 * sp; e.vy = (p.y - e.y) / q * 330 * sp; e.st = 'dive'; e.tm = 1; sfx('swish'); } } else if (calm) { e.vx += (Math.cos(e.ph) * 30 - e.vx) * dt * 3; e.vy += ((e.y0 + Math.sin(e.ph * 2) * 10 - e.y) * 2 - e.vy) * dt * 4; e.face = Math.sign(p.x - e.x) || 1; if (e.tm < 0 && d < 260 && p.y > e.y + 20) { e.st = 'aim'; e.tm = .5; } else if (e.st === 'up' && e.tm < 0) e.st = ''; } e.x += e.vx * dt; e.y += e.vy * dt; if (near.some(s => over(e, s))) { e.x -= e.vx * dt; e.y -= e.vy * dt; e.vx *= -.4; e.vy *= -.4; } }
      if (iron(e) && BOX(p, P.w, P.h, e) && p.vy > 40 && p.y + 8 < e.y && G.phase === 'play') { p.vy = -520; damage(e, 1); } continue;
    }
    if (e.t === 'jelly') {
      e.zt = (e.zt ?? R(1, 2.6)) - dt; if (e.zt < 0) { e.zap = .5; e.zt = 2.6 / sp; if (d < 400) sfx('zap'); } e.zap = Math.max(0, (e.zap || 0) - dt); e.warn = e.zt < .6;
      e.vx += ((d < 300 ? Math.sign(p.x - e.x) * 45 : 0) - e.vx) * dt; e.vy = (e.y0 + Math.sin(e.ph * 1.6) * 14 - e.y) * 2; e.x += e.vx * dt; e.y += e.vy * dt; if (e.zap > 0 && d < 72 && G.phase === 'play') hurt(Math.sign(p.x - e.x) || 1);
    }
    else if (e.t === 'sniper') { e.face = Math.sign(p.x - e.x) || 1; e.vx = 0; walk(e, dt); if (e.st === 'aim') { if (e.tm > .28) e.ang = Math.atan2(p.y - 4 - (e.y - 8), p.x - e.x); if (e.tm < 0) { G.bl.push({ x: e.x + Math.cos(e.ang) * 16, y: e.y - 8 + Math.sin(e.ang) * 16, vx: Math.cos(e.ang) * 520 * sp, vy: Math.sin(e.ang) * 520 * sp, pole: e.pole, own: e, life: 2, fast: true }); e.st = ''; e.tm = R(2.4, 3.2) / sp; sfx('shot'); } } else if (e.tm < 0 && d < 430 && e.stun <= 0) { e.st = 'aim'; e.tm = .95; sfx('warn'); } }
    else if (e.t === 'mine') {
      if (d < 150 && G.phase === 'play' && G.inv < P.inv - .3) { const k = e.pole === -p.pole ? 520 : -1500 * (1 - d / 150); e.vx += (p.x - e.x) / d * k * dt; e.vy += (p.y - e.y) / d * k * dt; e.tug = e.pole === -p.pole ? 1 : 0; }
      e.vy += ((e.y0 + Math.sin(e.ph * 2) * 8 - e.y) * 3 - e.vy) * dt * (d < 150 ? .4 : 2); e.vx -= e.vx * dt * 1.2; const v = Math.hypot(e.vx, e.vy); if (v > 430) { e.vx *= 430 / v; e.vy *= 430 / v; } if (v > 240) e.armed = .35; e.armed = (e.armed || 0) - dt;
      e.x += e.vx * dt; e.y += e.vy * dt; if (near.some(s => over(e, s))) { if (e.armed > 0) { kill(e); continue; } e.x -= e.vx * dt; e.y -= e.vy * dt; e.vx *= -.5; e.vy *= -.5; }
      if (e.armed > 0 && G.es.some(o => o !== e && live(o) && !o.held && o.t !== 'mine' && BOX(e, e.w, e.h, o))) { kill(e); continue; }
      if (G.phase === 'play' && BOX(p, P.w, P.h, e)) kill(e); continue;
    }
    else if (e.t === 'turret') { e.face = Math.sign(p.x - e.x) || 1; e.aim = Math.atan2(p.y - 6 - e.y, p.x - e.x); e.rec = Math.max(0, (e.rec || 0) - dt); if (e.tm < 0 && d < 380 && e.stun <= 0) { e.tm = 2.5 / sp; bolt(e, e.aim, e.pole, 175 * sp); e.rec = .2; sfx('bolt'); } e.vx = 0; walk(e, dt); }
    else if (e.t === 'drone') {
      if (calm) { e.vx += (Math.cos(e.ph) * 30 - e.vx) * dt * 3; e.vy += ((e.y0 + Math.sin(e.ph * 2) * 14 - e.y) * 2 - e.vy) * dt * 4; e.face = Math.sign(p.x - e.x) || 1; if (e.tm < 0 && d < 400) { e.tm = 2.6 / sp; bolt(e, Math.atan2(p.y - e.y, p.x - e.x), e.pole, 185 * sp); sfx('bolt'); } }
      e.x += e.vx * dt; e.y += e.vy * dt; if (near.some(s => over(e, s))) { e.x -= e.vx * dt; e.y -= e.vy * dt; e.vx *= -.4; e.vy *= -.4; }
    } else if (e.t === 'rubber') { if (e.ground) { e.sq = .18; e.vy = -430; e.vx = (d < 330 ? Math.sign(p.x - e.x) : e.face) * 85 * sp; e.face = Math.sign(e.vx); if (edge({ ...e, x: e.x + e.face * 45 })) e.vx = 0; if (d < 300) sfx('boing'); } e.sq = Math.max(0, (e.sq || 0) - dt); if (walk(e, dt)) e.face *= -1; }
    else {
      if (e.t === 'crate') { e.vx *= 1 - dt * (e.ground && !e.pull ? 8 : 1); }
      else if (calm && e.ground) {
        let v = e.t === 'wood' ? 42 : e.t === 'heavy' ? 26 : 52;
        if (e.t === 'wood') { if (e.st === 'wind') { v = 0; if (e.tm < 0) { e.st = 'dash'; e.tm = .55; sfx('swish'); } } else if (e.st === 'dash') { v = 250; if (e.tm < 0) { e.st = ''; e.tm = R(1, 1.8); } } else if (d < 170 && Math.abs(p.y - e.y) < 50 && e.tm < 0) { e.st = 'wind'; e.tm = .5; e.face = Math.sign(p.x - e.x) || 1; } }
        if (edge(e)) { if (e.st === 'dash') { e.st = ''; e.tm = 1; } e.face *= -1; } e.vx = e.face * v * sp;
      } if (walk(e, dt) && e.t !== 'crate' && calm) e.face *= -1;
    }
    if (e.y > 440) { e.hp = 0; continue; }
    if (G.phase !== 'play' || !BOX(p, P.w, P.h, e)) continue; const top = p.vy > 40 && p.y + 8 < e.y;
    if (e.t === 'crate') { if (e.pole === p.pole && top) { p.vy = -560; sfx('launch'); } }
    else if (iron(e)) { if (top) { p.vy = -520; p.cut = false; sfx('launch'); ring(p.x, p.y + 14, p.pole, 40); if (e.t === 'drone') damage(e, 1); else e.stun = .8; } }
    else if (top) { const v = p.vy; p.cut = false; if (e.t === 'rubber') { p.vy = -640; sfx('boing'); damage(e, v < 590 ? 1 : 9); } else { p.vy = inp.j ? -470 : -350; damage(e, 1); } } else if (e.st !== 'wind') hurt(Math.sign(p.x - e.x) || 1);
  }
  G.es = G.es.filter(live);
}

// ---------- ボス ----------
function bossStart() {
  const b = G.L.boss; G.es = G.es.filter(o => o.held); G.items = G.items.filter(i => i.x > b.x); G.bl = [];   // 置いてきた敵は消す（ボス部屋の数に入れない）
  const e = foe(b.kind, b.x + b.w * .68, b.kind === 'giant' ? GY - 65 : -120, 1); e.boss = true; e.hp = e.max = Math.round(BOSS_HP[b.kind] * loopHp(loop())); e.st = 'in'; e.tm = 1.8; e.drop = 2; G.boss = e; G.locked = true; if (b.kind === 'giant') e.x = b.x + b.w - 70;
  G.gates = [{ x: b.x - 26, y: -600, w: 26, h: 900, pole: 0, k: 'gate' }, { x: b.x + b.w, y: -600, w: 26, h: 900, pole: 0, k: 'gate' }]; G.L.solids.push(...G.gates); G.L.cps.push(b.x + 60); G.cp = G.L.cps.length - 1; say(info().bossName, info().tip, 3.4); music('boss'); sfx('gate');
}
function drop(kinds) { const b = G.L.boss; if (G.es.filter(o => !o.boss).length > 4) return; const t = kinds[Math.random() * kinds.length | 0], x = b.x + R(90, b.w - 90); if (t === 'scrap') { for (let i = 0; i < 5; i++) if (G.items.length < 14) G.items.push({ k: 'scrap', x: x + i * 14 - 28, y: -20 - i * 12, vx: 0, vy: 0, fall: true, ph: i }); } else foe(t, x, -30, Math.random() < .5 ? 1 : -1).tm = 2; }
function bosses(e, dt) {
  const p = G.p, b = G.L.boss, sp = loopSpd(loop()) * (e.hp < e.max * .4 ? 1.25 : 1), l = b.x + e.w / 2 + 8, r = b.x + b.w - e.w / 2 - 8; e.tm -= dt; e.stun -= dt; const touch = k => { if (BOX(p, P.w, P.h, { ...e, w: e.w * k, h: e.h * k })) hurt(Math.sign(p.x - e.x) || 1); };
  if (e.st === 'die') { e.ph += dt; if (Math.random() < dt * 22) { const x = e.x + R(-e.w, e.w) / 2, y = e.y + R(-e.h, e.h) / 2; burst(x, y, 8, Math.random() < .5 ? 1 : -1); ring(x, y, 0, 40); sfx('boom'); shake(6); } if (e.tm < 0) { e.hp = 0; burst(e.x, e.y, 60, 1, 460); burst(e.x, e.y, 60, -1, 460); ring(e.x, e.y, 1, 200, .6); ring(e.x, e.y, -1, 260, .7); shake(16); G.score += 2000 + loop() * 500; G.boss = null; G.locked = false; G.L.solids = G.L.solids.filter(s => !G.gates.includes(s)); G.items.push({ k: 'bat', x: b.x + b.w + 80, y: GY - 18, ph: 0 }); say(info().bossName + ' 撃破', '右へ進もう'); sfx('clear'); music(G.n % AREAS.length); } return; }
  e.drop -= dt;
  if (e.t === 'press') {
    if (e.drop < 0 && e.st !== 'in') { e.drop = 3.1; drop(['crate', 'crate', 'crate', 'iron', 'scrap']); }
    if (e.st === 'in') { e.y += (70 - e.y) * dt * 3; if (e.tm < 0) { e.st = 'aim'; e.tm = 2.2; } }
    else if (e.st === 'aim') { e.y += (70 - e.y) * dt * 4; e.x += Math.max(-170 * sp, Math.min(170 * sp, (p.x - e.x) * 4)) * dt; e.x = Math.max(l, Math.min(r, e.x)); if (e.tm < 0) { e.st = 'shake'; e.tm = .6 / sp; sfx('warn'); } }
    else if (e.st === 'shake') { if (e.tm < 0) { e.st = 'fall'; e.vy = 300; } }
    else if (e.st === 'fall') { e.vy += 2600 * dt; e.y += e.vy * dt; touch(.95); if (e.y > GY - e.h / 2) { e.y = GY - e.h / 2; e.st = 'rest'; e.tm = 1.5 / sp; shake(14); sfx('slam'); for (const d of [-1, 1]) G.bl.push({ wave: true, x: e.x + d * e.w / 2, y: GY - 12, vx: d * 250 * sp, vy: 0, pole: 0, own: e, life: 3 }); burst(e.x, GY, 20, 0, 300); e.pole *= -1; } }
    else if (e.st === 'rest') { if (BOX(p, P.w, P.h, e)) { if (p.y < e.y - 30) { p.vy = -480; } else p.x = e.x + (Math.sign(p.x - e.x) || 1) * (e.w / 2 + 9); } if (e.tm < 0) { e.st = 'aim'; e.tm = R(1.5, 2.5) / sp; } }
  } else if (e.t === 'giant') {
    if (e.drop < 0 && e.st !== 'in') { e.drop = 2.9; drop(['scrap', 'scrap', 'iron', 'iron', 'crate']); }
    if (e.st === 'in') { if (e.tm < 0) { e.st = 'walk'; e.tm = 1.5; } }
    else if (e.st === 'walk') { e.face = Math.sign(p.x - e.x) || 1; e.x += e.face * 62 * sp * dt; if (BOX(p, P.w, P.h, { ...e, w: e.w * .7, h: e.h * .7 }) && p.y > e.y - 40) { p.x = e.x + (Math.sign(p.x - e.x) || 1) * (e.w * .35 + 9); p.vx = 0; } if (e.tm < 0) { const d = Math.abs(p.x - e.x); e.st = d < 150 ? 'smash' : Math.random() < .55 ? 'throw' : 'charge'; e.tm = e.st === 'smash' ? .75 / sp : e.st === 'charge' ? 1.15 / sp : .7 / sp; e.done = false; sfx('warn'); } }
    else if (e.st === 'smash') { if (e.tm < 0 && !e.done) { e.done = true; shake(12); sfx('slam'); burst(e.x + e.face * 85, GY, 18, 0, 300); if (Math.abs(p.x - e.x - e.face * 75) < 70 && p.y > GY - 95) hurt(e.face); } if (e.tm < -.7) { e.st = 'walk'; e.tm = R(.8, 1.6); } }
    else if (e.st === 'throw') { if (e.tm < 0 && !e.done) { e.done = true; sfx('swish'); for (let i = 0; i < 2 + (e.hp < e.max / 2); i++) G.bl.push({ log: true, x: e.x, y: e.y - 60, vx: (p.x - e.x) * (.75 + i * .3), vy: -430 - i * 40, pole: 0, own: e, life: 4 }); } if (e.tm < -.5) { e.st = 'walk'; e.tm = R(.8, 1.6); } }
    else if (e.st === 'charge') { if (e.tm < 0) { e.x += e.face * 330 * sp * dt; part(e.x - e.face * 30, GY - 4, { c: 0, d: .4, r: 5, vy: -40 }); touch(.8); if (e.x < l || e.x > r) { shake(12); sfx('slam'); e.st = 'dizzy'; e.tm = 2.4; } } }
    else if (e.st === 'dizzy') { if (e.tm < 0) { e.st = 'walk'; e.tm = 1; } } e.x = Math.max(l, Math.min(r, e.x));
    if (e.st !== 'in' && BOX(p, P.w, P.h, e) && p.vy > 60 && p.y < e.y - 48) { p.vy = -520; damage(e, e.st === 'dizzy' ? 3 : DMG.stomp); }
  } else if (e.t === 'crane') {
    // クレーン王：レールを動く大磁石。下にいると、ちがう色なら吸い上げ、同じ色なら押し下げる。箱を落とし、ときどき自分も落ちてくる
    const top = 112, dx = p.x - e.x, onMag = BOX(p, P.w, P.h, { ...e, h: e.h * .9 });
    if (e.drop < 0 && e.st !== 'in') { e.drop = 4.2; drop(['scrap', 'iron', 'scrap']); }
    if (e.st !== 'fall' && e.st !== 'rest' && e.st !== 'in') { e.fl = (e.fl ?? 3.4) - dt; e.warn = e.fl < .7; if (e.fl < 0) { e.fl = 3.4 / sp; e.pole *= -1; ring(e.x, e.y + 20, e.pole, 80); sfx(e.pole > 0 ? 'n' : 's'); } } else e.warn = false;
    e.tug = 0; if (e.st !== 'in' && e.st !== 'rest' && Math.abs(dx) < 66 && p.y > e.y && G.phase === 'play' && G.inv < P.inv - .3) { if (e.pole === -p.pole) { p.vy -= 2500 * dt; e.tug = 1; } else p.vy += 900 * dt; }
    if (e.st === 'in') { e.y += (top - e.y) * dt * 3; if (e.tm < 0) { e.st = 'move'; e.tm = 2; e.fl = 3.4; } }
    else if (e.st === 'move') { e.y += (top - e.y) * dt * 4; e.x += Math.max(-125 * sp, Math.min(125 * sp, dx * 3)) * dt; e.x = Math.max(l, Math.min(r, e.x)); if (onMag) hurt(Math.sign(dx) || 1); if (e.tm < 0) { e.st = Math.random() < .55 ? 'carry' : 'shake'; e.tm = e.st === 'shake' ? .7 / sp : .45; sfx('warn'); } }
    else if (e.st === 'carry') { if (e.tm < 0) { G.bl.push({ box: true, x: e.x, y: e.y + 34, vx: 0, vy: 40, pole: 0, cp: Math.random() < .5 ? 1 : -1, own: e, life: 4 }); sfx('swish'); e.st = 'move'; e.tm = R(1.5, 2.4) / sp; } }
    else if (e.st === 'shake') { if (e.tm < 0) { e.st = 'fall'; e.vy = 200; } }
    else if (e.st === 'fall') { e.vy += 2400 * dt; e.y += e.vy * dt; if (onMag) hurt(Math.sign(dx) || 1); if (e.y > GY - e.h / 2) { e.y = GY - e.h / 2; e.st = 'rest'; e.tm = 1.9 / sp; shake(12); sfx('slam'); burst(e.x, GY, 16, 0, 260); } }
    else if (e.st === 'rest') { if (onMag) { if (p.vy > 60 && p.y < e.y - 14) { p.vy = -520; damage(e, 2); ring(p.x, p.y + 14, 0, 50); } else p.x = e.x + (Math.sign(dx) || 1) * (e.w / 2 + 9); } if (e.tm < 0) { e.st = 'move'; e.tm = R(1.8, 2.8) / sp; } }
  } else if (e.t === 'snake') {
    // 雷蛇：頭のあとを胴体がついてくる。胴体は自分と同じ色なら押すだけ、ちがう色なら痛い。ときどき全部が同じ色になる
    (e.tr ||= []).unshift([e.x, e.y]); if (e.tr.length > 90) e.tr.length = 90;
    if (e.drop < 0 && e.st !== 'in') { e.drop = 4.4; drop(['crate', 'scrap', 'iron']); }
    if (e.st !== 'in') { if (!e.surge) { e.sg = (e.sg ?? 6) - dt; if (e.sg < 0) { e.surge = 2.9; e.sp0 = Math.random() < .5 ? 1 : -1; sfx('warn'); } } else { e.surge -= dt; if (e.surge <= 0) { e.surge = 0; e.sg = R(5.5, 7.5) / sp; } } }
    if (e.st === 'in' || e.tm < 0 || Math.hypot(e.gx - e.x, e.gy - e.y) < 26) { if (e.st === 'in' && e.tm > 0) { e.gx = b.x + b.w * .6; e.gy = 130; } else { e.st = 'move'; e.dive = Math.random() < .35; e.gx = e.dive ? p.x : b.x + R(70, b.w - 70); e.gy = e.dive ? Math.min(GY - 30, p.y) : R(90, 230); e.tm = R(1.4, 2.4) / sp; } }
    const sv = (e.dive ? 250 : 165) * sp, gd = Math.hypot(e.gx - e.x, e.gy - e.y) || 1; e.vx = (e.vx || 0) + ((e.gx - e.x) / gd * sv - (e.vx || 0)) * dt * 2.6; e.vy += ((e.gy - e.y) / gd * sv - e.vy) * dt * 2.6; e.x += e.vx * dt; e.y += e.vy * dt; e.x = Math.max(b.x + 30, Math.min(b.x + b.w - 30, e.x)); e.y = Math.min(GY - 24, e.y);
    if (e.st === 'move') { e.fire = (e.fire ?? 2) - dt; if (e.fire < 0) { e.fire = 2.5 / sp; const a = Math.atan2(p.y - e.y, p.x - e.x); for (const d of [-.2, 0, .2]) bolt(e, a + d, e.pole, 190 * sp); e.pole *= -1; sfx('bolt'); } }
    touch(.85); e.segs = [];
    for (let i = 1; i <= 8; i++) {
      const q = e.tr[Math.min(e.tr.length - 1, i * 9)], pole = e.surge && e.surge < 2.3 ? e.sp0 : i % 2 ? 1 : -1, sg = { x: q[0], y: q[1], pole, r: 15 - i * .6 }; e.segs.push(sg);
      if (G.phase === 'play' && Math.hypot(p.x - sg.x, p.y - sg.y) < sg.r + 11) { if (pole === -p.pole) hurt(Math.sign(p.x - sg.x) || 1); else if (G.inv <= 0) { p.vx = (Math.sign(p.x - sg.x) || 1) * 260; p.vy = Math.min(p.vy, -200); } }
    }
  } else if (e.t === 'golem') {
    // 鉄塊ゴーレム：まわりのブロックは、ちがう色なら引きはがして持てる。ブロックが5つ以下になると本体に効く。着地のあとはふらつく
    if (!e.blocks) e.blocks = Array.from({ length: 8 }, (_, i) => ({ a: i / 8 * 6.283, pole: i % 2 ? 1 : -1, on: true, rip: 0 }));
    if (e.drop < 0 && e.st !== 'in') { e.drop = 5; drop(['scrap', 'iron']); }
    if (e.st !== 'in' && e.st !== 'dizzy') { e.rg = (e.rg ?? 6) - dt; if (e.rg < 0) { e.rg = 5 / sp; const q = e.blocks.find(q => !q.on); if (q) { q.on = true; q.pole = Math.random() < .5 ? 1 : -1; ring(q.x || e.x, q.y || e.y, q.pole, 30); } } }
    const nh = G.es.filter(o => o.held).length;
    for (const q of e.blocks) { q.x = e.x + Math.cos(q.a + e.ph * .5) * 52; q.y = e.y + Math.sin(q.a + e.ph * .5) * 52; q.tug = 0; if (!q.on) continue; if (e.st !== 'in' && q.pole === -p.pole && Math.hypot(p.x - q.x, p.y - q.y) < 190 && nh < 3 && G.phase === 'play' && G.inv < P.inv - .3) { q.rip += dt; q.tug = 1; if (q.rip > .4) { q.on = false; q.rip = 0; const c = foe('crate', q.x, q.y, q.pole); c.held = true; c.heldT = 0; sfx('stick'); ring(q.x, q.y, q.pole, 40); break; } } else q.rip = Math.max(0, q.rip - dt); }
    const fy = GY - e.h / 2;
    if (e.st === 'in') { e.vy += 1800 * dt; e.y += e.vy * dt; if (e.y > fy) { e.y = fy; e.vy = 0; shake(14); sfx('slam'); e.st = 'walk'; e.tm = 1.6; } }
    else if (e.st === 'walk') { e.face = Math.sign(p.x - e.x) || 1; e.x += e.face * 40 * sp * dt; e.x = Math.max(l, Math.min(r, e.x)); if (BOX(p, P.w, P.h, { ...e, w: e.w * .7, h: e.h * .7 }) && p.y > e.y - 30) { p.x = e.x + (Math.sign(p.x - e.x) || 1) * (e.w * .35 + 9); p.vx = 0; } if (e.tm < 0) { e.st = 'crouch'; e.tm = .55 / sp; sfx('warn'); } }
    else if (e.st === 'crouch') { if (e.tm < 0) { e.st = 'hop'; e.vy = -640; e.vx = Math.max(-260, Math.min(260, (p.x - e.x) * 1.1)); } }
    else if (e.st === 'hop') { e.vy += 1800 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.x = Math.max(l, Math.min(r, e.x)); touch(.75); if (e.y > fy) { e.y = fy; shake(14); sfx('slam'); burst(e.x, GY, 20, 0, 300); for (const s of [-1, 1]) G.bl.push({ wave: true, x: e.x + s * e.w / 2, y: GY - 12, vx: s * 230 * sp, vy: 0, pole: 0, own: e, life: 3 }); e.st = 'dizzy'; e.tm = 1.4; } }
    else if (e.st === 'dizzy') { if (e.tm < 0) { e.st = 'walk'; e.tm = R(1.8, 2.8) / sp; } }
  } else if (e.t === 'train') {
    // 暴走列車：右から走ってきて部屋を走りぬける。3回に1回、まん中で止まる（そのあいだはダメージ2倍）
    const lx = b.x - 280, rx = b.x + b.w + 280, cm = b.x + b.w / 2, fy = GY - e.h / 2;
    if (e.drop < 0 && e.st !== 'in') { e.drop = 4; drop(['scrap', 'iron', 'scrap']); }
    if (e.st === 'in') { e.x = rx; e.y = fy; e.st = 'wait'; e.tm = 1.4; e.runs = 0; }
    else if (e.st === 'wait') { e.x = rx; if (e.tm < 0) { e.st = 'warn'; e.tm = 1.3 / sp; sfx('horn'); } }
    else if (e.st === 'warn') { if (e.tm < 0) { e.st = 'run'; e.v = 560 * sp; e.runs++; e.brake = e.runs % 3 === 0; } }
    else if (e.st === 'run' || e.st === 'go') { if (e.st === 'go') e.v = Math.min(560 * sp, e.v + 700 * dt); if (e.brake && e.st === 'run' && e.x < cm + 140) { e.v -= 1500 * dt; if (e.v <= 0) { e.v = 0; e.st = 'dizzy'; e.tm = 2.8; shake(10); sfx('slam'); } } e.x -= e.v * dt; if (e.v > 300 && Math.random() < dt * 30) part(e.x + e.w / 2, GY - 6, { c: 0, vx: R(40, 160), vy: R(-80, -20), d: .4, r: 3 }); if (e.x < lx) { e.st = 'wait'; e.tm = R(.6, 1.4) / sp; } }
    else if (e.st === 'dizzy') { if (e.tm < 0) { e.st = 'go'; e.v = 0; sfx('horn'); } }
    if (e.st === 'run' || e.st === 'go' || e.st === 'dizzy') { const on = BOX(p, P.w, P.h, e); if (on && p.vy > 40 && p.y < e.y - e.h / 2 + 4) { p.vy = -540; damage(e, 1); ring(p.x, p.y + 14, 0, 50); } else if (on && e.st !== 'dizzy' && e.v > 80) hurt(-1); else if (on) p.x = e.x + (Math.sign(p.x - e.x) || 1) * (e.w / 2 + 9); }
  } else if (e.t === 'ship') {
    // 磁力戦艦：空を行き来して機雷と弾を落とす。機雷を押し返してぶつけるか、甲板にふみつける
    if (e.st === 'in') { e.y += (124 - e.y) * dt * 2; if (e.tm < 0) { e.st = 'fly'; e.tm = 1.6; } }
    else { e.f2 = (e.f2 || 0) + dt * sp; const tx = b.x + b.w / 2 + Math.sin(e.f2 * .45) * (b.w / 2 - 130); e.x += (tx - e.x) * Math.min(1, dt * 1.5); e.y = 124 + Math.sin(e.f2 * 1.3) * 10;
      if (e.tm < 0) { e.tm = 2.6 / sp; const ms = G.es.filter(o => o.t === 'mine'); if (Math.random() < .6 && ms.length < 2) { e.mp = ms.length ? ms[0].pole : -(e.mp || 1); const m = foe('mine', e.x + R(-50, 50), e.y + 34, e.mp); m.y0 = R(200, 250); m.vy = 140; sfx('swish'); } else { const a = Math.atan2(p.y - e.y, p.x - e.x); e.sp = -(e.sp || 1); for (const d of [-.25, 0, .25]) bolt(e, a + d, e.sp, 180 * sp); sfx('bolt'); } }
      const on = BOX(p, P.w, P.h, { ...e, h: e.h * .8 }); if (on && p.vy > 40 && p.y < e.y - 14) { p.vy = -560; damage(e, 3); ring(p.x, p.y + 14, 0, 50); } else if (on) hurt(Math.sign(p.x - e.x) || 1); }
  } else if (e.t === 'core') {
    if (e.drop < 0 && e.st !== 'in') { e.drop = 5; drop(['crate', 'scrap']); }
    if (e.st === 'in') { e.y += (110 - e.y) * dt * 3; if (e.tm < 0) { e.st = 'move'; e.tm = 1; e.tx = b.x + 350; e.ty = 110; } }
    else if (e.st === 'move') { e.x += (e.tx - e.x) * dt * 2.4 * sp; e.y += (e.ty - e.y) * dt * 2.4 * sp; if (e.tm < 0) { e.st = Math.random() < .3 ? 'dive' : Math.random() < .5 ? 'ring' : 'aimed'; e.tm = .7 / sp; e.c = 0; e.pole = Math.random() < .5 ? 1 : -1; sfx('warn'); } touch(.75); }
    else if (e.st === 'ring') { if (e.tm < 0) { const n = 10, o = e.c * .3; for (let i = 0; i < n; i++) bolt(e, o + i / n * 6.283, e.c % 2 ? -e.pole : e.pole, 165 * sp); sfx('bolt'); e.tm = .95 / sp; if (++e.c > 1) back(e); } touch(.75); }
    else if (e.st === 'aimed') { if (e.tm < 0) { const a = Math.atan2(p.y - e.y, p.x - e.x); for (const d of [-.14, 0, .14]) bolt(e, a + d, e.pole, 220 * sp); sfx('bolt'); e.pole *= -1; e.tm = .75 / sp; if (++e.c > 3) back(e); } touch(.75); }
    else if (e.st === 'dive') { if (e.tm < 0 && !e.c) { e.c = 1; const d = dist(e, p) || 1; e.vx = (p.x - e.x) / d * 430 * sp; e.vy = (p.y - e.y) / d * 430 * sp; sfx('throw'); } if (e.c) { e.x += e.vx * dt; e.y += e.vy * dt; part(e.x, e.y, { c: e.pole, d: .3, r: 12 }); if (e.y > GY - 37 || e.x < l || e.x > r || e.tm < -1.2) { e.x = Math.max(l, Math.min(r, e.x)); e.y = Math.min(GY - 37, e.y); shake(9); sfx('slam'); back(e); e.tm = 1.6; e.ty = 130; } } touch(.8); }
  }
}
const back = e => { const b = G.L.boss; e.st = 'move'; e.tm = R(1.1, 1.8); e.tx = b.x + R(110, b.w - 110); e.ty = R(80, 160); };

// ---------- 1コマ ----------
export function update(dt) {
  G.t += dt; G.shake = Math.max(0, G.shake - dt * 34); G.flash -= dt; if (G.msg) { G.msg.t += dt; if (G.msg.t > G.msg.d) G.msg = null; } for (const f of G.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += (f.g || 0) * dt; } G.fx = G.fx.filter(f => f.t < f.d);
  if (G.phase === 'over') { G.over += dt; if (G.over > 1.3 && !G.done) { G.done = true; G.on('over'); } return; } if (G.phase !== 'play') return;
  if (G.stop > 0) { G.stop -= dt; return; } const p = G.p, L = G.L; G.inv -= dt; G.comboT = (G.comboT || 0) - dt;
  tick(L.solids, G.t, L.zones); for (const z of L.zones) { const g = z.fan ? 'g-fan' : 'g-crush'; if (!G.seen[g] && !G.msg && G.n >= 0 && z.x < G.cam.x + G.W - 60 && z.x + (z.w || 0) > G.cam.x + 60) { G.seen[g] = 1; say(...TIPS[g], 3); G.on('seen', g); } }
  for (const s of L.solids) { const g = s.door ? 'g-door' : s.k === 'p' && s.conv ? 'g-rail' : s.k === 'conv' ? 'g-conv' : s.zap ? 'g-zap' : s.flip ? 'g-flip' : s.mv ? 'g-mv' : ''; if (g && !G.seen[g] && !G.msg && G.n >= 0 && s.x < G.cam.x + G.W - 60 && s.x + s.w > G.cam.x + 60) { G.seen[g] = 1; say(...TIPS[g], 3); G.on('seen', g); } }
  p.ev.length = 0; const ss = L.solids.filter(s => s.mv || s.x < p.x + 260 && s.x + s.w > p.x - 260), hs = L.hooks.filter(h => Math.abs(h.x - p.x) < 260); for (let i = 0; i < 2; i++) { step(p, ss, hs, i ? { ...inp, jp: 0, sw: 0 } : inp, dt / 2, L.zones); } inp.jp = inp.sw = 0;
  for (const e of p.ev) { if (e === 'sw') onSwitch(); else if (e === 'launch') { sfx('launch'); const n = p.ln; ring(p.x - n.nx * 10, p.y - n.ny * 15, p.pole, 60); for (let i = 0; i < 10; i++) part(p.x - n.nx * 8, p.y - n.ny * 15, { c: p.pole, vx: n.nx * R(50, 200) + R(-120, 120), vy: n.ny * R(50, 200) + R(-60, 60), d: .35 }); shake(3); } else if (e === 'land') { sfx('land'); for (const d of [-1, 1]) part(p.x, p.y + 14, { c: 0, vx: d * 70, vy: -20, d: .3 }); } else if (e === 'release') { ring(p.x, p.y, p.pole, 50); sfx('throw'); } else if (e === 'hook' || e === 'stick') sfx('stick'); else if (e === 'jump') sfx('jump'); }
  if (Math.hypot(p.vx, p.vy) > 330 && (G.dust += dt) > .02) { G.dust = 0; part(p.x, p.y, { c: p.pole, d: .28, r: 6 }); }
  if (crushed(p, L.zones)) { const z = L.zones.find(z => z.crush && Math.abs(p.x - z.x) < z.w / 2 + 10); hurt(Math.sign(p.x - z.x) || 1); p.x = z.x + (Math.sign(p.x - z.x) || 1) * (z.w / 2 + 12); }
  if (p.ground && p.gs?.zap && p.gs.on) { hurt(-p.face); for (let i = 0; i < 8; i++) part(p.x + R(-10, 10), p.y + 14, { c: 0, vy: R(-260, -80), vx: R(-80, 80), d: .3 }); sfx('zap'); }
  foes(dt);
  // 弾・鉄くずの弾
  for (const b of G.bl) {
    b.life -= dt; if (b.log) b.vy += 700 * dt; if (b.box) b.vy = Math.min(620, b.vy + 1100 * dt); if (b.pole && !b.fr) { const d = dist(b, p) || 1; if (b.pole === p.pole && d < 50) { b.fr = true; const o = b.own, t = live(o) ? o : null, q = t ? dist(b, t) || 1 : 1; b.vx = t ? (t.x - b.x) / q * 540 : -b.vx * 2; b.vy = t ? (t.y - b.y) / q * 540 : -b.vy * 2; b.life = 2; ring(b.x, b.y, b.pole, 36, .25); sfx('reflect'); } else if (b.pole === -p.pole && d < 130) { b.vx += (p.x - b.x) / d * 160 * dt; b.vy += (p.y - b.y) / d * 160 * dt; } }
    b.x += b.vx * dt; b.y += b.vy * dt; if (!b.wave && L.solids.some(s => b.x > s.x && b.x < s.x + s.w && b.y + (b.box ? 14 : 0) > s.y && b.y < s.y + s.h)) { b.life = 0; burst(b.x, b.y, 5, b.pole, 120); if (b.box) { foe('crate', b.x, b.y - 2, b.cp); shake(5); sfx('slam'); } } if (b.wave && L.boss && (b.x < L.boss.x || b.x > L.boss.x + L.boss.w)) b.life = 0;
    if (b.fr) { for (const e of G.es) if (live(e) && !e.held && BOX(b, 12, 12, e)) { damage(e, DMG.bolt); burst(b.x, b.y, 8, b.pole); b.life = 0; break; } } else if (b.life > 0 && Math.abs(b.x - p.x) < (b.wave ? 18 : b.log || b.box ? 24 : 12) && Math.abs(b.y - p.y) < (b.wave ? 24 : b.log || b.box ? 22 : 17)) { hurt(Math.sign(b.vx) || 1); if (!b.wave) b.life = 0; }
  } G.bl = G.bl.filter(b => b.life > 0);
  for (const s of G.sh) { s.life -= dt; const d = dist(s, s.t) || 1; s.vx = (s.t.x - s.x) / d * s.v; s.vy = (s.t.y - s.y) / d * s.v; s.x += s.vx * dt; s.y += s.vy * dt; part(s.x, s.y, { c: s.c, d: .15, r: 3 }); if (!live(s.t)) s.life = 0; else if (BOX(s, 8, 8, s.t)) { damage(s.t, DMG.scrap); burst(s.x, s.y, 5, s.c, 160); s.life = 0; } } G.sh = G.sh.filter(s => s.life > 0);
  // 拾う
  for (const i of G.items) { const d = dist(i, p); i.ph += dt; if (i.fall) { i.vy += 900 * dt; i.x += i.vx * dt; i.y += i.vy * dt; if (i.y > GY - 12 && L.solids.some(s => s.k !== 'gate' && i.x > s.x && i.x < s.x + s.w && i.y > s.y - 12 && i.y < s.y + 30)) { i.y = GY - 12; i.fall = false; } if (i.y > 450) i.got = true; } const want = i.k === 'scrap' ? G.scrap < P.scrapMax : G.hp < P.hp; if (!want) continue; if (i.k === 'scrap' && d < 95) { i.x += (p.x - i.x) * dt * 9; i.y += (p.y - i.y) * dt * 9; } if (d < 26) { i.got = true; if (i.k === 'scrap') { G.scrap++; G.score += 10; sfx('pick'); } else { G.hp++; sfx('heal'); ring(p.x, p.y, 0, 60); word(p.x, p.y - 24, '回復'); } } } G.items = G.items.filter(i => !i.got);
  // 進み具合
  for (let i = G.cp + 1; i < L.cps.length; i++) if (p.x > L.cps[i] && p.ground) G.cp = i;
  if (p.y > 430) { hurt(0, true); if (G.phase === 'play') { const pole = p.pole; G.p = newPlayer(L.cps[G.cp], GY - 15); G.p.pole = pole; G.inv = 2; for (const e of G.es) e.held = false; } }
  if (L.boss && !G.boss && !G.met && p.x > L.boss.x + 50) { G.met = true; bossStart(); }
  if (p.x > L.exit && (!L.boss || (G.met && !G.boss))) { G.met = false; next(); }
  camera(dt);
}
function camera(dt) {
  const p = G.p, L = G.L, c = G.cam; let x = p.x - G.W * .42 + p.face * 30 + Math.max(-60, Math.min(60, p.vx * .2)), y = Math.min(BASE, p.y - 110); if (G.locked) { const b = L.boss; x = G.W >= b.w + 52 ? b.x + b.w / 2 - G.W / 2 : Math.max(b.x - 26, Math.min(b.x + b.w + 26 - G.W, x)); y = Math.min(BASE, p.y - 50); } else x = Math.max(0, Math.min(L.w - G.W, x));
  c.x += (x - c.x) * Math.min(1, dt * 5); c.y += (y - c.y) * Math.min(1, dt * 5);
}
export const reset = () => { G.met = false; G.boss = null; G.phase = 'title'; };
