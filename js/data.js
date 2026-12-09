// 数値は全部ここ。極は N=1（赤）、S=-1（青）、なし=0
export const VERSION = '1.0.0';
export const COL = { 1: '#ff3b4e', '-1': '#2f7bff', 0: '#cfd4dd' };
export const LIGHT = { 1: '#ff9aa3', '-1': '#8fb8ff', 0: '#ffffff' };
export const P = {
  w: 16, h: 30, run: 195, accG: 1900, accA: 950, g: 1300, fall: 760, jump: 440,
  launchUp: 700, launchSide: 400, launchSideUp: 440, launchDown: 330,   // 同じ極ではね飛ぶ速さ
  ceil: 112, wall: 74, pull: 3000,                                       // 吸いつく距離と強さ
  hookR: 155, hookLen: 82, reel: 150, swing: 720, swingMax: 480, release: 1.16,
  hp: 5, inv: 1.4, scrapMax: 9, scrapShot: 3, holdMax: 1.7,              // holdMax：鉄の敵をつかんでいられる秒数
};
export const AREAS = [
  { name: '工場', boss: 'press', bossName: 'プレス王', tip: '落ちてくる鉄の箱を引き寄せて、ぶつけろ', sky: ['#2c323f', '#6a7284'], far: '#3d4453', near: '#1d212b' },
  { name: '廃墟', boss: 'giant', bossName: '朽木の巨人', tip: '木に磁力は効かない。鉄くずと鉄兵をぶつけろ', sky: ['#3a3d44', '#878b93'], far: '#50545d', near: '#26282e' },
  { name: '電波塔', boss: 'core', bossName: '双極', tip: '弾と同じ極になれば、はね返せる', sky: ['#12151f', '#39425a'], far: '#252c3d', near: '#10131b' },
];
export const BOSS_HP = { press: 28, giant: 32, core: 34 };
export const DMG = { throw: 3, scrap: 1, bolt: 1.5, stomp: 1 };
export const loopHp = l => 1 + l * .3, loopSpd = l => Math.min(1.6, 1 + l * .12);   // 周回ごとの強さ
