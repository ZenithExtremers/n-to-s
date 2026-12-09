// 全部のパーツが本当に通れるかを、主人公と同じ動きで先読みして確かめる：node tools/check.mjs [回数]
import { part, practice, area, PARTS } from '../js/gen.js'; import { step, newPlayer, tick, CYCLE, crushed } from '../js/phys.js'; import { AREAS } from '../js/data.js';
const DT = 1 / 120, ACT = []; for (const d of [1, 0, -1]) for (const j of [0, 1]) for (const s of [0, 1]) ACT.push({ r: d > 0, l: d < 0, j, s });
export function solve(L, sx, goal, max = 60000, from = null) {
  const open = [], seen = new Set(); let best = sx; const p0 = newPlayer(sx, 285);
  const mid = L.solids; L.dyn = L.solids.some(s => s.flip || s.mv || s.zap) || (L.zones || []).some(z => z.crush); const Z = L.zones || [];
  const push = n => { const p = n.p, k = [Math.round(p.x / 14), Math.round(p.y / 14), Math.round(p.vx / 110), Math.round(p.vy / 130), p.pole, p.hook ? 1 : 0, L.dyn ? Math.round((n.t % CYCLE) / .2) : 0].join(); if (seen.has(k)) return; seen.add(k); n.f = n.t * 140 + n.sw * 120 - p.x; let i = open.length; open.push(n); while (i) { const q = (i - 1) >> 1; if (open[q].f <= n.f) break; open[i] = open[q]; i = q; } open[i] = n; };
  const pop = () => { const t = open[0], l = open.pop(); if (open.length) { let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1].f < open[c].f) c++; if (open[c].f >= l.f) break; open[i] = open[c]; i = c; } open[i] = l; } return t; };
  if (from) push({ p: { ...from, ev: [] }, t: L.t0s?.[0] || 0, j: 0, sw: 0 }); else for (const pole of [1, -1]) for (const t0 of L.dyn ? (L.t0s || [0, 1.2, 2.4, 3.6]) : [0]) push({ p: { ...p0, pole }, t: t0, j: 0, sw: 0 });
  for (let k = 0; k < max && open.length; k++) {
    const n = pop(); if (n.p.x > goal && n.p.ground) return { ok: true, t: n.t, sw: n.sw, n };
    for (const a of ACT) {
      const p = { ...n.p, ev: [] }; let dead = false, ss = mid.filter(s => s.mv || s.x < p.x + 200 && s.x + s.w > p.x - 200);
      for (let i = 0; i < 12; i++) { if (L.dyn) tick(ss, (L.t0 || 0) + n.t + i * DT, Z); step(p, ss, L.hooks, { l: a.l, r: a.r, j: a.j, jp: a.j && !n.j && !i, sw: a.s && !i }, DT, Z); if (p.y > 400 || p.x < sx - 260 || (p.ground && p.gs?.on) || crushed(p, Z)) { dead = true; break; } }
      if (!dead) { best = Math.max(best, p.x); push({ p, t: n.t + .1, j: a.j, sw: n.sw + a.s, prev: n, a }); }
    }
  } return { ok: false, best };
}
if (process.argv[1]?.endsWith('check.mjs')) {
  const N = +process.argv[2] || 12; let bad = 0;
  for (const k in PARTS) { let ts = [], sw = [], f = []; for (let s = 1; s <= N; s++) { const L = part(k, s * 977, s % 4), r = solve(L, 40, L.w - 60); if (r.ok) { ts.push(r.t); sw.push(r.sw); } else { f.push(`${s * 977}:${Math.round(r.best)}/${L.w}`); bad++; } } console.log(k.padEnd(9), 'ok', ts.length + '/' + N, 'time', (ts.reduce((a, b) => a + b, 0) / ts.length).toFixed(1), 'switch', (sw.reduce((a, b) => a + b, 0) / ts.length).toFixed(1), f.join(' ')); }
  const L = practice(); for (let i = 0; i < L.cps.length; i++) { const r = solve(L, L.cps[i], i + 1 < L.cps.length ? L.cps[i + 1] : L.exit); console.log('practice', i + 1, r.ok, r.t?.toFixed(1), r.sw); if (!r.ok) bad++; }
  for (let i = 0; i < 6; i++) area(i, i * 31 + 7, AREAS.map(a => a.boss)); console.log(bad ? 'NG ' + bad : 'ALL OK');
}
