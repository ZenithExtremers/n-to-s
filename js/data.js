// 数値は全部ここ。極は N=1（赤）、S=-1（青）、なし=0
export const VERSION = '1.2.2';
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
  { bg: 'factory', name: '工場', boss: 'press', bossName: 'プレス王', tip: '落ちてくる鉄の箱を引き寄せて、ぶつけろ', sky: ['#2c323f', '#6a7284'], far: '#3d4453', near: '#1d212b' },
  { bg: 'ruins', name: '廃墟', boss: 'giant', bossName: '朽木の巨人', tip: '突進は、はしの磁石の床で飛びこえろ', sky: ['#3a3d44', '#878b93'], far: '#50545d', near: '#26282e' },
  { bg: 'mine', name: '鉱山', boss: 'golem', bossName: '鉄塊ゴーレム', tip: 'ちがう色のブロックを引きはがして投げつけろ。はしの磁石の床で飛びこえられる', sky: ['#1d1a18', '#4e4640'], far: '#332d29', near: '#171412' },
  { bg: 'port', name: '港', boss: 'crane', bossName: 'クレーン王', tip: 'ちがう色だと吸い上げられる。同じ色で逃げて、落ちた箱を投げ返せ', sky: ['#26303c', '#5f7386'], far: '#394656', near: '#1b222c' },
  { bg: 'subway', name: '地下鉄', boss: 'train', bossName: '暴走列車', tip: '天井に吸いつくか、跳んでよけろ。止まったら屋根をふめ', sky: ['#121418', '#2c3038'], far: '#22262e', near: '#0e1014' },
  { bg: 'tower', name: '電波塔', boss: 'core', bossName: '双極', tip: '弾と同じ極になれば、はね返せる', sky: ['#12151f', '#39425a'], far: '#252c3d', near: '#10131b' },
  { bg: 'power', name: '発電所', boss: 'snake', bossName: '雷蛇', tip: '同じ色の胴体は押すだけ。頭に物をぶつけろ', sky: ['#1c1a24', '#4b4458'], far: '#2e2b3a', near: '#15131b' },
  { bg: 'sky', name: '空中要塞', boss: 'ship', bossName: '磁力戦艦', tip: '落ちてくる機雷を同じ色で押し返せ。鉄球から甲板にも飛び乗れる', sky: ['#3b5a7a', '#a9c2d6'], far: '#7d93a8', near: '#4f6378' },
];
export const BOSS_HP = { press: 28, giant: 24, core: 34, crane: 26, snake: 30, golem: 30, train: 24, ship: 20 };
// はじめて見たときに出す名前と倒し方
export const TIPS = {
  iron: ['鉄兵', 'ちがう色にして引き寄せ、切り替えて吹き飛ばせ'], flip: ['気まぐれ鉄兵', '頭の時計が0になると色が変わる。つかんだらすぐ投げろ'],
  drone: ['ドローン', '同じ色になれば弾をはね返せる。上からふんでもいい'], wood: ['木の人形', '磁力は効かない。ふむか、鉄くずを当てろ'],
  rubber: ['ゴム玉', '3回ふむか、高い所から落ちてふめ。物や鉄くずを当ててもいい'], turret: ['砲台', '重くて動かない。同じ色になって弾をはね返せ'],
  mine: ['機雷', 'ちがう色だと寄ってきて爆発する。同じ色で押し出して、敵にぶつけろ'], mirror: ['ものまね兵', 'いつも同じ色になる。切り替えた直後だけ引き寄せられる'],
  heavy: ['重装兵', '重すぎて引き寄せられない。逆に引っぱられる。物をぶつけるか、何度もふめ'],
  swoop: ['急降下ドローン', 'ときどき突っこんでくる。ちがう色ならつかめる'], shield: ['盾兵', '前からは効かない。盾と色がちがうと、盾を引きはがせる'],
  jelly: ['電気クラゲ', '光ったら電気が出る。消えたすきにふめ'], splitter: ['分裂鉄兵', '倒すと小さい鉄兵2体に分かれる'], sniper: ['狙撃兵', '線が出たら撃ってくる。同じ色ではね返すか、よけろ'],
  'g-door': ['色の門', '自分と同じ色のときだけ通りぬけられる'], 'g-fan': ['送風機', '風に乗ると浮かぶ'], 'g-crush': ['プレス', '光ったら落ちてくる'], 'g-rail': ['動く天井', '吸いつくと運ばれる'],
  'g-conv': ['ベルトコンベア', '乗っていると流される'], 'g-zap': ['電気の床', '光っている間に乗るとしびれる。消えた時に渡れ'],
  'g-flip': ['入れ替わる床', '光ったら、もうすぐ色が入れ替わる'], 'g-mv': ['動く床', 'ちがう色なら乗って運ばれる'],
};
export const DMG = { throw: 3, scrap: 1, bolt: 1.5, stomp: 1 };
export const loopHp = l => 1 + l * .3, loopSpd = l => Math.min(1.6, 1 + l * .12);   // 周回ごとの強さ
