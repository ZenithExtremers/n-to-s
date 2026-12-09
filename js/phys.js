// 主人公の動き。描画や敵とは切り離してあるので、tools/check.mjs からも同じ物を使う
import { P } from './data.js';
export const newPlayer = (x, y) => ({ x, y, vx: 0, vy: 0, pole: 1, face: 1, ground: false, gs: null, stuck: null, hook: null, len: 0, lock: null, lockT: 0, detach: 0, coy: 0, buf: 0, cut: false, ev: [] });
const HW = P.w / 2, HH = P.h / 2, hit = (x, y, s) => x + HW > s.x && x - HW < s.x + s.w && y + HH > s.y && y - HH < s.y + s.h;
// 鉄の面との向きとすき間。角では null
export function gap(x, y, s) {
  const l = s.x - (x + HW), r = x - HW - (s.x + s.w), t = s.y - (y + HH), b = y - HH - (s.y + s.h), ox = l < 0 && r < 0, oy = t < 0 && b < 0;
  if (ox && !oy) return t >= 0 ? { nx: 0, ny: -1, d: t } : { nx: 0, ny: 1, d: b };
  if (oy && !ox) return l >= 0 ? { nx: -1, ny: 0, d: l } : { nx: 1, ny: 0, d: r };
  return null;
}
// 時間で変わる足場：極が入れ替わる床（flip）、行き来する床（mv）、電気の床（zap）、ベルトコンベア（conv）
export const CYCLE = 4.8;   // どの動きもこの秒数でひとめぐりする（通れるかの検査で使う）
// 送風機（fan）は上向きの風、プレス（crush）は上から落ちてくる板。どちらも当たり判定のない区域（zones）
export function tick(solids, t, zones = []) {
  for (const z of zones) if (z.crush) { const k = ((t + z.off) % 2.4) / 2.4; z.y = k < .5 ? z.top : k < .62 ? z.top + (GYZ - z.top) * ((k - .5) / .12) ** 2 : k < .8 ? GYZ : GYZ - (GYZ - z.top) * ((k - .8) / .2); z.warn = k > .36 && k < .5; z.hot = k > .56 && k < .8; }
  for (const s of solids) {
    if (s.flip) { const k = (t + s.off) / s.flip, q = s.p0 * (Math.floor(k) % 2 ? -1 : 1); if (s.door) s.dp = q; else s.pole = q; s.warn = k % 1 > 1 - .32 / s.flip; }
    if (s.mv) { const a = (t + s.off) / CYCLE * 6.2832; s.x = s.x0 + (1 - Math.cos(a)) / 2 * s.mv; s.v = Math.sin(a) / 2 * s.mv * 6.2832 / CYCLE; }
    if (s.zap) { const k = ((t + s.off) % 2.4) / 2.4; s.on = k < .42; s.warn = k > .82; }
  }
}
const GYZ = 300;
// プレスに当たるか
export const crushed = (p, zones) => zones.some(z => z.crush && z.hot && Math.abs(p.x - z.x) < z.w / 2 + P.w / 2 - 2 && p.y - P.h / 2 < z.y);
export function step(p, solids, hooks, i, dt, zones = []) {
  const dir = (i.r ? 1 : 0) - (i.l ? 1 : 0); if (dir) p.face = dir;
  p.lockT -= dt; p.detach -= dt; p.coy -= dt; p.buf -= dt; if (p.lockT <= 0) p.lock = null; if (i.jp) p.buf = .12;
  if (i.sw) {
    p.pole = -p.pole; p.ev.push('sw'); p.detach = 0;
    if (p.hook) { p.lock = p.hook; p.lockT = .5; p.hook = null; p.vx *= P.release; p.vy = p.vy * P.release - 130; p.cut = false; p.ev.push('release'); }
  }
  // 鉄の面に吸いつく
  let ax = 0, ay = P.g; const was = p.stuck; p.stuck = null; let field = null;
  if (p.detach <= 0 && !p.hook) for (const s of solids) {
    if (s.pole !== -p.pole) continue; const n = gap(p.x, p.y, s); if (!n || n.ny < 0) continue;
    const R = n.ny ? P.ceil : P.wall; if (n.d > R || (p.ground && n.d > 2)) continue;
    if (!field || n.d < field.d) field = { ...n, s, R };
  }
  if (field) {
    const a = P.pull * (1 - .4 * field.d / field.R);
    if (field.d < 1.5) { p.stuck = { nx: field.nx, ny: field.ny, s: field.s }; ay = 0; if (field.nx) { p.vy += (35 - p.vy) * Math.min(1, dt * 7); } if (!was) p.ev.push('stick'); }
    ax -= field.nx * a; ay -= field.ny * a; p.ground = false;
  }
  p.field = field;
  // 鉄球にぶら下がる
  if (!p.hook && !p.ground && p.detach <= 0 && !p.stuck) {
    let best = null, bd = P.hookR; for (const h of hooks) { if (h.pole !== -p.pole || h === p.lock || p.y < h.y + 8) continue; const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < bd) { bd = d; best = h; } }
    if (best) {
      p.hook = best; p.len = bd; const tx = (p.y - best.y) / bd, ty = -(p.x - best.x) / bd, v = p.vx * tx + p.vy * ty, sp = Math.hypot(p.vx, p.vy) * .9;
      const sg = Math.abs(v) > 40 ? Math.sign(v) : dir || p.face, nv = Math.min(P.swingMax, Math.max(Math.abs(v), sp)) * sg; p.vx = tx * nv; p.vy = ty * nv; p.ev.push('hook');
    }
  }
  for (const z of zones) if (z.fan && p.x > z.x && p.x < z.x + z.w && p.y > z.y && p.y < z.y + z.h) { ay -= z.f; p.vy = Math.max(p.vy, -380); p.ground = false; p.hook = null; }
  // 左右
  if (p.hook) {
    const h = p.hook, d = Math.hypot(p.x - h.x, p.y - h.y) || 1, tx = (p.y - h.y) / d, ty = -(p.x - h.x) / d; ax += tx * dir * P.swing; ay += ty * dir * P.swing; p.len += (Math.max(P.hookLen, p.len - P.reel * dt) - p.len);
  } else if (p.stuck?.nx) { if (dir === p.stuck.nx) { /* 壁からは切り替えかジャンプで離れる */ } }
  else {
    const on = p.ground || p.stuck?.ny, t = dir * P.run;
    if (on) p.vx += Math.max(-P.accG * dt, Math.min(P.accG * dt, t - p.vx));
    else if (dir) { if (p.vx * dir < P.run) p.vx += dir * Math.min(P.accA * dt, P.run - p.vx * dir); } else p.vx -= Math.sign(p.vx) * Math.min(Math.abs(p.vx), 260 * dt);
  }
  // ジャンプ
  if (p.ground) p.coy = .09;
  if (p.buf > 0) {
    if (p.hook) { p.lock = p.hook; p.lockT = .6; p.hook = null; p.vy -= 170; p.buf = 0; p.detach = .12; p.ev.push('jump'); }
    else if (p.stuck) { p.buf = 0; p.detach = .3; if (p.stuck.nx) { p.vx = p.stuck.nx * 250; p.vy = -P.jump * .9; } else p.vy = 120; p.stuck = null; ax = 0; ay = P.g; p.ev.push('jump'); }
    else if (p.coy > 0) { p.buf = 0; p.coy = 0; p.vy = -P.jump; p.ground = false; p.cut = true; p.ev.push('jump'); }
  }
  if (p.cut && p.vy < 0 && !i.j) { p.vy *= .55; p.cut = false; } if (p.vy >= 0) p.cut = false;
  p.vx += ax * dt; p.vy = Math.min(P.fall, p.vy + ay * dt);
  // 移動とぶつかり
  const py = p.vy, ride = (p.ground && p.gs ? (p.gs.conv || 0) + (p.gs.v || 0) : 0) + (p.stuck?.ny ? p.stuck.s.conv || 0 : 0); p.x += (p.vx + ride) * dt; for (const s of solids) if (s.dp !== p.pole && hit(p.x, p.y, s)) { if (p.vx > 0) p.x = s.x - HW; else if (p.vx < 0) p.x = s.x + s.w + HW; if (p.hook) p.vx *= -.3; else p.vx = 0; }
  p.y += p.vy * dt; const wasG = p.ground; p.ground = false; p.gs = null;
  for (const s of solids) if (s.dp !== p.pole && hit(p.x, p.y, s)) { if (p.vy > 0) { p.y = s.y - HH; p.ground = true; p.gs = s; p.hook = null; } else if (p.vy < 0) p.y = s.y + s.h + HH; p.vy = 0; }
  if (p.ground && !wasG) p.ev.push(py > 300 ? 'land' : 'step');
  if (p.hook) {
    const h = p.hook, dx = p.x - h.x, dy = p.y - h.y, d = Math.hypot(dx, dy) || 1;
    if (d > p.len) { const nx = dx / d, ny = dy / d, ox = p.x, oy = p.y; p.x = h.x + nx * p.len; p.y = h.y + ny * p.len; for (const s of solids) if (s.dp !== p.pole && hit(p.x, p.y, s)) { p.x = ox; p.y = oy; break; } const r = p.vx * nx + p.vy * ny; if (r > 0) { p.vx -= r * nx; p.vy -= r * ny; } }
    const v = Math.hypot(p.vx, p.vy); if (v > P.swingMax) { p.vx *= P.swingMax / v; p.vy *= P.swingMax / v; }
  }
  // 同じ極の面にふれると、はね飛ぶ
  for (const s of solids) {
    if (s.pole !== p.pole) continue; const n = gap(p.x, p.y, s); if (!n || n.d > 3) continue;
    if (n.ny < 0) { if (p.vy > -200) { p.vy = -P.launchUp; p.ground = false; p.coy = 0; p.cut = false; p.ev.push('launch'); p.ln = n; } }
    else if (n.ny > 0) { if (p.vy < 150) { p.vy = P.launchDown; p.ev.push('launch'); p.ln = n; } }
    else if (p.vx * n.nx < 150 && !p.ground) { p.vx = n.nx * P.launchSide; p.vy = Math.min(p.vy, -P.launchSideUp); p.face = n.nx; p.cut = false; p.ev.push('launch'); p.ln = n; }
  }
}
