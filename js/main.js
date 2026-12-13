import { VERSION, COL, AREAS } from './data.js';
import { G, inp, start, update, reset, foe } from './game.js';
import { scene, titleScene } from './draw.js';
import { unlock, suspend, sfx, music, toggleSound, soundOn } from './audio.js';
const $ = s => document.querySelector(s), app = $('#app'), cv = $('#cv'), c = cv.getContext('2d'), pad = $('#pad'), panel = $('#panel'), pauseB = $('#pause');
// ゼニス共和国（国家運営ゲーム）の「国立発電所」として呼ばれたとき：エリア1を1回だけ。ふだんのセーブには触らない
const REP = parent !== window && /[?&]republic=1/.test(location.search), tell = o => parent.postMessage(Object.assign({ game: 'n-to-s' }, o), '*');
let repSent = false, repFar = 0;
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('ntos-' + k)) ?? d; } catch { return d; } }, set: (k, v) => { if (REP) return; try { v === null ? localStorage.removeItem('ntos-' + k) : localStorage.setItem('ntos-' + k, JSON.stringify(v)); } catch { } } };
let aw = 800, ah = 360, port = false, Q = 1, paused = false, reloadReady = false, safe = { l: 0, r: 0, b: 0 };

// ---------- 画面。縦に持っていても横向きに描く ----------
function resize() {
  const w = innerWidth, h = innerHeight; port = h > w; aw = port ? h : w; ah = port ? w : h; app.style.width = aw + 'px'; app.style.height = ah + 'px'; app.style.transform = port ? `translateX(${w}px) rotate(90deg)` : '';
  const s = getComputedStyle($('#safe')), n = k => parseFloat(s['padding' + k]) || 0; safe = port ? { l: n('Top'), r: n('Bottom'), b: n('Left') } : { l: n('Left'), r: n('Right'), b: n('Bottom') }; for (const k of ['l', 'r', 'b']) app.style.setProperty('--s' + k, safe[k] + 'px');
  const k = Math.min(ah / 360, aw / 560), dpr = Math.min(devicePixelRatio || 1, 2.5); G.W = aw / k; Q = k * dpr; cv.width = Math.round(aw * dpr); cv.height = Math.round(360 * k * dpr); cv.style.width = aw + 'px'; cv.style.height = 360 * k + 'px'; cv.style.top = Math.max(0, (ah - 360 * k) * .35) + 'px'; G.il = safe.l / k; G.ir = safe.r / k; layout(); draw();
}
const local = e => port ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];

