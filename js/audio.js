// 音は全部その場で合成。曲の上のメロディは、いまの極（Nは上がる、Sは下がる）で変わる
let ac, out, mg, nb, on = true, mode = null, step = 0, next = 0, pole = 1; try { on = localStorage.getItem('ntos-sound') !== '0'; } catch { }
export const soundOn = () => on, setPole = p => { pole = p; };
export function unlock() {
  if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); const k = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = on ? .5 : 0; out.connect(k).connect(ac.destination); mg = ac.createGain(); mg.gain.value = .34; mg.connect(out); nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; setInterval(sched, 60); }
  if (ac.state !== 'running') ac.resume().catch(() => { });
}
export const suspend = () => ac?.suspend().catch(() => { });
export function toggleSound() { on = !on; try { localStorage.setItem('ntos-sound', on ? '1' : '0'); } catch { } if (out) out.gain.value = on ? .5 : 0; return on; }
function tone(f, f2, t, d, type, v, to = out) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(to); o.start(t); o.stop(t + d + .02); }
function noise(t, d, v, f, type = 'lowpass', to = out) { const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); s.buffer = nb; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q).connect(g).connect(to); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
const S = {
  n: t => { tone(330, 660, t, .12, 'square', .13); tone(165, 330, t, .16, 'sine', .4); }, s: t => { tone(660, 330, t, .12, 'square', .13); tone(330, 165, t, .16, 'sine', .4); },
  launch: t => { tone(120, 620, t, .22, 'sawtooth', .2); tone(80, 300, t, .2, 'sine', .7); noise(t, .12, .25, 2600, 'bandpass'); }, stick: t => { tone(900, 420, t, .06, 'square', .1); noise(t, .05, .35, 3000); tone(140, 90, t, .1, 'sine', .6); },
  jump: t => tone(260, 470, t, .1, 'triangle', .25), land: t => { noise(t, .09, .3, 500); }, throw: t => { noise(t, .16, .4, 1800, 'bandpass'); tone(500, 120, t, .18, 'sawtooth', .18); }, shot: t => { for (let i = 0; i < 3; i++) tone(1200 - i * 150, 400, t + i * .04, .08, 'square', .1); },
  boom: t => { noise(t, .35, .8, 1300); tone(150, 34, t, .3, 'sine', .9); }, metal: t => { [523, 811, 1370].forEach((f, i) => tone(f, f * .98, t, .25 - i * .05, 'square', .08)); noise(t, .08, .4, 2500); }, wood: t => { tone(320, 150, t, .08, 'triangle', .6); noise(t, .1, .5, 900, 'bandpass'); }, boing: t => { tone(150, 330, t, .14, 'sine', .4); },
  bolt: t => tone(980, 240, t, .16, 'sawtooth', .09), reflect: t => { tone(700, 1500, t, .12, 'square', .13); }, swish: t => noise(t, .18, .25, 1500, 'bandpass'), warn: t => { tone(880, 880, t, .07, 'square', .1); tone(880, 880, t + .11, .07, 'square', .1); }, slam: t => { noise(t, .4, .9, 700); tone(90, 28, t, .4, 'sine', 1); },
  horn: t => { tone(311, 311, t, .5, 'sawtooth', .16); tone(370, 370, t, .5, 'sawtooth', .14); },
  zap: t => { noise(t, .25, .5, 4000, 'highpass'); tone(1800, 300, t, .2, 'sawtooth', .12); },
  hurt: t => { noise(t, .15, .6, 900); tone(260, 70, t, .22, 'sawtooth', .28); }, pick: t => tone(1250, 1650, t, .06, 'triangle', .16), heal: t => [523, 659, 784].forEach((f, i) => tone(f, f, t + i * .07, .16, 'triangle', .28)), gate: t => { noise(t, .5, .7, 600); tone(70, 40, t, .6, 'sawtooth', .4); },
  clear: t => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, t + i * .09, .3, 'square', .12)), over: t => [392, 349, 311, 196].forEach((f, i) => tone(f, f * .98, t + i * .2, .4, 'triangle', .34)), bossdown: t => { tone(200, 30, t, 1, 'sawtooth', .4); noise(t, .9, .8, 1000); }, ui: t => tone(700, 900, t, .05, 'square', .09),
};
let last = {}; export function sfx(k) { if (!ac || !on || ac.state !== 'running') return; const t = ac.currentTime; if (t - (last[k] || -1) < .04) return; last[k] = t; S[k]?.(t); }
const hz = n => 440 * 2 ** ((n - 69) / 12), ROOT = [[38, 38, 41, 36], [33, 41, 36, 40], [31, 34, 36, 31], [36, 36, 43, 41], [40, 40, 38, 43], [40, 43, 38, 35], [35, 38, 33, 40], [41, 43, 45, 38]], BASS = [0, 0, 12, 0, 0, 12, 0, 7, 0, 0, 12, 0, 10, 12, 7, 10], ARP = [0, 3, 7, 10, 12, 15, 19, 22], BPM = [126, 112, 108, 120, 150, 138, 144, 132];
export function music(m) { if (m === mode) return; mode = m; step = 0; if (ac) next = ac.currentTime + .05; }
function sched() {
  if (!ac || ac.state !== 'running' || mode === null) return; if (next < ac.currentTime) next = ac.currentTime + .05; const boss = mode === 'boss', title = mode === 'title', k = boss ? 2 : title ? 1 : mode, e = 60 / (boss ? 156 : BPM[k]) / 4;
  while (next < ac.currentTime + .2) {
    const i = step % 16, bar = (step >> 4) % 4, ph = (step >> 6) % 4, t = next, r = ROOT[k][bar];
    if (i % 2 === 0 || boss) tone(hz(r + BASS[i]), hz(r + BASS[i]), t, e * 1.5, 'sawtooth', .28, mg); if (i % 4 === 0 && !title) tone(140, 38, t, .14, 'sine', 1, mg); if (i % 8 === 4 && !title) noise(t, .13, .5, 1900, 'bandpass', mg); if (!title) noise(t, .025, i % 4 === 2 ? .3 : .12, 8000, 'highpass', mg);
    if (i === 7 || i === 15) [1480, 2210].forEach(f => tone(f, f * .99, t, .07, 'square', .05, mg));   // 鉄をたたく音
    if (title ? i % 4 === 0 : ph || boss) { const q = step % 8, n = ARP[pole > 0 ? q : 7 - q]; if (i % 2 === 0 || boss || ph === 3) tone(hz(r + 24 + n), hz(r + 24 + n), t, e * 2.2, pole > 0 ? 'square' : 'triangle', pole > 0 ? .09 : .2, mg); }
    next += e; step++;
  }
}
// さわらなくても鳴らす：開いたらすぐ音を用意する（ホーム画面に追加したAndroidなど、許される端末ではそのまま鳴る）。
// 鳴らせない端末では、画面のどこを最初にさわっても鳴りはじめる（スマホは「指を離したとき」しか音を許さないので pointerup・touchend も見る）
{ const EV = ['pointerdown', 'pointerup', 'touchend', 'mousedown', 'keydown', 'click'], go = () => { if (document.hidden) return; try { unlock(); } catch { } if (ac && ac.state === 'running') EV.forEach(e => removeEventListener(e, go, true)); }; EV.forEach(e => addEventListener(e, go, { capture: true, passive: true })); go(); }
