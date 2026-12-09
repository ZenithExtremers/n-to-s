// 自動プレイ：node tools/bot.mjs [エリア数] [種]。先読みでコースを進み、ボスとも戦う。進めなくなる所と難しさを見る
import { G, inp, start, update } from '../js/game.js'; import { solve } from './check.mjs'; 
const rows = [], N = +process.argv[2] || 6, S = +process.argv[3] || 1; let stat;
G.on = () => { };
function path(goal) { const r = solve({ solids: G.L.solids.filter(s => s.x < goal + 300 && s.x + s.w > G.p.x - 400), hooks: G.L.hooks, zones: G.L.zones, t0s: [G.t] }, G.p.x, goal, 30000, G.p), q = []; for (let n = r.n; n?.prev; n = n.prev) q.unshift(n.a); return q; }
function boss() { // 人の反応に近づけるため、0.1秒ごとに決める
  const p = G.p, b = G.boss, L = G.L.boss, held = G.es.filter(e => e.held), a = { l: 0, r: 0, j: 0, s: 0 }, go = x => { if (x > p.x + 10) a.r = 1; else if (x < p.x - 10) a.l = 1; };
  if (!b) { a.r = 1; a.j = G.p.hook ? 1 : 0; return a; }
  if (held.length && b.st !== 'in') { const d = Math.sign(b.x - p.x); if (p.face !== d) go(b.x); else a.s = 1; }
  else { const ir = G.es.filter(e => !e.boss && e.pole && !(e.flung > 0)).sort((x, y) => Math.abs(x.x - p.x) - Math.abs(y.x - p.x))[0], sc = G.items.filter(i => i.k === 'scrap').sort((x, y) => Math.abs(x.x - p.x) - Math.abs(y.x - p.x))[0]; if (ir && Math.abs(ir.x - p.x) < 120 && ir.pole === p.pole) a.s = 1; else if (G.scrap >= 3 && Math.hypot(b.x - p.x, b.y - p.y) < 320 && Math.random() < .3) a.s = 1; else go((ir && ir.y > 0 ? ir : sc || { x: L.x + 350 }).x); }
  if (b.t === 'press' && (b.st === 'shake' || b.st === 'fall') && Math.abs(b.x - p.x) < 110) { a.l = a.r = 0; const d = p.x < L.x + 130 ? 1 : p.x > L.x + L.w - 130 ? -1 : Math.sign(p.x - b.x) || 1; d > 0 ? a.r = 1 : a.l = 1; }
  if (b.t === 'crane') { if ((b.st === 'shake' || b.st === 'fall') && Math.abs(b.x - p.x) < 90) { a.l = a.r = 0; (p.x < L.x + 130 ? 1 : p.x > L.x + L.w - 130 ? -1 : Math.sign(p.x - b.x) || 1) > 0 ? a.r = 1 : a.l = 1; return a; } if (b.st === 'rest' && Math.abs(b.x - p.x) < 140) { go(b.x); a.j = G.p.ground ? 1 : 0; return a; } if (b.tug && !held.length) a.s = 1; for (const k of G.bl) if (k.box && Math.abs(k.x - p.x) < 40) { a.l = a.r = 0; k.x > p.x ? a.l = 1 : a.r = 1; } }
  if (b.t === 'golem') { if (b.st === 'hop' || b.st === 'crouch') { if (Math.abs(b.x - p.x) < 130) { a.l = a.r = 0; (p.x < L.x + 120 ? 1 : p.x > L.x + L.w - 120 ? -1 : Math.sign(p.x - b.x) || 1) > 0 ? a.r = 1 : a.l = 1; } } else if (!held.length) { const q = (b.blocks || []).filter(q => q.on).sort((x, y) => Math.hypot(x.x - p.x, x.y - p.y) - Math.hypot(y.x - p.x, y.y - p.y))[0]; if (q) { if (Math.abs(q.x - p.x) > 110) go(q.x); else { a.l = a.r = 0; if (q.pole === p.pole && !q.tug) a.s = 1; } } } for (const k of G.bl) if (k.wave && Math.abs(k.x - p.x) < 75 && (p.x - k.x) * k.vx > 0) a.j = 1; }
  if (b.t === 'train') { if ((b.st === 'run' || b.st === 'go') && b.x - p.x < 170 && b.x - p.x > -40 && G.p.ground) a.j = 1; if (b.st === 'dizzy') { go(b.x); if (Math.abs(b.x - p.x) < 120 && G.p.ground) a.j = 1; } }
  if (b.t === 'ship') { for (const m of G.es) if (m.t === 'mine' && Math.hypot(m.x - p.x, m.y - p.y) < 120) { if (m.pole !== p.pole) a.s = 1; else go(m.x); break; } }
  if (b.t === 'snake' && !held.length) for (const s of b.segs || []) if (Math.hypot(s.x - p.x, s.y - p.y) < 70 && s.pole !== p.pole) { a.s = 1; break; }
  if (b.t === 'giant' && b.st === 'charge') { const pl = G.L.solids.filter(s => s.k === 'p' && s.x >= L.x - 1 && s.x < L.x + L.w).sort((x, y) => Math.abs(x.x + 35 - p.x) - Math.abs(y.x + 35 - p.x))[0]; a.l = a.r = 0; a.s = pl && p.pole !== pl.pole && Math.abs(pl.x + 35 - p.x) < 30 ? 1 : 0; if (pl) go(pl.x + 35); return a; }
  if (b.t === 'giant' && b.st === 'dizzy' && G.p.ground) { a.j = 1; go(b.x); return a; }
  if (b.t === 'giant' && Math.abs(b.x - p.x) < 150) { a.l = a.r = 0; const d = Math.sign(p.x - b.x) || 1, wall = p.x < L.x + 60 || p.x > L.x + L.w - 60; (wall ? -d : d) > 0 ? a.r = 1 : a.l = 1; if (wall || b.st === 'charge') a.j = 1; }
  for (const k of G.bl) { const d = Math.hypot(k.x - p.x, k.y - p.y); if (k.wave && Math.abs(k.x - p.x) < 75 && (p.x - k.x) * k.vx > 0) a.j = 1; else if (k.pole && !k.fr && d < 85 && k.pole !== p.pole && !held.length) { a.s = 1; break; } else if (k.log && d < 90) { a.j = 1; } } return a;
}
for (let n = 0; n < N; n++) {
  start(n, { seed: S * 1000 + n }); const log = { area: n + 1, hits: 0, falls: 0, kills: 0, t: 0, boss: 0, bossHits: 0 }; let q = [], hold = 0, act = {}, hp = G.hp = 5, stuck = 0, bx = 0;
  for (let f = 0; f < 60 * 400 && G.n === n; f++) {
    if (f % 6 === 0) { if (G.met) act = boss(); else { if (!q.length || (f % 30 === 0 && G.p.ground)) q = path(Math.min(G.L.boss.x + 60, (G.L.cps.find(x => x > G.p.x + 60) ?? G.L.boss.x) + 20)); act = q.shift() || { r: 1 }; } const j = act.j && !hold; hold = act.j; inp.l = act.l ? 1 : 0; inp.r = act.r ? 1 : 0; inp.j = act.j ? 1 : 0; inp.jp = j ? 1 : 0; inp.sw = act.s ? 1 : 0; }
    const y = G.p.y; update(1 / 60); log.t += 1 / 60; if (G.met && G.boss) log.boss += 1 / 60; if (G.hp < hp) { if (y > 410) log.falls++; else if (G.met) log.bossHits++; else log.hits++; q = []; } if (G.hp < 5) G.hp = 5; hp = G.hp; if (G.p.x > bx + 5) { bx = G.p.x; stuck = 0; } else if (!G.met && ++stuck > 60 * 25) { log.stuck = [Math.round(G.p.x), Math.round(G.p.y), G.seed]; break; }
    if (!isFinite(G.p.x + G.p.y)) { log.nan = true; break; }
  } log.done = G.n === n + 1; log.kills = G.kills; for (const k of ['t', 'boss']) log[k] = Math.round(log[k]); rows.push(log); console.log(JSON.stringify(log));
}