// ---------- 操作：左右・ジャンプ・極の切り替え ----------
const B = {}; for (const k of ['l', 'r', 'j', 's']) B[k] = { el: $('#b' + k) }; const touches = new Map(), keys = new Set();
function layout() {
  const u = Math.max(.8, Math.min(1.25, ah / 380)), bot = ah - safe.b, set = (k, x, y, r) => { Object.assign(B[k], { x, y, r }); Object.assign(B[k].el.style, { left: x - r + 'px', top: y - r + 'px', width: r * 2 + 'px', height: r * 2 + 'px' }); };
  set('l', safe.l + 54 * u, bot - 52 * u, 37 * u); set('r', safe.l + 142 * u, bot - 52 * u, 37 * u); set('s', aw - safe.r - 62 * u, bot - 62 * u, 48 * u); set('j', aw - safe.r - 160 * u, bot - 48 * u, 37 * u);
}
const which = (x, y, t) => { if (t ? t.side : x < aw * .46) return x < (B.l.x + B.r.x) / 2 ? 'l' : 'r'; return Math.hypot(x - B.s.x, y - B.s.y) - B.s.r < Math.hypot(x - B.j.x, y - B.j.y) - B.j.r ? 's' : 'j'; };
const press = k => { if (k === 'j') inp.jp = 1; if (k === 's') inp.sw = inp.sw ? 0 : 1; };
pad.addEventListener('pointerdown', e => { e.preventDefault(); unlock(); try { pad.setPointerCapture(e.pointerId); } catch { } const [x, y] = local(e), k = which(x, y); touches.set(e.pointerId, { k, side: x < aw * .46 }); press(k); input(); });
pad.addEventListener('pointermove', e => { const t = touches.get(e.pointerId); if (!t || !t.side) return; t.k = which(...local(e), t); input(); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, e => { if (touches.delete(e.pointerId)) input(); });
const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', Space: 'j', KeyX: 's', KeyJ: 's', KeyK: 's', ShiftLeft: 's', ShiftRight: 's', Enter: 's' };
addEventListener('keydown', e => { if (G.phase !== 'play') return; if (e.code === 'Escape' || e.code === 'KeyP') return paused ? resume() : pause(); const k = KEY[e.code]; if (!k || paused) return; e.preventDefault(); if (e.repeat) return; unlock(); keys.add(k); press(k); input(); });
addEventListener('keyup', e => { const k = KEY[e.code]; if (k) { keys.delete(k); input(); } });
function input() { const h = new Set(keys); for (const t of touches.values()) h.add(t.k); for (const k of ['l', 'r', 'j']) inp[k] = h.has(k) ? 1 : 0; for (const k in B) B[k].el.classList.toggle('on', h.has(k)); }
const clear = () => { touches.clear(); keys.clear(); inp.jp = inp.sw = 0; input(); };

// ---------- 画面の切り替え ----------
const show = (html, cls = '') => { panel.className = cls; panel.innerHTML = html; panel.hidden = !html; const play = !html; pad.hidden = !play; pauseB.hidden = !play; clear(); };
const on = (id, f) => { const b = $(id); if (b) b.onclick = () => { unlock(); sfx('ui'); f(); }; };
const snd = () => `<button id="snd" class="sub">音：${soundOn() ? 'あり' : 'なし'}</button>`, bindSnd = () => on('#snd', () => { $('#snd').textContent = '音：' + (toggleSound() ? 'あり' : 'なし'); });
function title() {
  if (REP) { reset(); paused = false; music('title'); show(`<h1><b>N</b>と<i>S</i></h1><p class="res" style="max-width:520px;margin:0 auto 10px">国立発電所の工場区画で磁力事故が起きた。エリア1を進み、奥の「プレス王」を止めろ。<span>左右で移動・ジャンプ・NとSの切り替え。同じ極は反発、ちがう極は引き合う</span></p><div class="btns"><button id="go">出動する</button><div class="row">${snd()}</div></div>`, 'title'); on('#go', () => play(0)); bindSnd(); tell({ type: 'zenith-ready' }); return; }
  if (reloadReady) return location.reload(); reset(); paused = false; music('title'); const s = store.get('save', null), b = store.get('best', null), first = !store.get('learned', false);
  show(`<h1><b>N</b>と<i>S</i></h1><div class="btns">${s ? `<button id="cont">つづき<small>エリア${s.n + 1}　${AREAS[s.n % AREAS.length].name}</small></button>` : ''}<button id="go">${first ? 'はじめる' : s ? '最初から' : 'はじめる'}</button><div class="row">${first ? '' : '<button id="prac" class="sub">練習</button>'}${snd()}</div></div><p class="best">${b ? `最高 ${b.score}点　エリア${b.n + 1}まで` : ''}<span>v${VERSION}</span></p>`, 'title');
  on('#cont', () => play(s.n, s)); on('#go', () => play(first ? -1 : 0)); on('#prac', () => play(-1)); bindSnd();
}
function play(n, o) { start(n, o); paused = false; show(''); }
function pause() { if (G.phase !== 'play' || paused) return; paused = true; show(`<h2>一時停止</h2><div class="btns"><button id="back">つづける</button><div class="row">${G.n < 0 ? '<button id="skip" class="sub">練習をとばす</button>' : ''}${snd()}<button id="quit" class="sub">タイトルへ</button></div></div>`, 'dim'); on('#back', resume); on('#quit', () => REP ? repEnd(false) : title()); on('#skip', () => { store.set('learned', true); play(0); }); bindSnd(); }
function resume() { paused = false; show(''); last = 0; }
const record = () => { if (G.n < 0) return false; const b = store.get('best', null); if (b && b.score >= G.score && b.n >= G.n) return false; store.set('best', { score: Math.max(b?.score || 0, G.score), n: Math.max(b?.n || 0, G.n) }); return !b || G.score > b.score; };
G.seen = store.get('seen', {});
G.on = (k, d) => {
  if (REP) { if (k === 'area' && d.n >= 1) repEnd(true); if (k === 'over') repEnd(false); return; }
  if (k === 'seen') store.set('seen', G.seen);
  if (k === 'area') { store.set('save', d); record(); store.set('learned', true); } if (k === 'practice') store.set('learned', true);
  if (k === 'over') { const r = record(), n = G.n, seed = G.seed; store.set('save', { n, seed, score: 0, kills: 0, hp: 5, scrap: 0 }); show(`<h2>${r ? '最高記録' : '力つきた'}</h2><p class="res"><b>${G.score}</b>点<span>エリア${n + 1}　倒した敵 ${G.kills}</span></p><div class="btns">${G.lostAtBoss ? '<button id="boss">ボスからやり直す<small>体力は満タン、点は0から</small></button>' : ''}<button id="again"${G.lostAtBoss ? ' class="sub"' : ''}>エリア${n + 1}をやり直す<small>点は0から</small></button><div class="row"><button id="new" class="sub">最初から</button><button id="quit" class="sub">タイトルへ</button></div></div>`, 'dim'); on('#again', () => play(n, { seed })); on('#boss', () => play(n, { seed, atBoss: true })); on('#new', () => play(0)); on('#quit', title); }
};
function repScore(win) { const bx = G.L && G.L.boss ? G.L.boss.x : 1; return win ? G.score + G.hp * 200 : G.score + Math.round(Math.min(1, repFar / bx) * 1500); }
function repEnd(win) {
  if (G.phase === 'repdone') return; const sc = repScore(win), k = G.kills; G.phase = 'repdone'; paused = true; music(null); sfx(win ? 'clear' : 'ui');
  if (!repSent) { repSent = true; tell({ type: 'zenith-result', score: sc, text: win ? `プレス王を停止・倒した敵${k}` : `区画の${Math.round(Math.min(1, repFar / ((G.L && G.L.boss && G.L.boss.x) || 1)) * 100)}%まで進んだ` }); }
  show(`<h2>${win ? '発電所を守った' : '力つきた'}</h2><p class="res"><b>${sc}</b>点<span>倒した敵 ${k}</span></p><div class="btns"><button id="rep">国へ報告する</button></div>`, 'dim'); on('#rep', () => tell({ type: 'zenith-close' }));
}
pauseB.onclick = pause;

// ---------- くり返し ----------
let last = 0, acc = 0, tt = 0, shown = 0;
function draw() { c.setTransform(Q, 0, 0, Q, 0, 0); if (G.phase === 'title') titleScene(c, G.W, tt); else scene(c); if (shown !== G.p.pole) { shown = G.p.pole; app.style.setProperty('--now', COL[shown]); app.style.setProperty('--next', COL[-shown]); B.s.el.querySelector("span").textContent = shown > 0 ? 'N' : 'S'; } }
function frame(t) { requestAnimationFrame(frame); const d = Math.min(.05, (t - (last || t)) / 1000); last = t; if (paused) return; tt += d; if (REP && G.phase === 'play' && G.n === 0 && G.p) repFar = Math.max(repFar, G.p.x); if (G.phase !== 'title') { acc += d; while (acc >= 1 / 60 - .0005) { acc = Math.max(0, acc - 1 / 60); update(1 / 60); } } draw(); }
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200)); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); suspend(); } else { last = 0; unlock(); check(); } });
document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('touchmove', e => e.preventDefault(), { passive: false }); document.addEventListener('pointerdown', unlock);
// ---------- 更新を確実に届ける ----------
let check = () => { };
if ('serviceWorker' in navigator && !REP && !/[?&]debug/.test(location.search)) {
  const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { check = () => r.update().catch(() => { }); check(); }).catch(() => { });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; reloadReady = true; if (G.phase === 'title') location.reload(); });   // 遊んでいる途中では読み込み直さない
}
if (/[?&]debug/.test(location.search)) Object.assign(window, { G, inp, foe, play, update, draw, stopLoop: () => { paused = true; } });
resize(); title(); document.fonts?.load('20px Lubri', 'N極').then(draw); requestAnimationFrame(frame);
