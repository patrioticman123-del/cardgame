/* 領主喵喵：烤箱保衛戰 — 核心邏輯
 * 純 Vanilla JS + Canvas 2D，無外部依賴。
 * 美術：色塊 + Emoji；外觀繪製集中在「外觀繪製」區塊 (drawUnitSprite / drawEnemySprite / drawAllySprite)，
 * 日後可直接替換為 PNG 精靈圖。
 */
(() => {
'use strict';

// =====================================================================
// 常數與資料
// =====================================================================
const COLS = 8, ROWS = 10;

// ---------------------------------------------------------------------
// 圖示：畫面上任何表情符號都換成遊戲自己的插畫（介面與畫布皆然），沒有對應插畫的一律不顯示
// ---------------------------------------------------------------------
const EMO_ART = {
  '🔥': 'skill_fire', '❄': 'ico_ice', '🧊': 'ico_ice', '✨': 'ico_sparkle', '💫': 'ico_stun', '🛡': 'ico_shield', '🤍': 'spell_sugarshield', '🪙': 'ico_coin', '💰': 'ico_coin',
  '🐾': 'em_paw', '👑': 'ico_crown', '🍪': 'skill_summon', '🔒': 'em_lock', '⚡': 'em_bolt', '🥯': '@golddough', '☠': 'em_boss', '👾': 'em_boss', '😡': 'em_boss', '📋': 'em_note', '🧾': 'em_note',
  '🍵': 'spell_haste', '⚙': 'skill_mech', '📯': 'skill_aura', '⚔': 'em_melee', '🗡': 'em_melee', '💥': 'vfx_fire', '⚠': 'em_warn', '🏆': 'ico_trophy', '🎉': 'ico_trophy', '📸': 'em_camera', '🏹': 'em_bow',
  '🕰': '@gearclock', '🐉': 'skill_fire', '👼': 'el_feather_gold', '🏰': 'spell_wallshield', '🏴': 'em_melee', '🎣': '@hook', '🌶': 'em_chili', '✅': 'em_check', '⬜': 'em_box', '🗺': 'lobby_map', '⭐': 'fx_star',
  '💧': 'terrain_water', '⛰': 'terrain_mountain', '😺': 'em_cat', '🐱': 'em_cat', '🐈': 'em_cat', '👯': 'em_cat', '❔': 'em_cat', '🎲': 'boon_gift', '🎁': 'boon_gift', '🔭': 'boon_scope', '🍀': 'boon_clover', '🎟': 'boon_coupon',
  '🌈': '@rainbow', '🍺': 'em_mug', '❤': 'em_heart', '💔': 'em_broken', '💚': 'ico_heal', '📕': 'lobby_book', '📖': 'lobby_book', '🌱': 'em_sprout', '🌿': 'em_sprout', '🎪': 'em_tent', '🌪': 'em_tornado', '🌙': 'em_moon',
  '🌬': 'el_snow_flurry', '🌫': 'fx_spore', '🧲': '@magnet', '♻': 'ico_reset', '🔀': 'ico_reset', '✂': 'ico_split', '💠': 'ult_vfx_blizzard', '🍞': '@golddough', '🍯': 'lobby_potion', '🏡': 'castle', '☰': 'em_menu', '▶': 'ico_play',
};
const EMO_RE = /(?![★☆])\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*/gu;
const EMO_HAS = /(?![★☆])\p{Extended_Pictographic}/u;
const emoKey = e => EMO_ART[String.fromCodePoint(e.codePointAt(0))];
// 文字切成 [字串|圖示] 片段（加上快取避免重複跑正規表示式）
const _emoCache = new Map();
const emoSplit = str => {
  const hit = _emoCache.get(str);
  if (hit) return hit;
  const out = []; let i = 0;
  for (const m of str.matchAll(EMO_RE)) { if (m.index > i) out.push({ t: str.slice(i, m.index) }); const k = emoKey(m[0]); if (k) out.push({ k }); i = m.index + m[0].length; if (!k && str[i] === ' ') i++; }
  if (i < str.length) out.push({ t: str.slice(i) });
  if (_emoCache.size >= 300) _emoCache.delete(_emoCache.keys().next().value);
  _emoCache.set(str, out);
  return out;
};
const EMO_DIR = { golddough: 'units' };
const emoURL = k => k[0] === '@' ? `./assets/${EMO_DIR[k.slice(1)] || 'projectiles'}/${k.slice(1)}.${EMO_DIR[k.slice(1)] ? 'webp' : 'png'}` : `./assets/ui/${k}.webp`;
const _numRe = /^[\d.,+\-%/:xX\s]+$/;
function emoDOM(root) {
  const todo = [];
  if (root.nodeType === 3) { if (!_numRe.test(root.data) && EMO_HAS.test(root.data)) todo.push(root); }
  else if (root.nodeType === 1) { const w = document.createTreeWalker(root, 4); while (w.nextNode()) if (!_numRe.test(w.currentNode.data) && EMO_HAS.test(w.currentNode.data)) todo.push(w.currentNode); }
  for (const n of todo) {
    const p = n.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) continue;
    const f = document.createDocumentFragment();
    for (const s of emoSplit(n.data)) if (s.t) f.append(s.t); else { const im = document.createElement('img'); im.className = 'em-i'; im.alt = ''; im.decoding = 'async'; im.src = emoURL(s.k); f.append(im); }
    p.replaceChild(f, n);
  }
}
new MutationObserver(L => { for (const m of L) if (m.type === 'characterData') emoDOM(m.target); else m.addedNodes.forEach(emoDOM); }).observe(document.body, { childList: true, characterData: true, subtree: true });
emoDOM(document.body);
// 全域非同步錯誤與 Service Worker 更新提示
window.addEventListener('unhandledrejection', e => {
  if (e && e.reason && /AbortError|NotAllowedError/i.test(String(e.reason))) e.preventDefault();
});
// 畫布文字（飄字、橫幅、戰績圖）
{
  const P = CanvasRenderingContext2D.prototype, fill = P.fillText, stroke = P.strokeText, meas = P.measureText;
  const px = c => { const m = /([\d.]+)px/.exec(c.font); return m ? +m[1] : 12; };
  const segs = (c, str) => { const z = px(c) * 1.28; let w = 0; const a = emoSplit(str); for (const s of a) { s.w = s.t ? meas.call(c, s.t).width : z; w += s.w; } return { a, w, z }; };
  const run = (c, str, x, y, op) => {
    const { a, w, z } = segs(c, str), al = c.textAlign; let X = al === 'center' ? x - w / 2 : al === 'right' || al === 'end' ? x - w : x;
    const b = c.textBaseline, fs = px(c), my = b === 'middle' ? y : b === 'top' || b === 'hanging' ? y + fs * 0.5 : b === 'bottom' ? y - fs * 0.5 : y - fs * 0.36;
    c.textAlign = 'left';
    for (const s of a) {
      if (s.t) op.call(c, s.t, X, y);
      else if (op === fill) { const im = SPRITES[s.k.replace('@', '')]; if (im && im.complete && im.naturalWidth) { const q = (z * 0.94) / Math.max(im.naturalWidth, im.naturalHeight), iw = im.naturalWidth * q, ih = im.naturalHeight * q; c.drawImage(im, X + (z - iw) / 2, my - ih / 2, iw, ih); } }
      X += s.w;
    }
    c.textAlign = al;
  };
  P.fillText = function (t, x, y, m) { t = String(t); if (EMO_HAS.test(t)) run(this, t, x, y, fill); else if (m === undefined) fill.call(this, t, x, y); else fill.call(this, t, x, y, m); };
  P.strokeText = function (t, x, y, m) { t = String(t); if (EMO_HAS.test(t)) run(this, t, x, y, stroke); else if (m === undefined) stroke.call(this, t, x, y); else stroke.call(this, t, x, y, m); };
  P.measureText = function (t) { t = String(t); return EMO_HAS.test(t) ? { width: segs(this, t).w } : meas.call(this, t); };
}
const SAVE_KEY = 'tavernDefense.save.v1';
const BEST_KEY = 'tavernDefense.best.v1';
const SOUND_KEY = 'tavernDefense.sound.v1';
const META_KEY = 'tavernDefense.meta.v1';
const STAR_PER_DIA = 10, UNIT_COST = 3, REROLL_COST = 1, WAVES_PER_STAGE = 10, ROUND_GOLD = 10;
// 商店張數：index = 廚房等級，每升一級多 1 張（想調整張數改這裡就好；爐石原版約為 3/4/4/5/5/6）
const SHOP_SLOTS = [0, 5, 6, 7, 8, 9, 10];
const shopSlots = lv => SHOP_SLOTS[clamp(lv || 1, 1, 6)];
// 關卡難度：每關波次強度重新起算，再逐關乘上此倍率
// 難度曲線（怪物血量）：grow＝每波成長；stage＝各關倍率；ramp＝關卡倍率在第 1 波先套用多少（後面波次才逐漸加滿）
const BAL = { base: 20, spd: 1.05, boss: 24, step: 0.35, grow: 1.19, ramp: 0.50 };
const SPELL_RATE = 0.12;                       // 商店法術卡出現率
// 每輪最多就 10 金幣；超過上限的溢出金幣會轉換為烤箱預熱值，不會完全浪費
const gainGold = n => {
  const cap = roundGold(), next = S.gold + n, extra = next - cap;
  S.gold = Math.min(cap, next);
  if (extra > 0 && typeof addHeat === 'function' && (S.phase === 'prep' || S.phase === 'wave')) addHeat(extra * 6);
};
const UPGRADE_COST = [0, 5, 7, 8, 9, 10, 0];   // index = 目前廚房等級 → 升到下一級的基本花費
// 合體一定划算：二階 ＞ 兩隻一階，三階 ≫ 三隻一階（攻速另有 +12%／+24%）
const TIER_MUL = [0, 1, 2.6, 5.4];
const TIER_POWER = [0, 1, 2.2, 4.2];           // 右側技能用的階級權重
const PCT_MUL = [0, 1, 1.8, 2.2];             // 百分比重傷倍率
const AURA_MUL = [0, 1, 2.4, 4.5];             // 光環加成倍率
const TIER_NAME = ['', '銅', '銀', '金'];
const TIER_COLOR = ['', '#cd7f32', '#cbd5e1', '#f5b942'];
const TIER_FRAME = ['', '銅牌Ⅰ', '銀牌Ⅱ', '金牌Ⅲ'];
const TIER_ROMAN = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ'];
const SKILL_RIGHT_GUTTER = 52;                 // 右側技能列保留寬度 (px)
const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';

const { FAMILY, CARDS, SPELLS, SPECIAL, CARD, KEEPERS, SYN_INFO } = window.TD_DATA;
const kFace = k => `./assets/keepers/face/${k.id}.webp`;
const keeper = () => KEEPERS.find(k => k.id === (S && S.keeper)) || null;
const isKeeper = id => !!(S && S.keeper === id);
const HEAT_MAX = 100, GOLDEN_TIME = 8;

// 怪物圖鑑：多種戰術類型（一般 / 飛行直線穿越 / 分裂 / 護盾 / 治療 / 狂暴 / 拆塔 / 時停 / 菁英 / Boss）
const ENEMY_TYPES = [
  { name: '草莓果凍', sprite: 'slime_red',    color: '#e8606e', hp: 1.0, spd: 1.0 },
  { name: '藍莓果凍', sprite: 'slime_blue',   color: '#6f9be8', hp: 0.72, spd: 1.42 },
  { name: '檸檬果凍', sprite: 'slime_yellow', color: '#f2cf5b', hp: 1.2, spd: 1.0 },
  { name: '葡萄果凍', sprite: 'slime_purple', color: '#a57ad6', hp: 0.65, spd: 1.55 },
  { name: '抹茶果凍', sprite: 'slime_green',  color: '#8fc46a', hp: 1.65, spd: 0.85 },
  { name: '可可果凍', sprite: 'slime_brown',  color: '#9a6a48', hp: 2.5, spd: 0.7 },
];
const FLY_ENEMY   = { name: '馬卡龍飛龍', sprite: 'slime_purple', color: '#d7a2ff', flying: true, hp: 0.9, spd: 0.92 };
const SPLIT_ENEMY = { name: '夾心千層派', sprite: 'slime_yellow', color: '#f0b86e', split: 2, hp: 1.4, spd: 0.88 };
const SHARD_ENEMY = { name: '酥皮小碎屑', sprite: 'slime_brown',  color: '#d49d6a', hp: 0.35, spd: 1.85 };
const SHIELD_ENEMY= { name: '硬糖騎士怪', sprite: 'slime_blue',   color: '#6bb8f0', shieldMul: 0.65, hp: 1.5, spd: 0.78 };
const HEAL_ENEMY  = { name: '奶油補師怪', sprite: 'slime_green',  color: '#7ed69a', healer: true, hp: 1.25, spd: 0.82 };
const RAGE_ENEMY  = { name: '跳跳焦糖怪', sprite: 'slime_red',    color: '#ff7b54', enrage: true, hp: 1.15, spd: 1.05 };
const ELITE = { name: '焦糖布丁王', sprite: 'pudding', color: '#e9b35a' };
// 特殊怪：拆塔怪會反擊使貓咪暈眩；時停怪會凍結貓咪 (糖霜薄盾或 🔥 技能可抵擋/解除)
const SMASHER = { name: '焦餅拆塔怪', sprite: 'smasher', color: '#7a4a2a', ability: 'smash', range: 1.6, cd: 4.5, dur: 3 };
const FREEZER = { name: '冰棒時停怪', sprite: 'freezer', color: '#8fd3ff', ability: 'freeze', range: 1.9, cd: 5.2, dur: 2.8 };
// 干擾怪：專門找貓咪麻煩。糖霜護盾可以擋下，金牌三階與胖橘貓不怕被搬走
const MISCHIEF = {
  bite:   { name: '辣椒蠟燭鬼', sprite: 'chili', color: '#e8503c', ability: 'bite', range: 1.9, cd: 4.2, dur: 4, hp: 1.5, spd: 0.95, size: 0.74 },
  swap:   { name: '搗亂星精靈', sprite: 'prank', color: '#ff8ac0', ability: 'swap', range: 2.1, cd: 6, dur: 0.8, maxTier: 2, light: true, hp: 1.4, spd: 0.85, size: 0.7 },
  bounce: { name: '退貨書靈', sprite: 'bookmark', color: '#d8506a', ability: 'bounce', range: 1.9, cd: 8, dur: 0, maxTier: 2, light: true, hp: 1.7, spd: 0.8, size: 0.76 },
  gulp:   { name: '貪吃珍奶怪', sprite: 'glutton', color: '#8fc46a', ability: 'gulp', range: 1.8, cd: 7, dur: 0, maxTier: 1, light: true, hp: 2.2, spd: 0.75, size: 0.84 },
  frost:  { name: '寒冰企鵝王', sprite: 'frostking', color: '#4f8fe0', ability: 'frost', range: 2.2, cd: 6.5, dur: 1.6, hp: 2.4, spd: 0.78, size: 0.86 },
};
// 每關會出現的干擾怪（越後面種類越多）
function mischiefFor(st) {
  const ch = chapOf(st), sb = subOf(st), M = MISCHIEF;
  if (ch === 1) return sb < 3 ? [] : sb === 3 ? [M.bite] : sb === 4 ? [M.bite, M.swap] : [M.bite, M.swap, M.bounce];
  const all = [M.bite, M.swap, M.bounce, M.gulp, M.frost];
  return ch === 2 ? [...new Set([all[(sb - 1) % 5], all[(sb + 1) % 5], M.gulp])] : ch === 3 ? [...new Set([all[(sb - 1) % 5], all[(sb + 2) % 5], M.frost, M.gulp])] : all;
}
// 地形專屬敵人：每張地圖 2 種，各有不同特性
const PEARL = { name: '黑糖珍珠', sprite: 'pearl', color: '#5a3524', hp: 0.3, spd: 1.7, size: 0.42 };
const LOCAL_MOBS = [
  [ { name: '孢子蘑菇怪', sprite: 'shroom', color: '#d9665a', trait: 'spore', hp: 1.5, spd: 0.85, size: 0.74 },
    { name: '蜂蜜小蜂群', sprite: 'bee', color: '#f8c545', trait: 'swarm', flying: true, hp: 0.32, spd: 1.15, size: 0.5 } ],
  [ { name: '岩糖甲蟲怪', sprite: 'beetle', color: '#d9903c', trait: 'armor', hp: 1.5, spd: 0.72, size: 0.78 },
    { name: '鬆餅滾輪怪', sprite: 'waffle', color: '#e3a24d', trait: 'roll', hp: 1.3, spd: 0.8, size: 0.72 } ],
  [ { name: '書頁幽靈怪', sprite: 'ghostbook', color: '#b9a8ff', trait: 'phase', hp: 1.25, spd: 0.9, size: 0.76 },
    { name: '星糖精靈怪', sprite: 'starling', color: '#ffd95e', trait: 'blink', hp: 1.05, spd: 0.85, size: 0.7 } ],
  [ { name: '珍珠奶茶怪', sprite: 'boba', color: '#d9a878', trait: 'boba', split: 3, into: PEARL, hp: 1.5, spd: 0.8, size: 0.78 },
    { name: '薄荷企鵝怪', sprite: 'penguin', color: '#7fd6c6', trait: 'slide', hp: 1.2, spd: 1.15, size: 0.7 } ],
  [ { name: '燭火小惡魔', sprite: 'candle', color: '#ff8a3c', trait: 'ember', hp: 1.35, spd: 0.95, size: 0.74 },
    { name: '黑巧克力騎士', sprite: 'choco', color: '#6d4230', trait: 'revive', hp: 1.6, spd: 0.75, size: 0.82 } ],
];
const CHAPTERS = [
  { name: '甜點小鎮', story: '甜點小鎮的麵包一夜之間全被偷光，怪物的口水一路滴到城門口。', ico: '🌱', rule: '輕鬆入門：亂擺也能開心過關', filter: 'none', power: [1.3, 1.6, 2.0, 2.4, 2.9] },
  { name: '搗蛋市集', story: '怪物換上小丑裝混進市集，連貓咪都想騙回家當寵物。', ico: '🎪', rule: '輕鬆有趣：小心吞貓與退貨怪', filter: 'saturate(1.15) hue-rotate(-14deg)', power: [2.4, 2.8, 3.3, 3.8, 4.4] },
  { name: '疾風山谷', story: '山谷的風把麵包香吹了三百里，更餓的怪物全都追來了。', ico: '🌪️', rule: '開始動腦：敵人速度 +10%，第 8 波多菁英', filter: 'hue-rotate(24deg) brightness(.95)', power: [4.2, 4.8, 5.4, 6.0, 6.7] },
  { name: '永夜冰原', story: '寒風想吹熄最後的爐火，領主們決定輪流用屁股擋風。', ico: '🌙', rule: '進階挑戰：每 12 秒寒風緩速貓咪', filter: 'hue-rotate(48deg) brightness(.72) saturate(.95)', power: [5.2, 6.0, 6.8, 7.6, 8.5] },
  { name: '終焉盛宴', story: '魔王們包下整張長桌，就等這座烤箱上菜。絕對不准！', ico: '👑', rule: '終極試煉：寒風＋雙魔王，需搭配特殊陣容', filter: 'hue-rotate(-32deg) brightness(.8) saturate(1.3)', power: [6.4, 7.6, 9.0, 10.6, 13.0] },
];
const STAGES_PER = 5, LAST_STAGE = 25;
const chapOf = st => Math.min(5, Math.ceil(st / STAGES_PER)), subOf = st => (st - 1) % STAGES_PER + 1;
const chapNow = () => chapOf(S.stage);
const stLabel = st => `${chapOf(st)}-${subOf(st)}`;
// 決定怪物數量、種類的「等效關卡」：後面章節比較高，但不會無限膨脹
const effLv = () => { const c = chapNow(), b = subOf(S.stage); return c === 1 ? b : Math.round(b * 0.6 + 1.6 + (c - 2) * 0.9); };
const BOSS_NAMES = ['森林莓果魔王', '焦糖峽谷魔王', '星月書庫魔王', '奶茶護城魔王', '終焉蛋糕魔王'];
const localMobs = () => LOCAL_MOBS[(subOf(S.stage) - 1 + (S.mode === 'endless' ? Math.floor((S.wave - 1) / WAVES_PER_STAGE) : 0)) % LOCAL_MOBS.length];
// 本波會出現的地形敵人（第 2 波起；第 4 波起兩種一起出現）
const localWave = w => { const [a, b] = localMobs(); return w < 2 ? [] : w < 4 ? [w % 2 ? b : a] : [a, b]; };
const BALLOON_ENEMY = { name: '草莓氣球果凍', sprite: 'balloon', color: '#ff8da1', flying: true, hp: 1.05, spd: 0.86, dropCandy: true };
const MIRRORSHIELD_ENEMY = { name: '焦糖鏡盾怪', sprite: 'mirrorshield', color: '#f5c26b', shieldMul: 0.95, reflect: true, hp: 1.55, spd: 0.76 };
const DONUTMAG_ENEMY = { name: '甜甜圈磁鐵怪', sprite: 'donutmag', color: '#c4865e', hp: 2.1, spd: 0.72, armorMul: 0.08 };
const HOURGLASS_ENEMY = { name: '糖沙沙漏怪', sprite: 'hourglass', color: '#c7a4ff', hp: 1.25, spd: 0.95, hasteAura: true };
const MACARON_RED = { name: '紅莓雙子魔王', sprite: 'macaron_red', color: '#ff6b8b', hp: 1.0, spd: 0.62, bossTwin: true };
const MACARON_BLUE = { name: '藍莓雙子魔王', sprite: 'macaron_blue', color: '#6ba8ff', hp: 1.0, spd: 0.66, bossTwin: true };
const BOSS  = { name: '魔王草莓蛋糕', sprite: 'cake_boss', color: '#f08a9a' };
// 怪物圖鑑目錄（只有實際在關卡中遭遇過的怪物才會顯示）
const MONSTER_CODEX = [
  { name: '草莓果凍',   sprite: 'slime_red',    tag: '一般',     desc: '基礎甜點史萊姆，成群前進。' },
  { name: '藍莓果凍',   sprite: 'slime_blue',   tag: '高速',     desc: '移動速度較快，會突進衝撞。' },
  { name: '檸檬果凍',   sprite: 'slime_yellow', tag: '堅韌',     desc: '血量偏高，會躍起下壓攻擊。' },
  { name: '葡萄果凍',   sprite: 'slime_purple', tag: '疾速',     desc: '體積嬌小但移動非常迅速。' },
  { name: '抹茶果凍',   sprite: 'slime_green',  tag: '厚血',     desc: '耐打型怪物，穩步逼近主堡。' },
  { name: '可可果凍',   sprite: 'slime_brown',  tag: '重裝',     desc: '超高血量但移動緩慢，會重擊壓制。' },
  { name: '馬卡龍飛龍', sprite: 'slime_purple', tag: '飛行',     desc: '無視地面路線與召喚物，直線飛向主堡；僅遠程可擊中。' },
  { name: '夾心千層派', sprite: 'slime_yellow', tag: '分裂',     desc: '擊倒後會分裂出 2 隻酥皮小碎屑繼續前進。' },
  { name: '酥皮小碎屑', sprite: 'slime_brown',  tag: '分裂體',   desc: '移動極快的迷你碎片，數量龐大。' },
  { name: '硬糖騎士怪', sprite: 'slime_blue',   tag: '護盾',     desc: '自帶糖衣護盾，EMP 與破甲可有效剋制。' },
  { name: '奶油補師怪', sprite: 'slime_green',  tag: '治療',     desc: '定期釋放治療泡泡，回復周圍怪物生命。' },
  { name: '跳跳焦糖怪', sprite: 'slime_red',    tag: '狂暴',     desc: '血量低於一半時進入狂暴狀態，大幅加速。' },
  { name: '孢子蘑菇怪', sprite: 'shroom', tag: '林間曲徑', desc: '倒下時噴出孢子，附近貓咪攻速變慢 2.5 秒。' },
  { name: '蜂蜜小蜂群', sprite: 'bee', tag: '林間曲徑', desc: '三隻一組直線飛向主堡，近戰打不到。' },
  { name: '岩糖甲蟲怪', sprite: 'beetle', tag: '雙折峽谷', desc: '硬殼會抵銷小傷害；用重擊、破甲對付。' },
  { name: '鬆餅滾輪怪', sprite: 'waffle', tag: '雙折峽谷', desc: '直線越滾越快，轉彎或被減速就會慢下來。' },
  { name: '書頁幽靈怪', sprite: 'ghostbook', tag: '迷蹤迴廊', desc: '每隔幾秒翻進書頁隱身，期間不會受傷。' },
  { name: '星糖精靈怪', sprite: 'starling', tag: '迷蹤迴廊', desc: '定時向前瞬移一格，冰凍可以打斷。' },
  { name: '珍珠奶茶怪', sprite: 'boba', tag: '護城河', desc: '打破後滾出 3 顆黑糖珍珠。' },
  { name: '黑糖珍珠', sprite: 'pearl', tag: '護城河', desc: '從奶茶杯滾出來的小珍珠，跑得很快。' },
  { name: '薄荷企鵝怪', sprite: 'penguin', tag: '護城河', desc: '滑冰高手，完全不怕減速和冰凍。' },
  { name: '燭火小惡魔', sprite: 'candle', tag: '魔王祭壇', desc: '灼燒反而會幫牠回血；冰霜攻擊有 1.5 倍傷害。' },
  { name: '黑巧克力騎士', sprite: 'choco', tag: '魔王祭壇', desc: '第一次倒下會以 40% 血量復活。' },
  { name: '辣椒蠟燭鬼', sprite: 'chili', tag: '干擾：攻擊', desc: '噴辣椒火咬貓咪，讓牠 4 秒內攻擊力 -45%。' },
  { name: '搗亂星精靈', sprite: 'prank', tag: '干擾：換位', desc: '把兩隻二階以下的貓咪對調位置，打亂陣型。' },
  { name: '退貨書靈', sprite: 'bookmark', tag: '干擾：退回', desc: '把二階以下的貓咪收回手牌（強化會保留）；第 4 章起連旁邊的一階貓也一起收走。' },
  { name: '貪吃珍奶怪', sprite: 'glutton', tag: '干擾：吞食', desc: '把一階貓咪吸進杯子帶走！在牠進主堡前打倒牠，貓咪就會回來。' },
  { name: '寒冰企鵝王', sprite: 'frostking', tag: '干擾：冰凍', desc: '凍住一隻貓咪，並讓周圍的貓咪一起緩速。' },
  { name: '焦餅拆塔怪', sprite: 'smasher',      tag: '拆塔',     desc: '揮舞焦糖大棒反擊貓咪，使其短暫暈眩。' },
  { name: '冰棒時停怪', sprite: 'freezer',      tag: '時停',     desc: '釋放寒氣冰環凍結場上貓咪，糖霜盾可抵擋。' },
  { name: '焦糖布丁王', sprite: 'pudding',      tag: '菁英',     desc: '第 5 波登場的強力菁英王，會暈眩貓咪並重擊召喚物。' },
  { name: '魔王草莓蛋糕', sprite: 'cake_boss',  tag: '魔王',     desc: '關卡最終大 Boss，擁有範圍重擊與拆塔能力。' },
  { name: '草莓氣球果凍', sprite: 'balloon',      tag: '飛行',     desc: '飄浮空中的草莓熱氣球果凍，無視地面路線，僅遠程可擊落。' },
  { name: '焦糖鏡盾怪',   sprite: 'mirrorshield', tag: '鏡盾',     desc: '覆蓋厚實焦糖鏡面護盾，需要破甲或 EMP 優先擊破。' },
  { name: '甜甜圈磁鐵怪', sprite: 'donutmag',     tag: '重裝',     desc: '硬殼厚血甜甜圈，專門吸收前線火力。' },
  { name: '糖沙沙漏怪',   sprite: 'hourglass',    tag: '加速',     desc: '散發糖沙氣場，讓周圍怪物加快移動速度。' },
  { name: '紅莓雙子魔王', sprite: 'macaron_red',  tag: '雙子魔王', desc: '第 3 / 5 章第 10 波登場的紅莓雙子 Boss，擅長壓迫前線。' },
  { name: '藍莓雙子魔王', sprite: 'macaron_blue', tag: '雙子魔王', desc: '第 3 / 5 章第 10 波登場的藍莓雙子 Boss，散發寒氣牽制貓咪。' },
];

// 地圖：路徑為軸向對齊的轉折點 [col,row]，第一點可在格外(入口)，最後一點為主堡
// blocked: 不可放置的水域 ('water') 或山丘 ('mountain') 地形障礙（避開路徑）
const MAPS = [
  { name: '林間曲徑', bg: '#22301d', tile: '#2a3a24', tile2: '#26351f', path: [[-1,1],[6,1],[6,4],[1,4],[1,7],[5,7],[5,9]],
    terrain: { label: '森林草地', fams: ['summon', 'aura'], dmg: 0.2, spd: 0.15 },
    blocked: [[0,5,'water'],[0,6,'water'],[7,2,'mountain'],[7,3,'mountain'],[3,2,'water'],[4,2,'water'],[3,9,'mountain'],[7,8,'mountain'],[2,6,'mountain']] },
  { name: '雙折峽谷', bg: '#33261a', tile: '#3d2e20', tile2: '#38291c', path: [[1,-1],[1,3],[6,3],[6,6],[2,6],[2,8],[6,8],[6,9]],
    terrain: { label: '焦糖岩谷', fams: ['fire', 'mech'], dmg: 0.2, spd: 0.15 },
    blocked: [[0,1,'mountain'],[0,2,'mountain'],[3,1,'mountain'],[4,1,'mountain'],[7,0,'water'],[7,1,'water'],[0,7,'water'],[0,8,'water'],[4,4,'water'],[4,5,'mountain']] },
  { name: '迷蹤迴廊', bg: '#1f2433', tile: '#28304a', tile2: '#242b42', path: [[-1,1],[6,1],[6,7],[4,7],[4,3],[1,3],[1,9]],
    terrain: { label: '星月秘境', fams: ['elem', 'neutral'], dmg: 0.2, spd: 0.15 },
    blocked: [[2,6,'water'],[0,6,'mountain'],[0,7,'mountain'],[7,4,'mountain'],[7,5,'mountain'],[3,0,'water'],[4,0,'water']] },
  { name: '護城河',   bg: '#1b2b30', tile: '#23383e', tile2: '#203338', path: [[-1,5],[1,5],[1,1],[6,1],[6,4],[3,4],[3,7],[6,7],[6,9]],
    terrain: { label: '冰糖水岸', fams: ['frost', 'summon'], dmg: 0.2, spd: 0.15 },
    blocked: [[0,0,'water'],[0,2,'water'],[0,3,'water'],[3,2,'water'],[4,2,'water'],[5,2,'water'],[4,5,'water'],[4,6,'water'],[7,4,'mountain'],[7,5,'mountain'],[1,8,'mountain']] },
  { name: '魔王祭壇', bg: '#2e1a1e', tile: '#3b2227', tile2: '#351e23', path: [[0,-1],[0,2],[6,2],[6,4],[1,4],[1,6],[6,6],[6,8],[3,8],[3,9]],
    terrain: { label: '烈焰聖殿', fams: ['fire', 'elem'], dmg: 0.25, spd: 0.15 },
    blocked: [[2,0,'mountain'],[3,0,'mountain'],[4,0,'mountain'],[7,1,'water'],[7,2,'water'],[0,7,'water'],[0,8,'water'],[3,3,'mountain'],[4,5,'water'],[7,7,'mountain']] },
];

const W = 'water', K = 'mountain';
const ALT_PATHS = [
  { path: [[8,0],[2,0],[2,3],[6,3],[6,6],[1,6],[1,9]], blocked: [[0,1,W],[0,2,W],[7,2,K],[4,1,K],[4,5,W],[3,8,K],[7,8,W],[5,8,K]] },
  { path: [[-1,2],[3,2],[3,0],[6,0],[6,5],[1,5],[1,8],[5,8],[5,9]], blocked: [[0,0,K],[1,0,K],[4,3,W],[0,7,W],[7,7,K],[7,8,K],[3,7,K],[2,4,W]] },
  { path: [[3,-1],[3,2],[0,2],[0,7],[4,7],[4,4],[7,4],[7,8],[5,8],[5,9]], blocked: [[1,4,W],[2,4,W],[5,1,K],[6,1,K],[5,6,W],[2,9,K],[1,0,K]] },
  { path: [[-1,2],[6,2],[6,5],[2,5],[2,8],[5,8],[5,9]], blocked: [[0,4,W],[0,5,W],[7,6,K],[4,6,W],[3,3,K],[2,0,W],[5,0,W],[7,3,K]] },
  { path: [[7,-1],[7,3],[3,3],[3,1],[0,1],[0,6],[5,6],[5,8],[2,8],[2,9]], blocked: [[1,3,W],[2,4,W],[5,1,K],[6,1,K],[7,5,W],[7,6,W],[3,5,K],[0,8,K]] },
];
const END_PATHS = [
  { path: [[-1,0],[7,0],[7,4],[2,4],[2,2],[0,2],[0,7],[6,7],[6,9]], blocked: [[4,2,K],[5,2,K],[2,6,W],[4,6,W],[4,9,K],[1,9,W]] },
  { path: [[4,-1],[4,2],[1,2],[1,7],[4,7],[4,4],[7,4],[7,9]], blocked: [[2,0,K],[6,1,W],[7,1,W],[2,4,K],[0,8,W],[5,9,K],[5,6,W]] },
  { path: [[0,-1],[0,8],[3,8],[3,1],[6,1],[6,9]], blocked: [[1,3,K],[2,6,W],[4,3,W],[5,6,K],[7,2,K],[7,6,W],[2,0,W]] },
  { path: [[7,-1],[7,2],[0,2],[0,5],[6,5],[6,8],[3,8],[3,9]], blocked: [[2,6,W],[3,6,W],[4,3,K],[2,3,K],[1,0,W],[4,0,W],[7,6,K]] },
  { path: [[8,1],[1,1],[1,4],[6,4],[6,7],[3,7],[3,9]], blocked: [[4,2,K],[3,2,K],[0,6,W],[1,6,W],[7,3,W],[7,8,K],[5,9,W],[4,5,K]] },
];
const SKILLS = [
  { fam: 'fire',   emoji: '🔥', sprite: 'skill_fire',   name: '烤爐火球', full: '烤爐火球', cd: 18, auto: true },
  { fam: 'frost',  emoji: '❄️', sprite: 'skill_frost',  name: '糖霜冰凍', full: '糖霜暴風雪', cd: 24 },
  { fam: 'summon', emoji: '🍪', sprite: 'skill_summon', name: '緊急召喚', full: '薑餅緊急召喚', cd: 20, auto: true },
  { fam: 'mech',   emoji: '⚙️', sprite: 'skill_mech',   name: '過載加速', full: '過載加速', cd: 24 },
  { fam: 'aura',   emoji: '📯', sprite: 'skill_aura',   name: '戰吼鼓舞', full: '戰吼鼓舞', cd: 24 },
];

// =====================================================================
// 工具
// =====================================================================
const $ = s => document.querySelector(s);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[(Math.random() * arr.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = n => n >= 10000 ? (n / 1000).toFixed(0) + 'k' : n >= 1000 ? (n / 1000).toFixed(1) + 'k' : n >= 10 ? Math.round(n) + '' : n.toFixed(1).replace(/\.0$/, '');
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
function weightedPick(items, weights) {
  const total = weights.reduce((s, w) => s + w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 無痕模式等 */ } }
function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { } }

// =====================================================================
// 音效 (Web Audio 合成)
// =====================================================================
const VOL_KEY = 'tavernDefense.vol.v1';
const Vol = (() => { const n = v => Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1; let d = {}; try { d = JSON.parse(lsGet(VOL_KEY) || '{}') || {}; } catch (e) { } return { m: n(d.m), s: n(d.s) }; })();   // m＝音樂、s＝音效與語音
const Snd = { ctx: null, on: lsGet(SOUND_KEY) !== '0', last: {} };
function ensureAudio() {
  if (typeof startMusic === 'function') startMusic();
  if (!Snd.ctx) { try { Snd.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } }
  if (Snd.ctx.state === 'suspended') Snd.ctx.resume();
  loadSfx();
}
const SFX_FILES = ['sp_potion', 'sp_sugarshield', 'sp_wallshield', 'sp_frosttrap', 'sp_haste', 'golddough', 'k_thunder', 'k_angel', 'k_shadow', 'k_ice', 'k_encore', 'k_feast', 'leap', 'slam', 'levelup', 'freeze', 'thaw', 'card', 'spell', 'merge3', 'place', 'buy', 'sell', 'cast', 'kill', 'hurt', 'bonk', 'start', 'err', 'coin', 'win', 'roll', 'aura', 'bite', 'boss', 'bounce', 'buff', 'elite', 'fire', 'frost', 'gold', 'gulp', 'ice', 'mech', 'merge', 'oven', 'reborn', 'rescue', 'shield', 'summon', 'swap', 'wall', 'wind'];
const SFX_VOL = { sp_potion: 0.6, sp_sugarshield: 0.6, sp_wallshield: 0.65, sp_frosttrap: 0.65, sp_haste: 0.6, golddough: 0.65, k_thunder: 0.75, k_angel: 0.7, k_shadow: 0.7, k_ice: 0.7, k_encore: 0.7, k_feast: 0.75, fire: 0.6, frost: 0.6, summon: 0.55, mech: 0.55, aura: 0.55, leap: 0.4, slam: 0.7, levelup: 0.7, freeze: 0.55, thaw: 0.5, card: 0.55, spell: 0.6, merge3: 0.75, place: 0.35, kill: 0.22, bonk: 0.25, hurt: 0.5, err: 0.35, roll: 0.6, coin: 0.4, buy: 0.4, start: 0.5, win: 0.55, cast: 0.5, boss: 0.75, elite: 0.65, reborn: 0.7, gold: 0.55, oven: 0.5, wind: 0.4, merge: 0.6, ice: 0.4, bite: 0.4 };
// 音效檔：第一次點擊後才下載。雙擊 index.html 開啟（file://）時不能 fetch，改用 <audio> 播放
const SFX_LOCAL = location.protocol === 'file:';
// 上場語音：VOICES 列出的貓會播放 assets/audio/voice/<id>.mp3
const VOICES = new Set(['dash', 'eagle', 'tiramisu', 'cheese', 'pinball', 'carpet', 'mirror', 'mortar', 'boss_warn', 'elite_warn', 'lose', 'event_pop', 'recipe_hit', 'vacuum', 'mushy', 'pepper', 'hypno', 'maestro', 'angel', 'angler', 'archer', 'assassin', 'banner', 'clear', 'clock', 'dragon', 'drummer', 'duo', 'elemking', 'fatcat', 'frostbow', 'gear', 'heart', 'horn', 'imp', 'k_abbess', 'k_apprentice', 'k_astro', 'k_auctioneer', 'k_boss', 'k_breeder', 'k_captain', 'k_cashier', 'k_diva', 'k_dragonchef', 'k_fairy', 'k_gambler', 'k_general', 'k_goldchef', 'k_iceheart', 'k_icequeen', 'k_pastry', 'k_phoenix', 'k_pirate', 'k_shadow', 'k_tank', 'k_thunder', 'k_timelord', 'k_twins', 'knight', 'lava', 'lucky', 'magbot', 'magcore', 'ninja', 'pyro', 'queen', 'rock', 'smith', 'spark', 'storm', 'titan', 'tower', 'treant', 'unicorn', 'water', 'wolf', 'yeti']);
const say = id => speak({ id });
function speak(u) {
  if (!Snd.on || !VOICES.has(u.id)) return;
  if (Snd.voice) Snd.voice.pause();
  const nar = /^(k_|boss_warn|elite_warn|lose|event_pop|recipe_hit)/.test(u.id);
  const a = Snd.voice = new Audio(`./assets/audio/voice/${u.id}.mp3`); a.volume = 0.95 * Vol.s; a.play().catch(() => {}); Music.duck = performance.now() + (nar ? 4200 : 1600);
}
function loadSfx() {
  if (SFX_LOCAL) { if (!Snd.el) { Snd.el = {}; for (const n of SFX_FILES) { const a = new Audio(`./assets/audio/sfx/${n}.mp3`); a.preload = 'auto'; Snd.el[n] = a; } } return; }
  if (Snd.buf || !Snd.ctx || !window.fetch) return;
  Snd.buf = {};
  for (const n of SFX_FILES) fetch(`./assets/audio/sfx/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => Snd.ctx.decodeAudioData(b, ok, no))).then(b => { Snd.buf[n] = b; }).catch(() => {});
}
function sfx(name) {
  if (!Snd.on || !Snd.ctx) return;
  const el = SFX_LOCAL && Snd.el && Snd.el[name], buf = Snd.buf && Snd.buf[name];
  if (!buf && !el) return;
  const now = performance.now();
  if (now - (Snd.last[name] || 0) < (name === 'kill' || name === 'bonk' ? 110 : 90)) return;
  Snd.last[name] = now;
  const vol = (SFX_VOL[name] || 0.45) * Vol.s;
  if (el) { const a = el.cloneNode(); a.volume = vol; a.play().catch(() => {}); }
  else { const n = Snd.ctx.createBufferSource(), g = Snd.ctx.createGain(); n.buffer = buf; g.gain.value = vol; n.connect(g); g.connect(Snd.ctx.destination); n.start(); }
  const dk = { boss: 2900, elite: 1700, reborn: 2200, merge3: 2000 }[name] || (name.startsWith('k_') ? 1800 : 0); if (dk) Music.duck = now + dk;
}

// =====================================================================
// 狀態
// =====================================================================
let S = null;            // 可存檔的持久狀態
let META = loadMeta();   // 跨局持久化星星與領主解鎖
const isEasy = () => META && META.diff === 'easy';
function loadMeta() {
  const def = { v2: 1, diff: 'normal', diffAsked: 0, dia: 0, stars: 0, totalEarned: 0, stageBest: {}, stageScores: {}, maxUnlockedStage: 1, unlocked: ['boss', 'pastry', 'cashier'], seenEnemies: [] };
  const raw = lsGet(META_KEY);
  if (!raw) return def;
  try {
    const m = JSON.parse(raw);
    if (!m || !Array.isArray(m.unlocked)) return def;
    if (!Array.isArray(m.seenEnemies)) m.seenEnemies = [];
    if (!m.stageScores || typeof m.stageScores !== 'object') m.stageScores = {};
    if (!m.maxUnlockedStage || m.maxUnlockedStage < 1) {
      const cleared = Object.keys(m.stageBest || {}).map(Number).filter(n => n >= 1);
      m.maxUnlockedStage = cleared.length ? Math.max(...cleared) + 1 : 1;
    }
    if (!m.v2) { m.v2 = 1; for (const id of ['astro', 'apprentice', 'thunder']) if (!m.unlocked.includes(id)) m.unlocked.push(id); }   // 舊玩家：原本能用的領主都保留
    return Object.assign(def, m);
  } catch (e) { return def; }
}
function saveMeta() { lsSet(META_KEY, JSON.stringify(META)); }
function markEnemySeen(name) {
  if (!name) return;
  if (!Array.isArray(META.seenEnemies)) META.seenEnemies = [];
  if (!META.seenEnemies.includes(name)) { META.seenEnemies.push(name); saveMeta(); }
}
const isKeeperUnlocked = k => !k.costDia || META.unlocked.includes(k.id);

const rt = {             // 戰鬥中暫時狀態 (不存檔)
  runToken: 1,
  goldenT: 0,
  enemies: [], allies: [], mush: [], projs: [], fx: [], floats: [],
  queue: [], later: [], parts: [], spawnT: 0, interval: 0.8, overT: 0, rallyT: 0, autoQ: [], links: [], syns: {}, time: 0, shake: 0,
};
let map = null;          // 目前地圖的計算資料
let paused = false;
let selected = null;     // 選取中的場上單位
let drag = null, pending = null;
let discoverQueue = 0;

function newState() {
  const hpBonus = isEasy() ? 10 : 0;
  return {
    v: 1, mode: null, stage: 1, wave: 1, phase: 'prep', gold: ROUND_GOLD, hp: 30 + hpBonus, maxHp: 30 + hpBonus, shield: 0,
    tavernLv: 1, tavernCost: UPGRADE_COST[1], shop: [], frozen: false, free: [], gift: [], pocket: [], units: [],
    kills: 0, stageKills: 0, stageLeaks: 0, maxTier: 1, stageMaxTier: 1, speed: 1, skillCd: {}, uid: 1,
    keeper: null, freeReroll: true, heat: 0, gateAlt: false, eventDue: false, seenRecipes: [], slotFree: 1, slotSpinsWave: 0,
    sellsThisWave: 0, stageSynHit: false, stageT3Count: 0, iceCloneCd: 0, saleSlot: false, boons: {}, boonDue: false, angelPick: 0, rollsUsed: 0, luckyRolls: 0,
  };
}
const globalWave = () => (S.stage - 1) * WAVES_PER_STAGE + S.wave;
const stageScale = () => 1 + 0.3 * (effLv() - 1);
// 戰鬥強度用的波次：每關從空場重來，所以只比上一關略高（globalWave 只用於最佳紀錄）
const battleWave = () => S.wave + (effLv() - 1) * 2;

function save() {
  if (!S || S.phase === 'over') return;
  const data = Object.assign({}, S, {
    phase: S.phase === 'wave' ? 'prep' : S.phase,
    units: S.units.concat(rt.enemies.filter(e => e.belly && !e.dead).map(e => e.belly)).map(u => ({ uid: u.uid, id: u.id, tier: u.tier, c: u.c, r: u.r, bonusDmg: u.bonusDmg, bonusRate: u.bonusRate, mags: u.mags, bless: u.bless, enA: u.enA, enS: u.enS, kills: u.kills, paid: u.paid })),
  });
  lsSet(SAVE_KEY, JSON.stringify(data));
  // 同步自動存進目前啟用的存檔格（1～3）
  try {
    const slotN = (META && META.activeSlot >= 1 && META.activeSlot <= 3) ? META.activeSlot : 1;
    lsSet(SLOT_KEY(slotN), JSON.stringify({ app: 'tavern-defense', v: 1, t: Date.now(), meta: META, best: lsGet(BEST_KEY), state: data }));
  } catch (e) {}
}
function load() {
  let raw = lsGet(SAVE_KEY);
  if (!raw) { const c = lsGet(CAMP_KEY); if (c && c !== 'null') { raw = c; lsSet(SAVE_KEY, c); } lsDel(CAMP_KEY); }   // 特殊模式結束後直接關掉網頁：接回主線
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    if (!d || d.v !== 1 || !Array.isArray(d.units)) return null;
    d.units = d.units.filter(u => CARD[u.id]).map(u => Object.assign(blankUnitRuntime(), u));
    d.shop = (d.shop || []).map(id => (id && CARD[id]) ? id : null);
    const slots = shopSlots(d.tavernLv);
    d.shop.length = Math.min(d.shop.length, slots);
    while (d.shop.length < slots) d.shop.push(null);
    d.free = (d.free || []).filter(id => CARD[id]); d.gift = (d.gift || []).filter(id => CARD[id]);
    d.pocket = Array.isArray(d.pocket) ? d.pocket.filter(id => CARD[id] && CARD[id].fam === 'spell').slice(0, 2) : [];
    if (!Array.isArray(d.seenRecipes)) d.seenRecipes = [];
    if (d.phase === 'wave') d.phase = 'prep';
    return Object.assign(newState(), d);
  } catch (e) { return null; }
}
function recordBest() {
  if (S.mode) return;
  const best = +(lsGet(BEST_KEY) || 0);
  const cur = globalWave();
  if (cur > best) lsSet(BEST_KEY, String(cur));
}
const bestText = () => { const b = +(lsGet(BEST_KEY) || 0); return b ? `${stLabel(Math.min(LAST_STAGE, Math.floor((b - 1) / 10) + 1))} 第${((b - 1) % 10) + 1}波` : '—'; };

// =====================================================================
// 地圖
// =====================================================================
const flipM = m => Object.assign({}, m, { path: m.path.map(([c, r]) => [COLS - 1 - c, r]), blocked: m.blocked.map(([c, r, k]) => [COLS - 1 - c, r, k]) });
function mapFor(st) {
  const b = subOf(st) - 1, c = chapOf(st), base = MAPS[b];
  if (c === 1) return base;
  if (c === 2) return flipM(base);
  const alt = Object.assign({}, base, ALT_PATHS[b]);
  if (c === 3) return alt;
  return c === 4 ? flipM(alt) : Object.assign({}, base, END_PATHS[b]);
}
function buildMap(idx) {
  const m = mapFor(idx + 1); idx = subOf(idx + 1) - 1;
  const set = new Set();
  const wp = m.path;
  for (let i = 0; i < wp.length - 1; i++) {
    let [c, r] = wp[i];
    const [c2, r2] = wp[i + 1];
    const dc = Math.sign(c2 - c), dr = Math.sign(r2 - r);
    for (;;) {
      if (c >= 0 && c < COLS && r >= 0 && r < ROWS) set.add(c + ',' + r);
      if (c === c2 && r === r2) break;
      c += dc; r += dr;
    }
  }
  const pts = wp.map(([c, r]) => ({ x: c + 0.5, y: r + 0.5 }));
  // 入口點只露出半格
  const p0 = pts[0], p1 = pts[1];
  if (p0.x < 0) p0.x = -0.3; if (p0.y < 0) p0.y = -0.3;
  if (p0.x > COLS) p0.x = COLS + 0.3; if (p0.y > ROWS) p0.y = ROWS + 0.3;
  const segs = []; let len = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], l = Math.hypot(b.x - a.x, b.y - a.y);
    segs.push({ a, b, l, s: len }); len += l;
  }
  // 入口的第一個場內格
  const entry = { x: p1.x === p0.x ? p0.x : (p0.x < 0 ? 0.5 : p0.x > COLS ? COLS - 0.5 : p0.x),
                  y: p1.y === p0.y ? p0.y : (p0.y < 0 ? 0.5 : p0.y > ROWS ? ROWS - 0.5 : p0.y) };
  const blocked = new Map();
  for (const [bc, br, kind] of (m.blocked || [])) {
    const k = bc + ',' + br;
    if (!set.has(k) && inGrid(bc, br)) blocked.set(k, kind);
  }
  bgCanvas = null;
  map = { idx: idx % MAPS.length, name: m.name, terrain: m.terrain, bg: m.bg, tile: m.tile, tile2: m.tile2, set, blocked, pts, segs, len, castle: pts[pts.length - 1], entry };
}
// 轉角圓滑化：取前後位置平均，走路不再直角急轉
function smoothPoint(d) {
  if (d < 0.35 || d > map.len - 0.35) return pathPoint(d);
  const a = pathPoint(d - 0.32), b = pathPoint(d), c = pathPoint(d + 0.32);
  return { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 };
}
function pathPoint(d) {
  d = clamp(d, 0, map.len);
  for (const s of map.segs) {
    if (d <= s.s + s.l) { const t = s.l ? (d - s.s) / s.l : 0; return { x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t }; }
  }
  return { x: map.castle.x, y: map.castle.y };
}
const inGrid = (c, r) => c >= 0 && c < COLS && r >= 0 && r < ROWS;
const isPath = (c, r) => map.set.has(c + ',' + r);
const isBlocked = (c, r) => map.blocked ? (map.blocked.get(c + ',' + r) || null) : null;
const ONE = [1, 1];
const sizeOf = o => (o && o.id && CARD[o.id] && CARD[o.id].size) || ONE;
const isBig = o => { const z = sizeOf(o); return z[0] * z[1] > 1; };
const UX = o => o.c + sizeOf(o)[0] / 2, UY = o => o.r + sizeOf(o)[1] / 2;
const covers = (u, c, r) => { const z = sizeOf(u); return c >= u.c && c < u.c + z[0] && r >= u.r && r < u.r + z[1]; };
const unitAt = (c, r) => S.units.find(u => covers(u, c, r)) || null;
// 兩隻貓是否相鄰（大貓以整個佔地計算）
function nearU(a, b) {
  const x = sizeOf(a), y = sizeOf(b);
  return Math.max(a.c - (b.c + y[0] - 1), b.c - (a.c + x[0] - 1)) <= 1 && Math.max(a.r - (b.r + y[1] - 1), b.r - (a.r + x[1] - 1)) <= 1;
}
// 這個左上角放得下嗎？回傳 null 或原因
function fitWhy(id, c, r, ignore) {
  const z = sizeOf({ id });
  for (let y = r; y < r + z[1]; y++) for (let x = c; x < c + z[0]; x++) {
    if (!inGrid(x, y)) return 'space';
    if (isPath(x, y)) return z[0] * z[1] > 1 ? 'space' : 'path';
    const b = isBlocked(x, y); if (b) return z[0] * z[1] > 1 ? 'space' : b;
    const t = unitAt(x, y); if (t && t !== ignore) return 'space';
  }
  return null;
}
// 手指指到 (c,r) 時，大貓最適合的左上角
function anchorFor(id, c, r, ignore) {
  const z = sizeOf({ id });
  for (let y = 0; y < z[1]; y++) for (let x = 0; x < z[0]; x++) if (!fitWhy(id, c - x, r - y, ignore)) return { c: c - x, r: r - y };
  return null;
}
function anyFit(id, near) {
  let best = null, bd = 1e9;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (!fitWhy(id, c, r)) { const d = near ? (c - near.c) ** 2 + (r - near.r) ** 2 : 0; if (d < bd) { bd = d; best = { c, r }; } }
  return best;
}

function relocateUnits() {
  const all = S.units; S.units = [];
  for (const u of all.sort((a, b) => sizeOf(b)[0] * sizeOf(b)[1] - sizeOf(a)[0] * sizeOf(a)[1])) {
    if (fitWhy(u.id, u.c, u.r)) { const b = anyFit(u.id, u); if (!b) { S.free.push(u.id); continue; } u.c = b.c; u.r = b.r; }
    S.units.push(u);
  }
}

// =====================================================================
// 單位
// =====================================================================
function blankUnitRuntime() { return { cd: 0, sumT: 1.5, purT: 6, castT: 0, atkCnt: 0, atkAnim: 0, atkT: 0, atkDx: 0, atkDy: 0, face: 1, flash: 0, _auraDmg: 0, _auraSpd: 0, bonusDmg: 0, bonusRate: 0, bless: 0, kills: 0, tier: 1, paid: 0, sugar: 0, stunT: 0, iceT: 0, immuneT: 0 }; }
function hasTerrainBonus(u) {
  if (!map || !map.terrain) return false;
  const d = CARD[u.id];
  return !!(d.wildFam || map.terrain.fams.includes(d.fam));
}
function makeUnit(id, c, r) { return Object.assign(blankUnitRuntime(), { uid: S.uid++, id, c, r }); }

function calcSynergies() {
  const counts = { fire: 0, frost: 0, elem: 0, mech: 0, summon: 0, aura: 0, neutral: 0 };
  for (const u of S.units) {
    const d = CARD[u.id];
    if (d.wildFam) { for (const k in counts) counts[k]++; }
    else if (counts[d.fam] != null) counts[d.fam]++;
  }
  rt.syns = counts;
  if (S && Object.entries(counts).some(([k, n]) => n >= 2 && k !== 'neutral')) S.stageSynHit = true;
}
const synLv = fam => { const n = (rt.syns && rt.syns[fam]) || 0; return n >= 6 ? 6 : n >= 4 ? 4 : n >= 2 ? 2 : 0; };
const isFam = (d, fam) => d.fam === fam || !!(d.wildFam && fam !== 'spell');
const LEAD_MUL = [0, 1, 1.7, 2.6];
// 流派加成：每族一份 { dmg, spd, crit, cdmg, burn, hp, sdmg, grow, aura }＝羈絆＋領隊貓＋種族特餐
const TB0 = {};
const tribe = fam => (rt.tb && rt.tb[fam]) || TB0;
const tribeV = (d, k) => { if (!d.wildFam) return tribe(d.fam)[k] || 0; let m = 0; for (const f in rt.tb) m = Math.max(m, rt.tb[f][k] || 0); return m; };   // 全族通用貓：吃最高的那一族
function calcTribes() {
  const tb = {}, add = (f, k, v) => { (tb[f] = tb[f] || {})[k] = (tb[f][k] || 0) + v; };
  const best = {};
  for (const u of S.units) if (CARD[u.id].lead && u.tier > (best[u.id] || 0)) best[u.id] = u.tier;   // 同名領隊只算最高階
  for (const id in best) for (const k in CARD[id].lead) add(CARD[id].fam, k, CARD[id].lead[k] * LEAD_MUL[best[id]]);
  const at = (f, n) => synLv(f) >= n;
  if (at('neutral', 2)) add('neutral', 'crit', 0.15); if (at('neutral', 4)) add('neutral', 'cdmg', 0.75); if (at('neutral', 6)) add('neutral', 'crit', 0.25);
  if (at('fire', 2)) add('fire', 'burn', 0.4);
  if (at('elem', 2)) add('elem', 'grow', 1); if (at('elem', 6)) add('elem', 'spd', 0.2);
  if (at('mech', 2)) add('mech', 'spd', 0.18); if (at('mech', 4)) add('mech', 'dmg', 0.18);
  if (at('summon', 2)) { add('summon', 'hp', 0.4); add('summon', 'sdmg', 0.4); }
  if (at('aura', 2)) add('aura', 'aura', 0.25);
  for (const b of BOONS) if (b.tribe && S.boons && S.boons[b.id]) for (const k in b.add) add(b.tribe, k, b.add[k] * S.boons[b.id]);
  rt.tb = tb;
}

function computeAuras() {
  calcSynergies();
  rt.links = [];
  for (const u of S.units) { u._auraDmg = 0; u._auraSpd = 0; u._echo = 0; }
  calcTribes();
  const auraMul = 1 + (tribe('aura').aura || 0), all = synLv('aura') >= 6;
  for (const a of S.units) {
    const d = CARD[a.id];
    if (!d.aura) continue;
    const f = AURA_MUL[a.tier] * auraMul;
    for (const b of S.units) {
      const near = nearU(a, b);
      if (b === a || !(near || all)) continue;
      const k = f * (near ? 1 : 0.25) * (isFam(CARD[b.id], 'aura') ? 1.3 : 1);   // 同族吃到的光環更多
      if (d.aura.encore) b._echo = Math.min(2, b._echo + d.aura.encore * k / f * auraMul * [0, 1, 1.7, 2.6][a.tier]);
      b._auraDmg += (d.aura.dmg || 0) * k;
      b._auraSpd += (d.aura.spd || 0) * k;
      if (!near) continue;
      rt.links.push({ a, b });
    }
  }
}
function unitStats(u) {
  const d = CARD[u.id];
  const mechDmg = 1 + tribeV(d, 'dmg');
  const mechSpd = (1 + tribeV(d, 'spd')) * (S.phase === 'wave' && isFam(d, 'mech') && synLv('mech') >= 6 && rt.time % 9 < 3 ? 2 : 1);
  const tb = hasTerrainBonus(u) ? map.terrain : null;
  let dmg = (d.dmg * TIER_MUL[u.tier] * (d.tm ? d.tm[u.tier] : 1) + u.bonusDmg) * (1 + u.bless) * (1 + u._auraDmg) * mechDmg * (tb ? 1 + tb.dmg : 1);
  let rate = d.rate * (1 + 0.12 * (u.tier - 1)) * (1 + u.bonusRate) * (1 + u._auraSpd) * mechSpd * (tb ? 1 + tb.spd : 1);
  const bn = S.boons || {};
  dmg *= 1 + 0.1 * (bn.spice || 0) + 0.28 * (bn.glassCannon || 0); rate *= 1 + 0.1 * (bn.yeast || 0) + 0.22 * (bn.hasteTrade || 0);
  if (u.sporeT > 0) rate *= 0.65;
  if (u.chillT > 0) rate *= 0.6;
  if (u.weakT > 0) dmg *= 0.55;
  if (d.attackType === 'melee' && isKeeper('general')) dmg *= 1.45;
  if (d.attackType === 'ranged' && isKeeper('captain')) dmg *= 1.1;
  if (d.size && isKeeper('breeder')) dmg *= 1.3;
  const md = mods(); dmg *= (md.atk || 1) * (md[d.attackType] || 1);
  if (rt.rallyT > 0) dmg *= 1.45;
  if (rt.overT > 0) rate *= 1.9;
  if (rt.feast && rt.feast.uid === u.uid) dmg *= 2.5;
  if (rt.goldenT > 0) { dmg *= 1.35; rate *= 1.35; }
  return { dmg, rate, range: d.range + 0.25 * (u.tier - 1) + 0.3 * (bn.scope || 0) + (isKeeper('captain') && d.attackType === 'ranged' ? 0.6 : 0) + (isKeeper('general') && d.attackType === 'melee' ? 0.3 : 0) + (d.attackType === 'ranged' ? md.range || 0 : 0) };
}
function sellValue(u) {
  const d = CARD[u.id];
  const basePaid = u.paid || (d.cost || UNIT_COST) * u.tier;
  // 一般貓咪固定回收 1G；特殊角色（全族通用 / Lv.5+ 傳說）2G；金牌三階額外 +1G
  const isSpecial = !!(d.wildFam || d.lv >= 5);
  const baseRecycle = (isSpecial ? 2 : 1) + (u.tier === 3 ? 1 : 0);
  if (isKeeper('cashier')) return S.sellsThisWave < 2 ? Math.max(baseRecycle, basePaid) : baseRecycle + 1;
  return baseRecycle;
}
const famPresent = fam => S.units.some(u => CARD[u.id].fam === fam || (CARD[u.id].wildFam && fam !== 'spell'));
const famPower = fam => S.units.reduce((s, u) => s + ((CARD[u.id].fam === fam || CARD[u.id].wildFam) ? CARD[u.id].lv * TIER_POWER[u.tier] : 0), 0);

function elemGrow() {
  calcSynergies(); calcTribes();
  const g = (S.units.some(u => u.id === 'elemking') ? 2 : 1) + (tribe('elem').grow || 0);
  let n = 0;
  for (const u of S.units) if (CARD[u.id].fam === 'elem' || CARD[u.id].wildFam) { u.bonusDmg += g; n++; addFloat(UX(u), u.r + 0.2, `+${g}攻`, '#c9a6ff'); }
  if (n) toast(`💠 元素流：全體元素 +${g} 攻擊`);
}

function mergeUnits(target, other) {
  const idx = S.units.indexOf(other);
  if (idx >= 0) S.units.splice(idx, 1);
  target.tier = Math.min(3, target.tier + other.tier);
  target.bonusDmg += other.bonusDmg;
  target.bonusRate += other.bonusRate;
  target.bless += other.bless;
  target.enA = (target.enA || 0) + (other.enA || 0); target.enS = (target.enS || 0) + (other.enS || 0);
  target.kills += other.kills;
  catAdd(target.id, 'm'); trk(target.tier === 3 ? 'merge3' : 'merge2');
  target.paid = (target.paid || 0) + (other.paid || 0);
  target.flash = 0.75;
  if (selected === other) selected = target;
  S.maxTier = Math.max(S.maxTier, target.tier);
  S.stageMaxTier = Math.max(S.stageMaxTier, target.tier);
  addFloat(UX(target), target.r + 0.25, target.tier === 3 ? '👑 金牌三階進化！' : `合體！${TIER_ROMAN[target.tier]}階 戰力大增`, TIER_COLOR[target.tier], target.tier === 3 ? 17 : 15);
  rt.fx.push({ type: 'ring', x: UX(target), y: UY(target), r: 0.2, max: target.tier === 3 ? 1.8 : 1.2, t: 0.55, T: 0.55, color: TIER_COLOR[target.tier] });
  sfx(target.tier === 3 ? 'merge3' : 'merge');
  if (target.tier === 3) {
    S.stageT3Count = (S.stageT3Count || 0) + 1;
    rt.shake = 0.42;
    // 華麗三階爆卡＋金光粒子特效
    const cx = UX(target), cy = UY(target);
    const parts = [];
    for (let i = 0; i < 28; i++) {
      const a = (Math.PI * 2 * i) / 28 + rand(-0.1, 0.1);
      const sp = rand(1.4, 3.8);
      parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 0.6, sz: rand(3, 6), col: i % 2 ? '#ffe985' : '#ffaa2e' });
    }
    const cards = [-1.15, 0, 1.15].map(vx => ({ x: cx, y: cy, vx, vy: -3.2 - Math.abs(vx) * 0.2 }));
    rt.fx.push({ type: 't3burst', x: cx, y: cy, parts, cards, t: 0.95, T: 0.95 });
    discoverQueue++;
    setTimeout(openDiscover, 820);
    if (isKeeper('apprentice')) { gainGold(1); addFloat(cx, target.r - 0.15, '🥯 小費 +1G', '#f5b942', 14); }
  }
}

function sellUnit(u) {
  const i = S.units.indexOf(u);
  if (i < 0) return;
  if (tut) { tut.sold = true; addFloat(UX(u), u.r + 0.4, `+${sellValue(u)}G`, '#ffcc33', 14); sfx('sell'); selected = null; hideInfo(); return; }   // 教學只示範，不會真的賣掉
  S.units.splice(i, 1); trk('sell');
  const v = sellValue(u);
  S.sellsThisWave = (S.sellsThisWave || 0) + 1;
  S.gold += v;   // 賣貓一定拿得到錢；沒用完一樣在下一輪重設為 10
  if (selected === u) { selected = null; hideInfo(); }
  addFloat(UX(u), u.r + 0.4, `+${v}G`, '#ffcc33', 14);
  sfx('sell');
  if (isKeeper('cashier') && S.sellsThisWave === 1 && S.units.length) {
    const r = pick(S.units); r.bonusDmg += 2;
    addFloat(UX(r), r.r + 0.15, '🧾+2攻', '#ffe08a', 13);
  }
  if (CARD[u.id].fam === 'elem' || CARD[u.id].wildFam) elemGrow();
}

// =====================================================================
// 商店
// =====================================================================
// 商店各星等抽卡權重表（index = 廚房等級 1~6）
const SHOP_WEIGHTS = [
  null,
  [100],
  [58, 42],
  [36, 34, 30],
  [22, 26, 28, 24],
  [14, 18, 24, 24, 20],
  [10, 14, 18, 22, 20, 16],
];
function rollCard(lv) {
  if (Math.random() < SPELL_RATE) return pick(SPELLS.filter(s => s.lv <= lv && !s.noShop)).id;
  const w = SHOP_WEIGHTS[clamp(lv || 1, 1, 6)];
  const t = weightedPick(w.map((_, i) => i + 1), w);
  return pick(CARDS.filter(c => c.lv === t)).id;
}
function rollShop() {
  const deal = () => Array.from({ length: shopSlots(S.tavernLv) }, () => rollCard(S.tavernLv));
  S.shop = S.mode === 'daily' ? withSeed(hashStr(S.modeKey + '#' + (S.rollN = (S.rollN || 0) + 1)), deal) : deal();   // 每日挑戰：大家發到一樣的牌
  S.saleSlot = isKeeper('auctioneer');
}
// 三合一送的卡浮在牌堆中央（S.gift），佈置階段要先放好才能動別的卡
const cardList = src => src === 'gift' ? S.gift : src === 'free' ? S.free : S.shop;
const giftFirst = () => S.phase === 'prep' && S.gift.length > 0;
// 免費獎勵卡排在最前面，不佔商店張數
function addFreeCard(id) { S.free.unshift(id); }
const cardCost = (id, free, shopIdx) => free ? 0 : (isKeeper('auctioneer') && S.saleSlot && shopIdx === 0 ? 1 : (CARD[id].cost != null ? CARD[id].cost - (CARD[id].size && isKeeper('breeder') ? 2 : 0) : UNIT_COST));

const freeRolls = () => Math.max(0, ((S.boons && S.boons.coupon) || 0) + (isKeeper('cashier') ? 2 : 0) + (mods().rolls || 0) + (S.luckyRolls || 0) - (S.rollsUsed || 0));
const rerollCost = () => freeRolls() > 0 ? 0 : REROLL_COST;
function reroll() {
  if (S.phase !== 'prep') return;
  const cost = rerollCost();
  if (S.gold < cost) { toast('金幣不足'); sfx('err'); return; }
  S.gold -= cost; if (cost === 0) S.rollsUsed = (S.rollsUsed || 0) + 1;
  S.frozen = false; rollShop(); sfx('roll'); trk('roll');
  if (isKeeper('gambler') && (S.rerollN = (S.rerollN || 0) + 1) % 3 === 0) { const id = pick(CARDS.filter(c => c.lv === Math.min(6, S.tavernLv))).id; addFreeCard(id); toast(`🎲 手氣正旺：免費獲得「${CARD[id].name}」！`); }
  afterChange();
}
// 升到下一級的基本花費 (三花大領主：升級費用全程 -1G)
const upgradeBase = lv => Math.max(0, UPGRADE_COST[lv] - (isKeeper('boss') && lv < 6 ? 1 : 0));
// 更換領主：升級費用只補上折扣差額，不會重複折扣
function setKeeper(id) {
  if (S.keeper === id) return;
  const before = upgradeBase(S.tavernLv);
  S.keeper = id;
  S.tavernCost = Math.max(0, S.tavernCost - before + upgradeBase(S.tavernLv));
}
function upgradeTavern() {
  if (S.tavernLv >= 6 || S.phase !== 'prep') return;
  if (S.gold < S.tavernCost) { toast('金幣不足'); sfx('err'); return; }
  S.gold -= S.tavernCost; S.tavernLv++; trk('up');
  S.tavernCost = upgradeBase(S.tavernLv);
  // 立刻多開一格，並放上一張剛解鎖的新等級貓咪
  while (S.shop.length < shopSlots(S.tavernLv)) S.shop.push(pick(CARDS.filter(c => c.lv === S.tavernLv)).id);
  toast(`🍺 廚房 Lv.${S.tavernLv}！商店增加到 ${shopSlots(S.tavernLv)} 張，解鎖 ★${S.tavernLv} 貓咪`);
  sfx('levelup'); afterChange();
}
function toggleFreeze() { S.frozen = !S.frozen; if (S.frozen) iceT = performance.now(); else iceShatter(); sfx(S.frozen ? 'freeze' : 'thaw'); toast(S.frozen ? '❄️ 商店已凍結：這排卡會留到下一輪再解凍；對怪物的法術開戰就能用' : '商店已解凍'); afterChange(); }

// ---- 今日特餐：第 3、6、9 波後三選一，效果持續到本關結束 ----
const BOONS = [
  { id: 'spice',  art: 'ui/boon_spice', name: '辣味抹醬', desc: '全體貓咪攻擊 +10%' },
  { id: 'yeast',  art: 'units/golddough', name: '速發酵母', desc: '全體貓咪攻速 +10%' },
  { id: 'scope',  art: 'ui/boon_scope', name: '瞭望糖罐', desc: '全體貓咪射程 +0.3 格' },
  { id: 'clover', art: 'ui/boon_clover', name: '四葉草餅乾', desc: '攻擊有 10% 機率造成雙倍傷害' },
  { id: 'icebox', art: 'ui/skill_frost', name: '強力冰櫃', desc: '減速時間 +30%' },
  { id: 'honey',  art: 'ui/lobby_potion', name: '蜂蜜能量飲', desc: '召喚物血量與攻擊 +30%', need: () => false },   // 已由召喚特餐取代，留著給舊存檔
  { id: 'stove',  art: 'ui/lobby_oven', name: '旺火爐心', desc: '烤箱預熱速度 +40%' },
  { id: 'tip',    art: 'ui/boon_tip', name: '熟客小費', desc: '之後每波開始送 1 張免費「奶油強化」' },
  { id: 'coupon', art: 'ui/boon_coupon', name: '補貨折價券', desc: '每波第一次重刷免費', once: true },
  { id: 'wall',   art: 'ui/spell_wallshield', name: '加厚餅乾牆', desc: '主堡護盾 +12，回復 5 血', now: () => { S.shield += 12; S.hp = Math.min(S.maxHp, S.hp + 5); } },
  { id: 'guest',  art: 'ui/boon_gift', name: '神秘貴客', desc: '立刻獲得 1 張高一級的免費貓咪', now: () => addFreeCard(pick(CARDS.filter(c => c.lv === Math.min(6, S.tavernLv + 1))).id) },
  // 風險/報酬特餐：強大增益搭配可評估的代價
  { id: 'glassCannon', art: 'ui/boon_spice', name: '焦糖險火', desc: '【風險】全體攻擊 +28%，但主堡血量上限 -5', once: true, now: () => { S.boons.glassCannon = (S.boons.glassCannon || 0) + 1; S.maxHp = Math.max(10, S.maxHp - 5); S.hp = Math.min(S.hp, S.maxHp); } },
  { id: 'hasteTrade',  art: 'units/golddough', name: '狂熱酵母', desc: '【風險】全體攻速 +22%，但怪物速度 +10%', once: true },
  // 種族特餐：場上有 2 隻以上同族才會出現，幫流派加速成形
  { id: 'tFire',  tribe: 'fire',    add: { burn: 0.4, dmg: 0.1 },  art: 'units/lava_3',     name: '火焰特餐', desc: '灼燒傷害 +40%，火焰族攻擊 +10%' },
  { id: 'tFrost', tribe: 'frost',   add: { crit: 0.12, spd: 0.08 },art: 'units/queen_3',    name: '冰霜特餐', desc: '冰霜族暴擊率 +12%、攻速 +8%' },
  { id: 'tElem',  tribe: 'elem',    add: { grow: 1, dmg: 0.08 },   art: 'units/elemking_3', name: '元素特餐', desc: '元素成長每次再 +1，元素族攻擊 +8%' },
  { id: 'tMech',  tribe: 'mech',    add: { spd: 0.12, dmg: 0.1 },  art: 'units/magcore_3',  name: '機械特餐', desc: '機械族攻速 +12%、攻擊 +10%' },
  { id: 'tSummon',tribe: 'summon',  add: { hp: 0.3, sdmg: 0.3 },   art: 'units/knight_3',   name: '召喚特餐', desc: '召喚物血量與攻擊 +30%' },
  { id: 'tAura',  tribe: 'aura',    add: { aura: 0.3 },            art: 'units/horn_3',     name: '光環特餐', desc: '所有光環效果 +30%' },
  { id: 'tNeu',   tribe: 'neutral', add: { crit: 0.08, cdmg: 0.3 },art: 'units/assassin_3', name: '暴擊特餐', desc: '中立族暴擊率 +8%、暴擊傷害 +30%' },
];
function openBoon() {
  S.boonDue = false;
  const all = shuffle(BOONS.filter(b => (!b.need || b.need()) && !(b.once && S.boons[b.id])));
  const mine = all.filter(b => b.tribe && (rt.syns[b.tribe] || 0) >= 2).sort((a, b) => rt.syns[b.tribe] - rt.syns[a.tribe])[0];   // 一定有一道是你目前最多的種族
  const pool = shuffle((mine ? [mine] : []).concat(all.filter(b => !b.tribe)).slice(0, 3));
  const nth = Math.max(1, Math.round((S.wave - 1) / 3));
  showModal(`<div class="bn-sign"><b>今日特餐</b><small>守過第 ${nth * 3} 波的獎勵・選一道帶到本關結束</small></div>
    <div class="boons">${pool.map((b, i) => `<button class="boon" data-i="${i}" style="--d:${i * 0.09}s"><span class="bn-art"><img src="./assets/${b.art}.webp" alt=""></span><b>${b.name}</b><small>${b.desc}</small><i>選這道</i></button>`).join('')}</div>
    <div class="bn-dots">${[1, 2, 3].map(k => `<span class="${k <= nth ? 'on' : ''}">第 ${k * 3} 波</span>`).join('')}</div>`, panel => {
    panel.querySelectorAll('.boon').forEach(el => el.addEventListener('click', () => {
      const b = pool[+el.dataset.i];
      if (b.now) b.now(); else S.boons[b.id] = (S.boons[b.id] || 0) + 1;
      hideModal(); sfx('buff'); toast(`${b.name}：${b.desc}`); afterChange();
    }));
    $('#modal').classList.add('boon-mode');
  });
}
// ---- 六星貓咪登場效果：每打出一張都會觸發（被退回手牌再放的不算） ----
// 真的在關卡畫面上（不在主畫面／大廳／地圖），選擇視窗才可以跳出來
const onStage = () => $('#splash').classList.contains('hide') && $('#lobby').classList.contains('hidden') && $('#stageMap').classList.contains('hidden');
const starPick = () => S.units.filter(u => CARD[u.id].lv < 5 && u.tier < 3);
function starCry(u) {
  computeAuras(); const d = CARD[u.id]; if (!d.cry || d.id === 'heart') return;
  const glow = (b, col) => { rt.fx.push({ type: 'pillar', x: UX(b), y: b.r + 0.8, w: 0.3, color: col, t: 0.95, T: 0.95 }); burst(UX(b), UY(b), 8, { colors: [col, '#fff'], sp: 1.8, up: 1.6, star: true }); b.flash = 0.6; };
  if (d.id === 'maestro') {
    showUltCutin('aura', '安可！'); sfx('k_encore'); const l = S.units.filter(b => b !== u && nearU(b, u)); l.forEach(b => { b.bonusRate += 0.12; glow(b, '#ffd84a'); addFloat(UX(b), b.r + 0.2, '+12%速', '#ffe27a', 13); }); toast(`安可：${l.length} 隻鄰格貓咪永久攻速 +12%！`);
  } else if (d.id === 'dragon') {
    showUltCutin('fire', '龍炎咆哮！'); sfx('reborn'); rt.shake = 0.35;
    for (const b of S.units) { b.bonusDmg += 6; glow(b, '#ff9a3c'); addFloat(UX(b), b.r + 0.2, '+6攻', '#ffb35c', 13); }
    toast('龍炎咆哮：全場貓咪永久 +6 攻！');
  } else if (d.id === 'unicorn') {
    const l = S.units.filter(b => CARD[b.id].fam === 'elem' || CARD[b.id].wildFam);
    showUltCutin('aura', '彩虹祝福！'); sfx('k_encore');
    l.forEach((b, i) => { b.bonusDmg += 15; b.bonusRate += 0.1; glow(b, RAINBOW[i % RAINBOW.length]); addFloat(UX(b), b.r + 0.2, '+15攻 +10%速', '#ffc8f0', 13); });
    toast(`彩虹祝福：${l.length} 隻元素貓 +15 攻、攻速 +10%！`);
  } else if (d.id === 'titan') {
    const l = S.units.filter(b => CARD[b.id].lv < 6), pw = b => CARD[b.id].lv * 100 + b.tier * 10 + CARD[b.id].cost;   // 看星等，不看攻擊加成（加成不會跟著複製）
    if (!l.length) { S.shield += 10; toast('場上沒有可以複製的貓咪，主堡護盾 +10'); return; }
    const b = l.reduce((p, q) => pw(q) > pw(p) ? q : p);
    showUltCutin('mech', '全力複製！'); sfx('mech'); glow(b, '#8fd8ff'); S.gift.push(b.id); toast(`全力複製：再得一張「${CARD[b.id].name}」！`);
  } else if (d.id === 'angel') {
    if (!starPick().length) { S.shield += 10; toast('場上沒有可以升階的貓咪，主堡護盾 +10'); return; }
    S.angelPick = (S.angelPick || 0) + 1; showUltCutin('summon', '天使賜福！'); sfx('k_angel'); setTimeout(openAngel, 900);
  }
}
function openAngel() {
  if (!(S.angelPick > 0) || S.phase !== 'prep' || drag) return;
  if (!$('#modal').classList.contains('hidden') || !onStage()) return;   // 主迴圈會再試
  const l = starPick().sort((a, b) => CARD[b.id].lv - CARD[a.id].lv || b.tier - a.tier);
  if (!l.length) { S.angelPick = 0; S.shield += 10; toast('場上沒有可以升階的貓咪，主堡護盾 +10'); afterChange(); return; }
  showModal(`<h2>天使賜福</h2><p>選 1 隻四星以下的貓咪，直接升成<b>三階金牌</b>！</p>
    <div class="look-grid">${l.map((u, i) => { const c = CARD[u.id]; return `<button class="look angel-pick" data-i="${i}"><img src="${faceURL(u.id, 3) || `./assets/units/${u.id}_3.webp`}" alt=""><b>${c.name}</b><small>★${c.lv}・目前${u.tier === 1 ? '一' : '二'}階</small></button>`; }).join('')}</div>`, panel => {
    panel.scrollTop = 0;
    panel.querySelectorAll('.angel-pick').forEach(el => el.addEventListener('click', () => {
      const u = l[+el.dataset.i]; if (!S.units.includes(u) || u.tier >= 3) return;
      S.angelPick--; u.tier = 3; u.flash = 0.8; S.maxTier = S.stageMaxTier = 3; S.stageT3Count = (S.stageT3Count || 0) + 1; rt.shake = 0.35; hideModal();
      rt.fx.push({ type: 'ring', x: UX(u), y: UY(u), r: 0.2, max: 1.9, t: 0.6, T: 0.6, color: '#ffd84a' }, { type: 'pillar', x: UX(u), y: u.r + 0.8, w: 0.45, color: '#ffe58a', t: 1.1, T: 1.1 });
      burst(UX(u), UY(u), 30, { colors: ['#ffe58a', '#fff', '#ffc0dc'], sp: 3.2, star: true }); addFloat(UX(u), u.r + 0.1, '三階金牌！', '#ffd84a', 15); sfx('merge3'); toast(`${CARD[u.id].name} 升成三階金牌！`); afterChange();
    }));
  });
}
// 永凍刨冰貓：每波第一隻怪物走過半路，全場冰凍
function heartFreeze() {
  if (rt.heartUsed) return;
  const t = S.units.reduce((n, u) => u.id === 'heart' ? Math.max(n, 2 + u.tier) : n, 0); if (!t) return;
  if (!rt.enemies.some(e => !e.dead && !e.phaseOn && e.d > map.len * 0.5)) return;
  rt.heartUsed = true; showUltCutin('frost', '冰封時刻！'); sfx('k_ice'); rt.fx.push({ type: 'snow', t: 2, T: 2 });
  for (const e of rt.enemies) if (!e.dead && !e.phaseOn) { e.fzCd = 0; e.frozenT = 0; freezeE(e, e.boss ? t / 3 : t); }
  toast(`冰封時刻：全場怪物冰凍 ${t} 秒！`);
}
function openDiscover() {
  if (discoverQueue <= 0) return;
  if (!$('#modal').classList.contains('hidden')) { setTimeout(openDiscover, 400); return; }
  discoverQueue--;
  const lv = Math.min(6, S.tavernLv + 1);
  let pool = shuffle(CARDS.filter(c => c.lv === lv).map(c => c.id));
  if (pool.length < 3) pool = pool.concat(shuffle(CARDS.filter(c => c.lv === lv - 1).map(c => c.id)));
  const choices = pool.slice(0, 3);
  showModal(`<h2>✨ 金框合體・發現</h2><p>三選一：獲得一張 <b>★${lv}</b> 免費金邊卡<br><span style="color:#855e36">（會浮在牌堆中央，先放好它才能拿別的卡）</span></p>
    <div class="disc">${choices.map((id, i) => {
      const cd = CARD[id];
      return `<div class="disc-item" data-i="${i}">${cardHTML(id, { free: true, src: 'disc', i })}<div class="dds">${cd.desc}</div></div>`;
    }).join('')}</div>`, panel => {
    panel.querySelectorAll('.disc-item').forEach(el => el.addEventListener('click', () => {
      const id = choices[+el.dataset.i];
      S.gift.push(id);
      hideModal(); sfx('coin'); toast(`先把免費的「${CARD[id].name}」放到場上！`);
      $('#track').scrollLeft = 0; afterChange();
      if (discoverQueue > 0) setTimeout(openDiscover, 300);
    }));
  });
}

// =====================================================================
// 法術卡與專屬技能
// =====================================================================
function castSpellOnUnit(d, u) {
  const cx = UX(u), cy = UY(u);
  if (d.spell === 'wild') {
    const copy = makeUnit(u.id, -1, -1);
    copy.tier = 1;
    mergeUnits(u, copy);
    if (spriteOk('vfx_summon')) rt.fx.push({ type: 'vfx', key: 'vfx_summon', x: cx, y: cy, size: 1.5, t: 0.55, T: 0.55 });
    rt.fx.push({ type: 'ring', x: cx, y: cy, r: 0.15, max: 1.5, t: 0.5, T: 0.5, color: '#ffe066' });
    addFloat(cx, u.r - 0.1, '🥯 金色麵糰！', '#f5b942', 14);
    if (CARD[u.id].fam === 'elem') elemGrow();
    sfx('golddough'); return;
  }
  if (d.spell === 'buffUnit') {
    const amt = [0, 5, 8, 12][u.tier]; u.bonusDmg += amt; u.enA = (u.enA || 0) + amt;
    if (spriteOk('vfx_summon')) rt.fx.push({ type: 'vfx', key: 'vfx_summon', x: cx, y: cy, size: 1.35, t: 0.5, T: 0.5 });
    if (spriteOk('vfx_slash')) rt.fx.push({ type: 'vfx', key: 'vfx_slash', x: cx, y: cy, angle: -Math.PI / 2, size: 1.15, t: 0.35, T: 0.35 });
    rt.fx.push({ type: 'ring', x: cx, y: cy, r: 0.15, max: 1.25, t: 0.45, T: 0.45, color: '#ffd85a' });
    rt.fx.push({ type: 'boom', x: cx, y: cy, r: 1.0, t: 0.38, T: 0.38, color: '#ffe082' });
    addFloat(cx, u.r + 0.3, `+${amt}攻`, '#ff9de0', 14);
  } else if (d.spell === 'sugarShield') {
    u.sugar = (u.sugar || 0) + d.amount;
    S.shield += 4;
    if (spriteOk('spell_sugarshield')) rt.fx.push({ type: 'vfx', key: 'spell_sugarshield', x: cx, y: cy, size: 1.45, t: 0.6, T: 0.6 });
    if (spriteOk('spell_sugarshield')) rt.fx.push({ type: 'vfx', key: 'spell_sugarshield', x: map.castle.x, y: map.castle.y, size: 1.6, t: 0.6, T: 0.6 });
    rt.fx.push({ type: 'ring', x: cx, y: cy, r: 0.15, max: 1.3, t: 0.5, T: 0.5, color: '#ffc0d8' });
    addFloat(cx, u.r + 0.3, `🛡️護盾+${d.amount}`, '#ffc0d8', 14);
    toast('🛡️ 糖霜防護罩：貓咪獲 2 層護盾，主堡護盾 +4');
  } else if (d.spell === 'haste') {
    u.bonusRate += d.amount; u.enS = (u.enS || 0) + d.amount;
    addHeat(30);
    if (spriteOk('vfx_shock')) rt.fx.push({ type: 'vfx', key: 'vfx_shock', x: cx, y: cy, size: 1.3, t: 0.45, T: 0.45 });
    rt.fx.push({ type: 'ring', x: cx, y: cy, r: 0.15, max: 1.45, t: 0.45, T: 0.45, color: '#7ce8ff' });
    rt.fx.push({ type: 'golden', t: 0.3, T: 0.3 });
    addFloat(cx, u.r + 0.3, `🍵攻速+${Math.round(d.amount * 100)}%`, '#9be7ff', 14);
    toast('🍵 熱茶提神：攻速永久 +25%，烤箱預熱 +30%');
  } else if (d.spell === 'moveBag') {
    u.bonusDmg += d.amount; u.sugar = (u.sugar || 0) + 1; u.cd = 0;
    rt.fx.push({ type: 'ring', x: cx, y: cy, r: 0.15, max: 1.25, t: 0.45, T: 0.45, color: '#ffe082' });
    addFloat(cx, u.r + 0.3, `🎒+${d.amount}攻 🛡️+1`, '#ffe082', 14);
    toast('🎒 乾坤袋：永久 +3 攻、+1 層護盾並重置冷卻');
  } else if (d.spell === 'doubleFerment') {
    u.bonusDmg += d.amount; u.bonusRate += 0.2; u.sugar = (u.sugar || 0) + 1;
    rt.fx.push({ type: 'ring', x: cx, y: cy, r: 0.2, max: 1.6, t: 0.5, T: 0.5, color: '#ff9de0' });
    addFloat(cx, u.r + 0.3, `✨+${d.amount}攻 +20%速`, '#ff9de0', 14);
    toast('✨ 雙倍發酵：永久 +6 攻、攻速 +20% 並獲得護盾');
  }
  u.flash = 0.55; sfx(d.id in SFX_VOL ? 'sp_' + d.id : 'spell');
}
function castSpellBoard(d, c, r) {
  const x = c + 0.5, y = r + 0.5;
  sfx('sp_' + d.id);
  if (d.spell === 'wallShield') {
    S.shield += d.amount;
    S.hp = Math.min(S.maxHp, S.hp + 3);
    if (spriteOk('spell_sugarshield')) rt.fx.push({ type: 'vfx', key: 'spell_sugarshield', x: map.castle.x, y: map.castle.y, size: 2.1, t: 0.72, T: 0.72 });
    if (spriteOk('vfx_summon')) rt.fx.push({ type: 'vfx', key: 'vfx_summon', x: map.castle.x, y: map.castle.y + 0.2, size: 1.8, t: 0.65, T: 0.65 });
    rt.fx.push({ type: 'ring', x: map.castle.x, y: map.castle.y, r: 0.25, max: 2.2, t: 0.55, T: 0.55, color: '#6ed7ff' });
    rt.fx.push({ type: 'golden', t: 0.38, T: 0.38 });
    rt.shake = Math.max(rt.shake, 0.2);
    addFloat(map.castle.x, map.castle.y - 0.5, `🛡️+${d.amount} ❤️+3`, '#6ed7ff', 15);
    toast(`🏰 餅乾城牆：主堡護盾 +${d.amount}，回復 3 血`);
  } else if (d.spell === 'frostTrap') {
    const rad = 1.9;
    if (spriteOk('vfx_ice')) rt.fx.push({ type: 'vfx', key: 'vfx_ice', x, y, size: 2.5, t: 0.68, T: 0.68 });
    rt.fx.push({ type: 'ring', x, y, r: 0.2, max: rad * 1.15, t: 0.6, T: 0.6, color: '#6ed7ff' });
    rt.fx.push({ type: 'snow', t: 0.85, T: 0.85 });
    rt.shake = Math.max(rt.shake, 0.16);
    let hit = 0;
    for (const e of rt.enemies) {
      if (!e.dead && Math.hypot(e.x - x, e.y - y) <= rad) {
        e.fzCd = 0; freezeE(e, d.amount * (e.boss ? 0.5 : 1));
        e.slowP = Math.max(e.slowP, 0.5);
        e.slowT = Math.max(e.slowT, 4);
        if (spriteOk('vfx_ice')) rt.fx.push({ type: 'vfx', key: 'vfx_ice', x: e.x, y: e.y, size: 1.0, t: 0.42, T: 0.42 });
        hit++;
      }
    }
    addFloat(x, y - 0.2, '❄️冰霜陷阱', '#a6ecff', 14);
    sfx('ice');
    if (S.phase !== 'wave') toast('❄️ 冰霜陷阱已布置…但目前沒有敵人');
    else toast(`❄️ 凍結了 ${hit} 隻怪物`);
  } else if (d.spell === 'whiskReset') {
    for (const f in S.skillCd) S.skillCd[f] = Math.max(0, (S.skillCd[f] || 0) * (1 - d.amount));
    addHeat(20);
    rt.fx.push({ type: 'golden', t: 0.4, T: 0.4 });
    addFloat(x, y - 0.2, '🥄技能冷卻 -40%', '#ffe082', 14);
    toast('🥄 攪拌器重置：右側技能冷卻縮短 40%，烤箱預熱 +20%');
  } else if (d.spell === 'caramelTape') {
    const rad = 2.0; let hit = 0;
    for (const e of rt.enemies) if (!e.dead && Math.hypot(e.x - x, e.y - y) <= rad) {
      e.slowP = Math.max(e.slowP, d.amount); e.slowT = Math.max(e.slowT, 4.0); e.shredT = Math.max(e.shredT, 4.0); hit++;
    }
    rt.fx.push({ type: 'ring', x, y, r: 0.2, max: rad * 1.1, t: 0.55, T: 0.55, color: '#f5b041' });
    addFloat(x, y - 0.2, '🍯焦糖膠帶', '#ffcf70', 14);
    toast(S.phase === 'wave' ? `🍯 黏住 ${hit} 隻怪物並破甲 4 秒` : '🍯 焦糖膠帶已準備（開戰後對怪物使用效果更佳）');
  } else if (d.spell === 'roulette') {
    const roll = (Math.random() * 3) | 0;
    if (roll === 0) { for (const u of S.units) u.bonusDmg += 2; toast('🎡 幸運轉盤：全場貓咪永久 +2 攻！'); addFloat(x, y - 0.2, '全場 +2 攻！', '#ffe066', 15); }
    else if (roll === 1) { S.shield += 6; toast('🎡 幸運轉盤：主堡護盾 +6！'); addFloat(x, y - 0.2, '主堡 +6 盾！', '#7ce8ff', 15); }
    else { const sp = pick(SPELLS).id; addFreeCard(sp); toast(`🎡 幸運轉盤：獲贈免費法術「${CARD[sp].name}」！`); addFloat(x, y - 0.2, `獲得 ${CARD[sp].name}`, '#ff9de0', 15); }
    rt.fx.push({ type: 'golden', t: 0.45, T: 0.45 });
  }
}

let ultCutinTimer = 0;
function showUltCutin(fam, title) {
  const box = $('#ultCutin'), im = $('#ultImg'), lbl = $('#ultLbl');
  if (!box || !im || !lbl) return;
  const key = 'ult_' + fam;
  im.src = spriteOk(key) ? SPRITES[key].src : `./assets/ui/${key}.webp`;
  lbl.textContent = title;
  box.className = `fam-${fam}`;
  void box.offsetWidth;
  clearTimeout(ultCutinTimer);
  ultCutinTimer = setTimeout(() => box.classList.add('hidden'), 1260);
}

// 領主專屬法術
function castKeeper() {
  const k = keeper(); if (!k || !k.cast) return false;
  const alive = rt.enemies.filter(e => !e.dead && !e.phaseOn), sc = stageScale(), lv = S.tavernLv, cx = map.castle.x, cy = map.castle.y;
  const vfx = (key, x, y, size, t = 0.6) => spriteOk(key) && rt.fx.push({ type: 'vfx', key, x, y, size, t, T: t });
  if (!alive.length && ['thunder', 'shadow', 'iceheart'].includes(k.id)) return false;
  if (k.id === 'thunder') {
    alive.forEach((e, i) => rt.later.push({ t: Math.min(0.5, i * 0.05), fn: () => { if (e.dead) return; vfx('el_bolt_strike', e.x, e.y - 0.75, 2.3, 0.45); vfx('vfx_shock', e.x, e.y, 1.5, 0.5); e.fzCd = 0; freezeE(e, e.boss ? 0.4 : 0.8); dealDamage(e, (12 + 8 * lv) * sc, null); } }));
    rt.fx.push({ type: 'flash', t: 0.4, T: 0.4, color: '#dff3ff' }); rt.shake = 0.6;
  } else if (k.id === 'shadow') {
    alive.slice().sort((a, b) => b.hp - a.hp).slice(0, 3).forEach((e, i) => rt.later.push({ t: 0.15 + i * 0.13, fn: () => { if (e.dead) return; vfx('vfx_slash', e.x, e.y, 2.1, 0.4); vfx('vfx_slash_poison', e.x, e.y, 1.8, 0.5); dealDamage(e, e.maxHp * (e.boss ? 0.06 : e.elite ? 0.15 : 0.35) + 6 * lv * sc, null); rt.shake = 0.4; } }));
    rt.fx.push({ type: 'flash', t: 0.35, T: 0.35, color: '#2a1240' });
  } else if (k.id === 'iceheart') {
    for (const e of alive) { e.fzCd = 0; e.frozenT = 0; freezeE(e, e.boss ? 1 : 2.5); vfx('ult_vfx_blizzard', e.x, e.y, 1.6, 0.6); }
    vfx('ult_vfx_blizzard', COLS / 2, ROWS / 2, 4.6, 0.9); rt.fx.push({ type: 'snow', t: 2, T: 2 }); rt.fx.push({ type: 'flash', t: 0.45, T: 0.45, color: '#e6fbff' }); rt.shake = 0.45;
  } else if (k.id === 'abbess') {
    const bw = 1 + 0.1 * (battleWave() - 1), def = { name: '守衛', emoji: '👼', sprite: 'ally_angel', hp: (110 + 35 * lv) * bw, dps: (12 + 5 * lv) * sc };
    spawnAlly(def, 1, 0); spawnAlly(def, 1, 0.8); S.hp = Math.min(S.maxHp, S.hp + 2);
    vfx('ult_vfx_sunburst', cx, cy, 3.4, 0.9); rt.fx.push({ type: 'golden', t: 0.6, T: 0.6 });
    for (let i = 0; i < 16; i++) if (spriteOk('el_feather_gold')) rt.fx.push({ type: 'part', key: 'el_feather_gold', x: cx + rand(-2, 2), y: cy + rand(-1.4, 0.4), vx: rand(-1.6, 1.6), vy: rand(-3, -1), spin: rand(-2, 2), delay: i * 0.04, size: rand(0.7, 1.1), t: 1.1 + i * 0.04, T: 1.1 });
  } else if (k.id === 'diva') {
    for (const f in S.skillCd) if (f !== 'keeper') S.skillCd[f] = 0;
    addHeat(30); rt.fx.push({ type: 'golden', t: 0.7, T: 0.7 }); vfx('ult_vfx_sunburst', COLS / 2, ROWS / 2, 4, 0.8);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, v = rand(2.4, 4.8); if (spriteOk('el_star_petal')) rt.fx.push({ type: 'part', key: 'el_star_petal', x: COLS / 2, y: ROWS / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, spin: rand(-3, 3), delay: 0.02, size: rand(0.9, 1.4), t: 1, T: 0.96 }); }
  } else if (k.id === 'goldchef') {
    const u = S.units.filter(x => !CARD[x.id].noAttack).sort((a, b) => unitStats(b).dmg - unitStats(a).dmg)[0]; if (!u) return false;
    rt.feast = { uid: u.uid, t: 8 }; u.flash = 0.8; vfx('ult_vfx_sunburst', UX(u), UY(u), 2.8, 0.8); addFloat(UX(u), u.r - 0.2, '攻擊 ×2.5！', '#ffd85a', 17);
    rt.fx.push({ type: 'ring', x: UX(u), y: UY(u), r: 0.2, max: 2.2, t: 0.7, T: 0.7, color: '#ffd85a' }); rt.shake = 0.4;
  }
  sfx({ thunder: 'k_thunder', shadow: 'k_shadow', iceheart: 'k_ice', abbess: 'k_angel', diva: 'k_encore', goldchef: 'k_feast' }[k.id]);
  const box = $('#ultCutin'); $('#ultImg').src = kFace(k); $('#ultLbl').textContent = k.skill; box.className = 'fam-aura kcut'; void box.offsetWidth; clearTimeout(ultCutinTimer); ultCutinTimer = setTimeout(() => box.classList.add('hidden'), 1260);
  if (k.id !== 'diva') addHeat(12);
  return true;
}
function castSkill(fam, auto) {
  const sk = SKILLS.find(s => s.fam === fam);
  const P = famPower(fam), sc = stageScale();
  const alive = rt.enemies.filter(e => !e.dead);
  if (alive.length || fam === 'summon' || fam === 'mech' || fam === 'aura') skillFx(fam, alive);
  if (fam === 'fire') {
    let cured = 0;
    for (const u of S.units) {
      if (u.iceT > 0 || u.stunT > 0) { u.iceT = 0; u.stunT = 0; cured++; }
      u.immuneT = Math.max(u.immuneT || 0, 2.0);
    }
    if (cured) addFloat(map.castle.x, map.castle.y - 1.2, `✨ 淨化 ${cured} 隻貓咪`, '#ffe899', 14);
    if (!alive.length && !cured) return false;
    showUltCutin('fire', `🔥 ${sk.full}${auto ? '（自動）' : ''}`);
    if (alive.length) {
      let best = alive[0], bn = -1;
      for (const e of alive) { const n = alive.filter(o => Math.hypot(o.x - e.x, o.y - e.y) < 2.2).length; if (n > bn) { bn = n; best = e; } }
      const dmg = (20 + 6 * P) * sc;
      // 純全場火雨演出（移除中央一坨火球）
      rt.fx.push({ type: 'flash', t: 0.48, T: 0.48, color: '#ffae42' });
      if (spriteOk('el_meteor')) {
        for (let i = 0; i < 14; i++) {
          const tx = i < 4 ? clamp(best.x + rand(-2.2, 2.2), 0.5, COLS - 0.5) : rand(0.5, COLS - 0.5);
          const ty = i < 4 ? clamp(best.y + rand(-2.0, 2.0), 0.5, ROWS - 0.5) : rand(0.6, ROWS - 0.6);
          rt.fx.push({ type: 'part', key: 'el_meteor', x: tx - 2.8, y: ty - 4.0, vx: 6.8, vy: 9.6, delay: i * 0.05, size: rand(1.3, 1.85), t: 0.4 + i * 0.05, T: 0.4, onEnd: { key: 'el_flame_pillar', tx, ty } });
        }
      }
      // 每隻被擊中的怪物都有專屬受擊爆炸、火焰斬擊與火星粒子
      for (const e of alive) {
        if (Math.hypot(e.x - best.x, e.y - best.y) <= 2.4) {
          dealDamage(e, dmg, null, false, true);
          e.burnDps = Math.max(e.burnDps, dmg * 0.16);
          e.burnT = Math.max(e.burnT, 4.0);
          if (!e.boss && !e.flying) pushBack(e, e.elite ? 0.15 : 0.35);
          if (spriteOk('vfx_fireball')) rt.fx.push({ type: 'vfx', key: 'vfx_fireball', x: e.x, y: e.y, size: 1.5, t: 0.46, T: 0.46 });
          if (spriteOk('fx_kaboom')) rt.fx.push({ type: 'vfx', key: 'fx_kaboom', x: e.x, y: e.y, size: 1.3, t: 0.4, T: 0.4 });
          if (spriteOk('vfx_slash_fire')) rt.fx.push({ type: 'vfx', key: 'vfx_slash_fire', x: e.x, y: e.y, size: 1.45, t: 0.34, T: 0.34 });
          rt.fx.push({ type: 'ring', x: e.x, y: e.y, r: 0.1, max: 1.05, t: 0.32, T: 0.32, color: '#ff9d2e' });
          burst(e.x, e.y, 14, { colors: ['#ff4e1a', '#ffaa22', '#fff0a0'], sp: 3.6, size: 0.16, life: 0.55 });
        }
      }
      rt.shake = 0.72;
    }
  } else if (fam === 'frost') {
    if (!alive.length) return false;
    showUltCutin('frost', `❄️ ${sk.full}${auto ? '（自動）' : ''}`);
    const dmg = (12 + 4.5 * P) * sc;
    const blizKey = spriteOk('ult_vfx_blizzard') ? 'ult_vfx_blizzard' : 'vfx_ice';
    for (const e of alive) {
      e.slowP = Math.max(e.slowP, e.boss ? 0.3 : 0.5); e.slowT = Math.max(e.slowT, 4.5); if (e.trait !== 'slide') { e.fzCd = 0; freezeE(e, e.boss ? 0.6 : 1.3); } dealDamage(e, dmg, null);
      if (spriteOk(blizKey)) rt.fx.push({ type: 'vfx', key: blizKey, x: e.x, y: e.y, size: 1.45, t: 0.6, T: 0.6 });
    }
    if (spriteOk('el_icicle_shard')) {
      for (let i = 0; i < 10; i++) {
        const tx = rand(0.7, COLS - 0.7), ty = rand(0.7, ROWS - 0.7);
        rt.fx.push({ type: 'part', key: 'el_icicle_shard', x: tx - 2.0, y: ty - 3.2, vx: 5.5, vy: 8.8, delay: i * 0.06, size: rand(1.05, 1.45), t: 0.36 + i * 0.06, T: 0.36, onEnd: { key: 'el_snow_flurry', tx, ty } });
      }
    }
    if (spriteOk(blizKey)) rt.fx.push({ type: 'vfx', key: blizKey, x: COLS * 0.5, y: ROWS * 0.5, size: 3.8, t: 0.85, T: 0.85 });
    rt.fx.push({ type: 'snow', t: 1.6, T: 1.6 });
    rt.shake = 0.32;
  } else if (fam === 'summon') {
    showUltCutin('summon', `🍪 ${sk.full}${auto ? '（自動）' : ''}`);
    const hp = (55 + 18 * P) * (1 + 0.1 * (battleWave() - 1));
    spawnAlly({ name: '守衛', emoji: '🍪', sprite: 'gingerbread', hp, dps: (7 + 2.5 * P) * sc }, 1, 0);
    spawnAlly({ name: '守衛', emoji: '🍪', sprite: 'gingerbread', hp, dps: (7 + 2.5 * P) * sc }, 1, 0.6);
    if (spriteOk('ult_vfx_sunburst')) rt.fx.push({ type: 'vfx', key: 'ult_vfx_sunburst', x: map.castle.x, y: map.castle.y, size: 2.9, t: 0.78, T: 0.78 });
    if (spriteOk('vfx_summon')) rt.fx.push({ type: 'vfx', key: 'vfx_summon', x: map.castle.x, y: map.castle.y, size: 2.4, t: 0.75, T: 0.75 });
    if (spriteOk('el_feather_gold')) {
      for (let i = 0; i < 12; i++) {
        rt.fx.push({ type: 'part', key: 'el_feather_gold', x: map.castle.x + rand(-1.8, 1.8), y: map.castle.y + rand(-0.6, 0.6), vx: rand(-2.2, 2.2), vy: rand(-3.5, -1.6), spin: rand(-2.5, 2.5), delay: i * 0.05, size: rand(0.75, 1.15), t: 0.95 + i * 0.05, T: 0.95 });
      }
    }
    rt.fx.push({ type: 'golden', t: 0.42, T: 0.42 });
    rt.shake = 0.22;
  } else if (fam === 'mech') {
    showUltCutin('mech', `⚙️ ${sk.full}${auto ? '（自動）' : ''}`);
    rt.overT = 8;
    S.units.forEach((u, idx) => {
      if (CARD[u.id].fam === 'mech') {
        u.flash = 0.55;
        if (spriteOk('vfx_shock')) rt.fx.push({ type: 'vfx', key: 'vfx_shock', x: UX(u), y: UY(u), size: 1.6, t: 0.52, T: 0.52 });
        if (spriteOk('el_bolt_strike')) rt.fx.push({ type: 'vfx', key: 'el_bolt_strike', x: UX(u), y: u.r - 0.1, size: 1.85, t: 0.45, T: 0.45 });
      }
      if (spriteOk('el_gear_spark')) {
        rt.fx.push({ type: 'part', key: 'el_gear_spark', x: UX(u), y: u.r + 0.2, vx: 0, vy: -1.1, spin: 5.5, delay: idx * 0.03, size: 1.05, t: 0.78 + idx * 0.03, T: 0.78 });
      }
      rt.fx.push({ type: 'ring', x: UX(u), y: UY(u), r: 0.15, max: 1.35, t: 0.48, T: 0.48, color: '#6ee7ff' });
    });
    if (spriteOk('ult_vfx_sunburst')) rt.fx.push({ type: 'vfx', key: 'ult_vfx_sunburst', x: COLS * 0.5, y: ROWS * 0.5, size: 3.2, t: 0.7, T: 0.7 });
    rt.shake = 0.3;
  } else if (fam === 'aura') {
    showUltCutin('aura', `📯 ${sk.full}${auto ? '（自動）' : ''}`);
    rt.rallyT = 10;
    rt.fx.push({ type: 'golden', t: 0.75, T: 0.75 });
    if (spriteOk('ult_vfx_sunburst')) rt.fx.push({ type: 'vfx', key: 'ult_vfx_sunburst', x: COLS * 0.5, y: ROWS * 0.5, size: 4.0, t: 0.85, T: 0.85 });
    if (spriteOk('el_star_petal')) {
      for (let i = 0; i < 14; i++) {
        const ang = (Math.PI * 2 / 14) * i;
        const spd = rand(2.2, 4.4);
        rt.fx.push({ type: 'part', key: 'el_star_petal', x: COLS * 0.5, y: ROWS * 0.5, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, spin: rand(-3, 3), delay: 0.04, size: rand(0.9, 1.35), t: 0.9, T: 0.86 });
      }
    }
    S.units.forEach(u => {
      if (spriteOk('vfx_summon')) rt.fx.push({ type: 'vfx', key: 'vfx_summon', x: UX(u), y: UY(u), size: 1.3, t: 0.55, T: 0.55 });
      rt.fx.push({ type: 'ring', x: UX(u), y: UY(u), r: 0.15, max: 1.35, t: 0.5, T: 0.5, color: '#ffe066' });
    });
    rt.shake = 0.25;
  }
  addFloat(map.castle.x, map.castle.y - 0.8, `${sk.emoji} ${sk.full}${auto ? '（自動）' : ''}`, '#ffe08a', 15);
  addHeat(isKeeper('astro') ? 19 : 12);
  sfx({ fire: 'fire', frost: 'frost', summon: 'summon', mech: 'mech', aura: 'aura' }[fam] || 'cast');
  const btn = document.querySelector(`.skill[data-fam="${fam}"]`);
  if (btn) { btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); }
  return true;
}
// 烤箱預熱條：擊殺與施放技能累積熱度，滿了觸發「黃金出爐時間」
function addHeat(n) {
  if (S.phase !== 'wave' || rt.goldenT > 0) return;
  n *= (1 + 0.4 * ((S.boons && S.boons.stove) || 0)) * (mods().heat || 1);
  S.heat = Math.min(HEAT_MAX, (S.heat || 0) + n);
  if (S.heat >= HEAT_MAX) {
    S.heat = 0; rt.goldenT = GOLDEN_TIME;
    trk('golden'); toast('✨ 黃金出爐時間！全場攻擊與攻速 +35%');
    rt.fx.push({ type: 'golden', t: 1, T: 1 });
    sfx('oven');
  }
}
function clickSkill(fam) {
  ensureAudio();
  if (S.phase !== 'wave') { toast('開戰後才能施放'); sfx('err'); return; }
  if ((S.skillCd[fam] || 0) > 0) return;
  if (fam === 'keeper') { if (castKeeper()) { trk('skill'); S.skillCd.keeper = keeper().cast.cd; renderSkills(); } else toast('目前沒有目標'); return; }
  const sk = SKILLS.find(s => s.fam === fam);
  if (castSkill(fam, false)) { S.skillCd[fam] = sk.cd * (isKeeper('astro') ? 0.75 : 1); trk('skill'); }
  else toast('目前沒有目標');
}

// =====================================================================
// 波次與戰鬥
// =====================================================================
function hpBase() {
  const w = S.wave, sm = CHAPTERS[chapNow() - 1].power[subOf(S.stage) - 1];
  const diffMul = isEasy() ? (S.stage >= LAST_STAGE ? 0.68 : 0.42) : 1;
  return BAL.base * diffMul * (mods().hp || 1) * (1 + BAL.step * (w - 1)) * Math.pow(BAL.grow, w - 1) * Math.pow(sm, BAL.ramp + (1 - BAL.ramp) * (w - 1) / (WAVES_PER_STAGE - 1));
}

function startWave() {
  ensureAudio();
  if (S.phase !== 'prep') return;
  if (S.angelPick > 0) { openAngel(); return; }
  if (S.eventDue) { openBakeEvent(); return; }
  if (S.boonDue) { openBoon(); return; }   // 先選完特餐才能開戰
  if (!S.units.length && !confirmEmptyStart()) return;
  if (S.frozen && document.querySelector('#track .card.frozen.foelock')) { iceShatter('.foelock'); setTimeout(() => sfx('thaw'), 180); }   // 對怪物的法術：開戰就碎冰，馬上能用
  S.phase = 'wave';
  const g = battleWave(), w = waveIn();
  const leftover = S.gold;
  const types = ENEMY_TYPES.slice(0, Math.min(ENEMY_TYPES.length, 2 + Math.floor(g / 3)));
  let n = 6 + w + Math.floor(effLv() * 1.5);
  if (w === 5) n = Math.ceil(n * 0.6);
  if (w === WAVES_PER_STAGE) n = Math.ceil(n * 0.5);
  n = Math.max(3, Math.round(n * (mods().n || 1)));
  const q = [];
  for (let i = 0; i < n; i++) q.push({ kind: 'n', type: pick(types) });
  if (w === 5) q.splice(Math.floor(q.length / 2), 0, { kind: 'elite' });
  if (w === WAVES_PER_STAGE) q.push({ kind: 'boss' });
  if (chapNow() >= 3 && w === 8) q.splice(Math.floor(q.length / 2), 0, { kind: 'elite' });
  // 多樣化特色怪物：飛行怪 / 分裂怪 / 護盾怪 / 治療怪 / 狂暴怪 / 拆塔怪 / 時停怪
  if (g >= 2) {
    const spPool = [];
    if (g >= 2) spPool.push(FLY_ENEMY, SPLIT_ENEMY, BALLOON_ENEMY);
    if (g >= 3) spPool.push(SHIELD_ENEMY, SMASHER, DONUTMAG_ENEMY);
    if (g >= 4) spPool.push(RAGE_ENEMY, HEAL_ENEMY, HOURGLASS_ENEMY);
    if (g >= 6) spPool.push(FREEZER, MIRRORSHIELD_ENEMY);
    const k = Math.min(6, 1 + Math.floor((g - 2) / 3));
    for (let i = 0; i < k; i++) {
      const sp = spPool[(g + i * 2) % spPool.length];
      q.splice(Math.min(q.length, 2 + i * 2), 0, { kind: 'special', type: sp });
    }
  }
  // 干擾怪：第 3 波起登場
  const mis = mischiefFor(S.stage);
  if (mis.length && w >= 3) {
    let mk = Math.min(4, 1 + Math.floor((w - 1) / 4) + (chapNow() >= 3 ? 1 : 0));
    if (isEasy()) mk = Math.max(0, Math.floor(mk / 2));
    for (let i = 0; i < mk; i++) {
      const ni = q.findIndex(x => x.kind === 'n'); if (ni >= 0) q.splice(ni, 1);
      q.splice(Math.min(q.length, 3 + i * 3), 0, { kind: 'special', type: mis[(w + i) % mis.length] });
    }
  }
  // 地形專屬敵人（取代同數量的一般怪，避免只是單純變多）
  const locals = localWave(w);
  if (locals.length) {
    const lk = Math.min(5, 1 + Math.floor(w / 3) + (effLv() > 2 ? 1 : 0));
    for (let i = 0; i < lk; i++) {
      const t = locals[i % locals.length], ni = q.findIndex(x => x.kind === 'n');
      if (ni >= 0) q.splice(ni, 1);
      const at = Math.min(q.length, 1 + i * 2);
      for (let k = 0; k < (t.trait === 'swarm' ? 3 : 1); k++) q.splice(at, 0, { kind: 'special', type: t });
    }
    if (w === WAVES_PER_STAGE) { const bi = q.findIndex(x => x.kind === 'boss'); q.push(q.splice(bi, 1)[0]); }
  }
  if (chapNow() === 5 && w === WAVES_PER_STAGE) q.splice(Math.floor(q.length / 2), 0, { kind: 'boss', mini: true });
  if ((chapNow() === 3 || chapNow() === 5) && w === WAVES_PER_STAGE) {
    q.push({ kind: 'special', type: MACARON_RED }, { kind: 'special', type: MACARON_BLUE });
  }
  rt.windT = 12; rt.heartUsed = false; rt.mush = [];
  rt.later = []; rt.killG = 0;
  rt.queue = q; rt.spawnT = 0.4; rt.interval = Math.max(0.45, 0.9 - g * 0.01);
  rt.autoQ = [];
  // 大招法術改為全手動點擊施放（不再自動施放）
  rt.autoQ = [];
  const auraFull = synLv('aura') >= 4;
  for (const u of S.units) {
    u.sumT = 1.5; u.purT = 5; u.atkCnt = 0; u.waveDmg = 0; u.cd = Math.random() * 0.3; u.leap = null; catReset(u); if (CARD[u.id].grab) u.cd = 2.5 + Math.random();
    u.stunT = 0; u.iceT = 0; u.immuneT = 0;
    u.sugar = (isKeeper('pastry') || auraFull) ? 1 : 0;
  }
  // 可頌騎士貓：開戰給鄰格 1 層糖霜盾（金牌三階給 2 層！）
  for (const a of S.units) if (CARD[a.id].grantShield) {
    const layers = a.tier === 3 ? 2 : 1;
    for (const b of S.units) if (b !== a && nearU(b, a)) b.sugar = Math.max(b.sugar, layers);
  }
  if (isKeeper('pastry')) { S.shield += 3; toast('🤍 糖霜守護：全場薄盾＋主堡 +3 護盾'); }
  if (isKeeper('astro')) addHeat(15);
  selected = null; hideInfo(); setPicked(null);
  if (w === 5) { rt.shake = 0.35; toast('⚠️ 強力菁英「焦糖布丁王」來襲！'); say('elite_warn'); }
  else if (w === WAVES_PER_STAGE) { rt.shake = 0.45; toast(`☠️ ${BOSS_NAMES[subOf(S.stage) - 1]} 登場！`); say('boss_warn'); }
  else if (leftover > 0 && S.shop.some((id, i) => id && CARD[id].foe && cardCost(id, false, i) <= leftover)) toast('❄️ 剩下的金幣可以對怪物施放法術！');
  else toast(`第 ${S.wave} 波開始`);
  sfx('start'); renderHUD(); renderTavern();
}
let emptyWarned = false;
function confirmEmptyStart() { if (emptyWarned) return true; emptyWarned = true; toast('場上沒有單位！再按一次強制開始'); return false; }

function spawnEnemy(item, atPos) {
  const base = hpBase(), g = battleWave();
  const spd = BAL.spd * (1 + Math.min(0.45, g * 0.009)) * (chapNow() === 3 ? 1.1 : 1) * (isKeeper('timelord') ? 0.88 : 1) * (S.boons && S.boons.hasteTrade ? 1.1 : 1) * (mods().spd || 1);
  const atk = 5 * (1 + 0.15 * (g - 1));
  let e;
  if (item.kind === 'n') e = { look: item.type, hp: base * item.type.hp, spd: spd * item.type.spd, size: 0.62, gold: 0, leak: 1, atk: atk * item.type.hp };
  else if (item.kind === 'elite') e = { look: ELITE, hp: base * 12, spd: spd * 0.72, size: 1.02, gold: 0, leak: 6, atk: atk * 4.5, atkRate: 1.05, elite: true, summoned: false };
  else if (item.kind === 'special') {
    const t = item.type;
    e = { look: t, hp: base * (t.hp || 2.2), spd: spd * (t.spd || 0.85), mis: t.ability && MISCHIEF[t.ability] ? 1 : 0, size: t.size || (t.ability ? 0.78 : (t === SHARD_ENEMY ? 0.44 : 0.68)), trait: t.trait || null, into: t.into || null, traitCd: 2 + Math.random() * 1.5, armor: t.trait === 'armor' ? base * 0.05 : 0,
      gold: 0, leak: t.ability ? 2 : 1, atk: atk * 1.4,
      special: t.ability ? t : null, abCd: 2 + Math.random() * 1.5,
      flying: !!t.flying, split: t.split || 0, healer: !!t.healer, healCd: 3.5, enrage: !!t.enrage,
      eShield: t.shieldMul ? base * t.shieldMul : 0, maxEShield: t.shieldMul ? base * t.shieldMul : 0 };
  }
  else e = { look: BOSS, hp: base * BAL.boss * (item.mini ? 0.5 : 1), spd: spd * 0.55, size: 1.25, gold: 0, leak: 15, atk: atk * 10, atkRate: 1.3, boss: true };
  Object.assign(e, {
    atkRate: e.atkRate || 0.9, atkCd: Math.random() * 0.5, lunge: 0, ox: 0, oy: 0, d: atPos ? atPos.d : 0,
    maxHp: e.hp, slowT: 0, slowP: 0, frozenT: 0, burnDps: 0, burnT: 0, poisonDps: 0, poisonT: 0, shockT: 0, shredT: 0, hitT: 0, dead: false, wob: Math.random() * 6,
    eShield: e.eShield || 0, maxEShield: e.maxEShield || 0, enraged: false,
  });
  if (e.flying) {
    e.x = map.entry.x; e.y = map.entry.y;
    e.flyDist = Math.hypot(map.castle.x - map.entry.x, map.castle.y - map.entry.y);
  } else {
    const p = pathPoint(e.d); e.x = atPos ? atPos.x : p.x; e.y = atPos ? atPos.y : p.y;
  }
  rt.enemies.push(e);
  if (e.boss) { sfx('boss'); rt.shake = Math.max(rt.shake, 0.5); } else if (e.elite) sfx('elite');
  if (e.look && e.look.name) markEnemySeen(e.look.name);
}

const SUMMON_MUL = [0, 1, 2.6, 5.6];   // 召喚物的血量和傷害都會乘，所以倍率比一般貓咪低
function spawnAlly(def, tier, offset, owner) {
  if (rt.allies.length >= 14) return false;
  if (owner && rt.allies.filter(a => a.owner === owner && a.hp > 0).length >= (def.max || 3) + (synLv('summon') >= 6 ? 1 : 0)) return false;   // 每隻召喚貓有在場上限，不會無限排成人牆
  const g = battleWave();
  const tm = SUMMON_MUL[tier];
  const sb = tribe('summon'), synMul = (1 + 0.3 * ((S.boons && S.boons.honey) || 0));
  const scale = def.name === '守衛' ? 1 : (1 + 0.12 * (g - 1));
  const auraMul = owner ? (1 + (owner._auraDmg || 0) + (owner.bonusDmg || 0) * 0.04) : 1;
  const hp = def.hp * (def.name === '守衛' ? 1 : tm) * scale * synMul * auraMul * (1 + (sb.hp || 0));
  let sp = def.sprite;
  if (tier === 3 && def.sprite === 'gingerbread') sp = 'gingerbread_3';
  else if (tier === 3 && def.sprite === 'ally_knight') sp = 'ally_knight_3';
  const a = { tier, hitT: 0, lunge: 0, atkT: 0, owner, emoji: def.emoji, sprite: sp, hp, maxHp: hp, dps: def.dps * (def.name === '守衛' ? 1 : tm) * (def.name === '守衛' ? 1 : stageScale()) * synMul * auraMul * (1 + (sb.sdmg || 0)), d: map.len - 0.4 - (offset || 0), spd: tier === 3 ? 1.1 : 0.95, acc: 0, accT: 0, boom: (def.boom || 0) * [0, 1, 0.7, 0.35][tier] };
  const p = pathPoint(a.d); a.x = p.x; a.y = p.y;
  rt.fx.push({ type: 'ring', x: a.x, y: a.y, r: 0.1, max: tier === 3 ? 1.25 : 0.85, t: 0.4, T: 0.4, color: tier === 3 ? '#ffd85a' : '#9cf58f' });
  if (tier === 3) {
    if (def.sprite === 'gingerbread') {
      for (const e of rt.enemies) if (!e.dead && !e.flying && Math.hypot(e.x - a.x, e.y - a.y) < 1.5) e.d = Math.max(0, e.d - 0.7);
      addFloat(a.x, a.y - 0.6, '👑黃金將軍降臨！', '#ffe066', 12);
    } else if (def.sprite === 'ally_knight') {
      S.shield += 2;
      addFloat(a.x, a.y - 0.6, '🛡️聖騎士盾 +2', '#ffe066', 12);
    } else if (def.sprite === 'ally_angel') {
      S.shield += 3;
      addFloat(a.x, a.y - 0.6, '👼天使守護盾 +3', '#fff3a0', 12);
    }
  }
  if (synLv('summon') >= 4) {
    for (const e of rt.enemies) if (!e.dead && !e.flying && Math.hypot(e.x - a.x, e.y - a.y) < 1.3) e.d = Math.max(0, e.d - 0.5);
  }
  rt.allies.push(a);
  return true;
}

// 中毒：每秒扣固定傷害＋最大血量％，可疊加；毒死會傳給旁邊的怪
const TOX_MAX = 5;
function addToxin(e, dps, pct, n, t, by) {
  if (e.dead || e.phaseOn) return;
  if (by) e.toxU = by;
  const k = e.boss ? 0.25 : e.elite ? 0.5 : 1;
  e.toxN = Math.min(TOX_MAX, (e.poisonT > 0 ? e.toxN || 0 : 0) + n); e.toxB = Math.max(e.poisonT > 0 ? e.toxB || 0 : 0, dps + e.maxHp * pct * k);
  e.poisonDps = e.toxB * e.toxN; e.poisonT = Math.max(e.poisonT, t);
}
const toxOf = u => { const x = CARD[u.id].toxin, m = [0, 1, 1.9, 3.2][u.tier]; return [x.dps * m * (1 + (u.bonusDmg || 0) * 0.04) * (1 + (u._auraDmg || 0)) * stageScale(), x.pct * [0, 1, 1.5, 2.2][u.tier]]; };
function stepPlant(u, d, dt) {
  const mine = rt.mush.filter(m => m.u === u), max = d.plant.max + (synLv('summon') >= 6 ? 1 : 0);
  u.plT = (u.plT == null ? 1 : u.plT) - dt * (1 + (u._auraSpd || 0) + (u.bonusRate || 0));
  if (u.plT > 0 || mine.length >= max) return;
  const R = d.range + 0.25 * (u.tier - 1), pts = [];
  for (let q = 0.8; q < map.len - 0.6; q += 0.35) { const p = smoothPoint(q); if (Math.hypot(p.x - UX(u), p.y - UY(u)) <= R && !rt.mush.some(m => Math.abs(m.d - q) < 0.6)) pts.push({ d: q, x: p.x, y: p.y }); }
  if (!pts.length) { u.plT = 0.5; return; }
  u.plT = d.plant.cd * (u.tier === 3 ? 0.7 : 1); u.atkAnim = u.atkT = 0.45;
  const p = pick(pts); u.face = p.x < UX(u) ? -1 : 1; rt.mush.push({ ...p, u, tier: u.tier, t: 0 }); burst(p.x, p.y, 6, { colors: ['#7fe0b0', '#c8f08a'], sp: 1.4 });
}
function stepMush(dt) {
  if (!rt.mush.length) return;
  for (const m of rt.mush) {
    m.t += dt; if (m.t < 0.35 || m.pop) continue;
    if (!S.units.includes(m.u)) { m.pop = true; continue; }
    if (!rt.enemies.some(e => !e.dead && !e.flying && !e.held && !e.phaseOn && Math.hypot(e.x - m.x, e.y - m.y) < 0.42)) continue;
    m.pop = true; const r = m.tier === 3 ? 1.5 : 1.15, [a, b] = toxOf(m.u);
    rt.fx.push({ type: 'vfx', key: 'fx_spores', x: m.x, y: m.y, size: r * 1.7, t: 0.5, T: 0.5 });
    for (const e of rt.enemies) if (!e.dead && !e.held && Math.hypot(e.x - m.x, e.y - m.y) <= r) { addToxin(e, a, b, 2, 5); e.toxU = m.u; }
    addFloat(m.x, m.y - 0.5, '中毒！', '#9ff08a', 13);
  }
  rt.mush = rt.mush.filter(m => !m.pop);
}
// 吸塵器：把周圍的怪吸成一團（稍微往回），被吸過的怪受機械族傷害 +25%
function stepSuck(u, d, dt) {
  u.sukT = (u.sukT == null ? 2.5 : u.sukT) - dt; if (u.sukT > 0) return;
  const R = d.range + 0.25 * (u.tier - 1), near = rt.enemies.filter(e => !e.dead && !e.held && !e.phaseOn && Math.hypot(e.x - UX(u), e.y - UY(u)) <= R);
  if (!near.length) { u.sukT = 0.3; return; }
  const c = near.reduce((p, q) => q.d > p.d ? q : p), r = d.suck.r + 0.35 * (u.tier - 1), l = rt.enemies.filter(e => !e.dead && !e.held && !e.phaseOn && Math.hypot(e.x - c.x, e.y - c.y) <= r);
  u.sukT = d.suck.cd * (u.tier === 3 ? 0.75 : 1); u.atkAnim = u.atkT = 0.5; u.face = c.x < UX(u) ? -1 : 1;
  const g = l.filter(e => !e.flying && !e.boss), mid = g.length ? g.reduce((s, e) => s + e.d, 0) / g.length - 0.3 : 0;
  for (const e of g) { const to = Math.min(e.d + 0.25, mid); e.d += (Math.max(0, to) - e.d) * d.suck.pull * (e.elite ? 0.5 : 1); }
  for (const e of l) e.suckT = 3 + (u.tier - 1);
  const p = g.length ? smoothPoint(Math.max(0, mid)) : c; rt.fx.push({ type: 'vfx', key: 'fx_vortex', x: p.x, y: p.y, size: r * 1.3, spin: 9, t: 0.55, T: 0.55 }); sfx('wind');
}
// 催眠：怪物轉身變成我方，走回去打後面的怪。階級越高控制越多隻、越強的怪
// 銅 1 隻小怪／銀 2 隻，可含 1 隻菁英／金 3 隻，可含菁英或魔王
const CHARM = { n: [0, 1, 2, 3], t: [0, 5, 5, 5], elite: [0, 0, 2.5, 4], boss: [0, 0, 0, 1.5], hp: 0.3, hurt: 0.25, dps: 0.08, dpsE: 0.048, dpsB: 0.03, mul: [0, 1, 0.9, 0.8] };   // mul：隻數變多，每隻的攻擊就調低，總強度跟同星的貓差不多
function stepCharm(u, d, dt) {
  u.chT = (u.chT == null ? 4 : u.chT) - dt * (1 + (u._auraSpd || 0)); if (u.chT > 0) return;
  const tOf = e => e.boss ? CHARM.boss[u.tier] : e.elite ? CHARM.elite[u.tier] : CHARM.t[u.tier];
  const R = d.range + 0.6 + 0.25 * (u.tier - 1), ok = rt.enemies.filter(e => !e.dead && !e.flying && !e.held && !e.phaseOn && !e.belly && e.d > 1.2 && !(rt.time < (e.charmCd || 0)) && tOf(e) > 0 && Math.hypot(e.x - UX(u), e.y - UY(u)) <= R);
  const some = rt.enemies.length > 1 || rt.queue.length;   // 只剩一隻時不催眠，讓貓咪直接打
  if (!ok.length || !some) { u.chT = 0.4; return; }
  const n = Math.min(CHARM.n[u.tier] + (synLv('summon') >= 6 ? 1 : 0), rt.queue.length ? 99 : rt.enemies.length - 1), sb = tribe('summon'), rank = e => e.boss ? 2 : e.elite ? 1 : 0;
  const big = ok.filter(rank).sort((a, b) => rank(b) - rank(a)).slice(0, 1), l = big.concat(ok.filter(e => !rank(e)).sort((a, b) => b.hp - a.hp)).slice(0, n);
  u.chT = d.charm.cd; u.atkAnim = u.atkT = 0.6; u.face = l[0].x < UX(u) ? -1 : 1; sfx('k_encore');
  rt.fx.push({ type: 'vfx', key: 'fx_hypno', x: UX(u), y: UY(u) - 0.3, size: 1.5, spin: 6, t: 0.6, T: 0.6 });
  for (const e of l) {
    const t = tOf(e);
    e.charmCd = rt.time + t + (e.boss ? 20 : e.elite ? 12 : 4); e.burnT = 0; e.poisonT = 0; e.frozenT = 0; e.slowT = 0; e.slowP = 0; e.blocked = false; e.lunge = 0;
    rt.enemies.splice(rt.enemies.indexOf(e), 1);
    const m = (1 + (sb.sdmg || 0)) * (1 + (u._auraDmg || 0)) * CHARM.mul[u.tier], f = e.face || 1, hp = CHARM.hp * (1 + (sb.hp || 0));
    rt.allies.push({ ch: e, chT: t + 0.35, turnT: 0.35, face: -f, flip: f, tier: 1, owner: u, sprite: '', emoji: '', hp: e.maxHp * hp, hp0: e.maxHp * hp, maxHp: e.maxHp * hp, dps: e.maxHp * (e.boss ? CHARM.dpsB : e.elite ? CHARM.dpsE : CHARM.dps) * m, d: e.d, x: e.x, y: e.y, spd: clamp(e.spd, 0.6, 1), acc: 0, accT: 0.3, hitT: 0, lunge: 0, atkT: 0, boom: 0 });
    addFloat(e.x, e.y - 0.6, e.boss ? '魔王被催眠了！' : e.elite ? '菁英叛變！' : '叛變！', '#ffe27a', 14); burst(e.x, e.y, 10, { colors: ['#ffe27a', '#fff'], sp: 2, star: true });
  }
}
function endCharm(a) {
  const e = a.ch; a.ch = null; a.gone = true; if (e.dead) return;
  // 被同伴打醒：只留下一部分傷，不會直接被打死
  e.hp = Math.max(1, e.hp - clamp((a.hp0 - Math.max(0, a.hp)) / a.maxHp, 0, 1) * e.maxHp * CHARM.hurt * (e.boss ? 0.2 : e.elite ? 0.5 : 1)); e.d = clamp(a.d, 0, map.len - 0.5); e.x = a.x; e.y = a.y; e.blocked = false; e.lunge = 0; e.ox = e.oy = 0; e.face = -a.face || 1; e.seg = null; a.hp = 0;
  rt.enemies.push(e);
}
function stepCharmed(dt) {
  const l = rt.allies.filter(a => a.ch); if (!l.length) return;
  const alone = !rt.enemies.length && !rt.queue.length;
  for (const a of l) { a.chT -= dt; a.d = Math.max(0.35, a.d); a.ch.x = a.x; a.ch.y = a.y; a.ch.d = a.d; a.flip = (a.flip || 1) + clamp(a.face - (a.flip || 1), -dt * 7, dt * 7); if (a.chT <= 0 || a.hp <= 0 || alone || !S.units.includes(a.owner)) endCharm(a); }
}
// 泡芙騎士被打倒：奶油爆開，炸傷並震退
function knightBoom(a) {
  rt.fx.push({ type: 'boom', x: a.x, y: a.y, r: 1.3, t: 0.36, T: 0.36, color: '#ffe9b8' }); burst(a.x, a.y, 14, { colors: ['#fff6dc', '#ffd98a'], sp: 2.4 });
  allyBy = a.owner || null;
  for (const e of rt.enemies.slice()) if (!e.dead && !e.held && !e.flying && Math.hypot(e.x - a.x, e.y - a.y) < 1.3) { dealDamage(e, a.maxHp * a.boom, null, false); if (!e.dead && !e.boss && !e.boomed) { e.boomed = true; pushBack(e, e.elite ? 0.25 : 0.6); } }
  allyBy = null;
}
let allyBy = null;   // 召喚物打倒的怪，算在召喚牠的貓咪頭上
function dealDamage(e, amt, u, silent, crit) {
  if (e.dead || amt <= 0 || e.phaseOn) return;
  if (e.trait === 'ember' && u && CARD[u.id].fam === 'frost') amt *= 1.5;
  if (e.armor && e.shredT <= 0) amt = Math.max(amt * 0.35, amt - e.armor);
  // 易傷加成：感電 (shock)、破甲 (shred)、冰霜(4) 冰凍易傷
  let mul = 1;
  if (e.shockT > 0) mul *= (synLv('elem') >= 4 ? 1.3 : 1.2);
  if (e.shredT > 0) mul *= 1.15;
  if (e.suckT > 0 && u && isFam(CARD[u.id], 'mech')) mul *= 1.25;
  if (e.burnT > 0 && synLv('fire') >= 6) mul *= 1.45;
  if (e.frozenT > 0 && synLv('frost') >= 4) mul *= 1.4;
  amt *= mul;
  // 護盾怪優先扣除糖衣護盾
  if (e.eShield > 0) {
    const abs = Math.min(e.eShield, amt);
    e.eShield -= abs; amt -= abs;
    if (e.eShield <= 0) {
      rt.fx.push({ type: 'ring', x: e.x, y: e.y, r: 0.15, max: 0.75, t: 0.3, T: 0.3, color: '#8fdfff' });
      addFloat(e.x, e.y - 0.5, '破盾！', '#8fdfff', 12);
    }
    if (amt <= 0) { e.hitT = 0.08; return; }
  }
  e.hp -= amt; e.hitT = 0.1;
  if (u) u.waveDmg = (u.waveDmg || 0) + amt;
  // 菁英半血召喚果凍護衛
  if (e.elite && !e.summoned && e.hp > 0 && e.hp <= e.maxHp * 0.5) {
    e.summoned = true;
    addFloat(e.x, e.y - 0.85, '⚠️ 布丁王召喚！', '#ffaa44', 14);
    rt.fx.push({ type: 'ring', x: e.x, y: e.y, r: 0.2, max: 1.4, t: 0.45, T: 0.45, color: '#ffbb55' });
    for (let i = 0; i < 3; i++) spawnEnemy({ kind: 'n', type: pick(ENEMY_TYPES.slice(0, 3)) }, { d: Math.max(0, e.d - 0.35 * (i + 1)), x: e.x, y: e.y });
  }
  if (!silent || crit) { addFloat(e.x + rand(-0.15, 0.15), e.y - e.size * (crit ? 0.8 : 0.55), fmt(amt), crit ? '#ffb300' : '#e63946', crit ? 19 : e.boss ? 13 : 12); if (crit) { const f = rt.floats[rt.floats.length - 1]; f.crit = crit; f.t = f.T = 1.05; } }
  // Boss 半血：呼叫本地敵人並震暈附近貓咪
  if (e.boss && !e.summoned && e.hp > 0 && e.hp <= e.maxHp * 0.5) {
    e.summoned = true; rt.shake = 0.6;
    addFloat(e.x, e.y - 1, '😡 魔王暴怒！', '#ff7a5a', 17);
    rt.fx.push({ type: 'rune', x: e.x, y: e.y, r: 2.1, color: '#ff5a6a', t: 1.1, T: 1.1 });
    burst(e.x, e.y, 36, { colors: ['#ff6a5a', '#ffb347', '#fff0b0'], sp: 4.5, size: 0.24, life: 0.8 });
    for (let i = 0; i < 4; i++) spawnEnemy({ kind: 'special', type: localMobs()[i % 2] }, { d: Math.max(0, e.d - 0.4 * (i + 1)), x: e.x, y: e.y });
    for (const c of S.units) if (Math.hypot(UX(c) - e.x, UY(c) - e.y) < 2.1) { if (c.sugar > 0) c.sugar--; else if (!(c.immuneT > 0)) c.stunT = Math.max(c.stunT, 1.6); }
  }
  if (e.hp <= 0 && e.trait === 'revive' && !e.revived) {
    e.revived = true; e.hp = e.maxHp * 0.4; e.frozenT = 0; e.burnT = 0; e.poisonT = 0;
    addFloat(e.x, e.y - 0.7, '♻️ 復活！', '#ffb0c0', 14);
    rt.fx.push({ type: 'rune', x: e.x, y: e.y, r: 0.9, color: '#ff6a8a', t: 0.7, T: 0.7 });
    burst(e.x, e.y, 16, { colors: ['#ff8fa8', '#6d4230'], sp: 2.4 });
    return;
  }
  if (e.hp <= 0) {
    e.dead = true;
    if (!u && allyBy) catAdd(allyBy.id, 'k');
    rt.fx.push({ type: 'corpse', e, x: e.x, y: e.y, t: 0.42, T: 0.42 });
    burst(e.x, e.y, e.boss ? 60 : e.elite ? 32 : 11, { colors: [e.look.color || '#e8d8b8', '#fff6e0'], sp: e.boss ? 5 : 2.6, g: 7, size: e.boss ? 0.2 : 0.13, life: 0.6, solid: true });
    if (e.trait === 'spore') {
      rt.fx.push({ type: 'cloud', x: e.x, y: e.y, r: 1.5, color: '#b9e08a', t: 1.1, T: 1.1 });
      for (const c of S.units) if (Math.hypot(UX(c) - e.x, UY(c) - e.y) < 1.5) { if (c.sugar > 0) c.sugar--; else c.sporeT = 2.5; }
    }
    S.kills++; S.stageKills++;
    if (S.phase === 'wave') rt.killG++;
    if (u) { u.kills++; catAdd(u.id, 'k'); }
    trk('kill'); if (e.elite) trk('elite'); if (e.boss) trk('boss');
    if (e.belly) freeBelly(e);
    if ((e.boss || e.elite) && isKeeper('pirate')) { rt.loot = (rt.loot || 0) + 1; addFloat(e.x, e.y - 0.8, '🏴‍☠️ 戰利品！', '#ffd84a', 14); }
    addHeat(e.boss ? 28 : e.elite ? 14 : e.special ? 4 : 2);
    if (e.poisonT > 0 && e.toxN > 0) for (const o of rt.enemies) if (o !== e && !o.dead && !o.held && Math.hypot(o.x - e.x, o.y - e.y) <= 1.2) addToxin(o, (e.toxB || 0) * 0.5, 0, Math.ceil(e.toxN / 2), 3, e.toxU);   // 毒死會傳染
    // 火焰(4) 羈絆：灼燒怪死亡爆炸
    if (e.burnT > 0 && synLv('fire') >= 4 && !rt.chainBoom) {
      rt.chainBoom = true;
      rt.fx.push({ type: 'boom', x: e.x, y: e.y, r: 1.15, t: 0.32, T: 0.32, color: '#ff6a2b' });
      for (const o of rt.enemies) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= 1.15) dealDamage(o, Math.min(e.maxHp * 0.28, hpBase() * 1.20), null, true);
      rt.chainBoom = false;
    }
    // 分裂怪死亡分裂成 2 隻酥皮小碎屑
    if (e.split > 0) {
      for (let i = 0; i < e.split; i++) spawnEnemy({ kind: 'special', type: e.into || SHARD_ENEMY }, { d: Math.max(0, e.d - 0.18 * i), x: e.x, y: e.y });
      addFloat(e.x, e.y - 0.3, '分裂！', '#f5c77e', 11);
    }
    rt.fx.push({ type: 'pop', x: e.x, y: e.y, r: e.size * 0.5, t: 0.3, T: 0.3, color: e.boss ? '#ff6b4a' : '#e8d8b8' });
    sfx('kill');
    if (e.boss) { rt.shake = 0.5; toast('🏆 擊敗關卡 Boss！'); }
    if (e.elite) { rt.shake = 0.35; toast('✨ 擊敗菁英焦糖布丁王！'); }
  }
}

function freezeE(e, t) {
  if (e.frozenT > 0 || e.fzCd > 0 || t <= 0) return;
  e.frozenT = t; e.fzCd = t + (e.boss ? 5 : e.elite ? 3 : 1.6);
}
// 巨無霸胖橘貓：起跳 → 壓在怪物最密集的落點 → 跳回原位
const LEAP = { up: 0.46, stay: 0.26, back: 0.44 };
const leapR = (u, d) => d.splash + [0, 0, 0.2, 0.5][u.tier];
function startLeap(u, d, st) {
  const cx = UX(u), cy = UY(u), R = leapR(u, d), pts = [];
  for (const e of rt.enemies) {
    if (e.dead || e.phaseOn || Math.hypot(e.x - cx, e.y - cy) > st.range) continue;
    // 預判落地時怪物走到哪裡
    const p = e.flying || e.blocked || e.frozenT > 0 ? e : smoothPoint(Math.min(map.len - 0.1, e.d + e.spd * (1 - e.slowP) * LEAP.up));
    pts.push({ x: p.x, y: p.y, w: Math.min(e.hp, st.dmg) + st.dmg * 0.15 * (e.d / map.len) });
  }
  if (!pts.length) { u.cd = 0.05; return; }
  let best = pts[0], bs = -1;
  for (const a of pts) { let w = 0; for (const b of pts) if (Math.hypot(a.x - b.x, a.y - b.y) <= R) w += b.w; if (w > bs) { bs = w; best = a; } }
  u.cd = Math.max(1 / st.rate, LEAP.up + LEAP.stay + LEAP.back + 0.12); u.atkCnt = (u.atkCnt || 0) + 1;
  u.leap = { x: best.x, y: best.y, t: 0, hit: false }; u.face = best.x < cx ? -1 : 1; sfx('leap');
}
function stepLeap(u, d, dt) {
  const L = u.leap; L.t += dt;
  if (!L.hit && L.t >= LEAP.up) {
    L.hit = true; const st = unitStats(u), R = leapR(u, d); let n = 0;
    for (const e of rt.enemies.slice()) {
      if (e.dead || e.phaseOn || Math.hypot(e.x - L.x, e.y - L.y) > R) continue;
      applyHit(e, u, d, st, Math.hypot(e.x - L.x, e.y - L.y) < 0.6 ? 1 : 0.6); n++;
      if (!e.dead) { e.slowP = Math.max(e.slowP, e.boss ? 0.3 : 0.7); e.slowT = Math.max(e.slowT, e.boss ? 0.5 : 0.8); }
    }
    rt.shake = Math.max(rt.shake, 0.28 + 0.1 * u.tier); sfx('slam');
    burst(L.x, L.y + 0.3, 18, { colors: ['#fff6df', '#e9c58c', '#c79558'], sp: 3.2 });
    rt.fx.push({ type: 'boom', x: L.x, y: L.y + 0.2, r: R, t: 0.36, T: 0.36, color: u.tier === 3 ? '#ffd85a' : '#ffe9c0' });
    if (n > 2) addFloat(L.x, L.y - 0.9, `重壓 ${n} 隻！`, '#ffe48a', 14);
  }
  if (L.t >= LEAP.up + LEAP.stay + LEAP.back) u.leap = null;
}
// 空中姿勢：k＝離家比例、h＝高度（格）、f＝動作影格、sq＝壓扁程度
function leapPose(L) {
  const t = L.t;
  if (t < LEAP.up) { const p = t / LEAP.up; return { k: p * p * (3 - 2 * p), h: Math.sin(p * Math.PI) * 2.1, f: p < 0.2 ? 1 : 2, sq: p < 0.2 ? 0.12 : -0.06 }; }
  if (t < LEAP.up + LEAP.stay) { const p = (t - LEAP.up) / LEAP.stay; return { k: 1, h: 0, f: 3, sq: 0.26 * (1 - p) }; }
  const p = Math.min(1, (t - LEAP.up - LEAP.stay) / LEAP.back); return { k: 1 - p * p * (3 - 2 * p), h: Math.sin(p * Math.PI) * 1.5, f: p < 0.75 ? 2 : 4, sq: p > 0.88 ? 0.1 : -0.04 };
}
// ---- 突襲貓：衝到路上當肉盾近戰，倒下後回原位休息到這波結束 ----
// 出擊範圍內的地面怪（出擊中範圍稍微放寬，才不會來回跑）
const catFoes = (u, R) => rt.enemies.filter(e => !e.dead && !e.flying && !e.held && Math.hypot(e.x - UX(u), e.y - UY(u)) <= R);
const chargeHp = (u, d) => d.charge.hp * TIER_MUL[u.tier] * [0, 1, 1.6, 2.6][u.tier] * (1 + 0.12 * (battleWave() - 1)) * (1 + (u.bonusDmg || 0) * 0.03);
function stepCharge(u, d, dt) {
  if (u.down) return;
  const st = unitStats(u);
  const foes = catFoes(u, st.range + (u.out ? 0.7 : 0));
  const a = u.out;
  if (a) {
    if (a.hp <= 0) { u.out = null; u.down = true; addFloat(UX(u), u.r + 0.1, '被打倒了…下一波復活', '#ffd9a0', 12); burst(a.x, a.y, 10, { colors: ['#fff', '#ff8f7a'], sp: 2 }); return; }
    u.hpK = a.hp / a.maxHp; a.dps = st.dmg * st.rate * 1.15;
    if (!foes.length && (a.idle = (a.idle || 0) + dt) > 0.9) { a.hp = -1; a.gone = true; u.out = null; u.cd = 0.4; rt.fx.push({ type: 'ring', x: UX(u), y: UY(u), r: 0.1, max: 0.6, t: 0.3, T: 0.3, color: '#ffffff' }); }
    else if (foes.length) a.idle = 0;
    return;
  }
  u.hpK = Math.min(1, (u.hpK == null ? 1 : u.hpK) + dt * 0.05);
  if (u.stunT > 0 || u.iceT > 0) return;
  if ((u.cd -= dt) > 0 || !foes.length) return;
  const e = foes.reduce((p, q) => q.d > p.d ? q : p), hp = chargeHp(u, d);
  const al = { cat: u, tier: u.tier, hitT: 0, lunge: 0, atkT: 0, emoji: d.emoji, sprite: u.tier === 1 ? 'dash' : 'dash_' + u.tier, hp: hp * u.hpK, maxHp: hp, dps: st.dmg * st.rate * 1.15, d: Math.min(map.len - 0.3, e.d + 0.75), spd: 2.1, acc: 0, accT: 0.3, face: 1, fromX: UX(u), fromY: UY(u), dashT: 0.28 };
  const p = smoothPoint(al.d); al.x = al.fromX; al.y = al.fromY; al.tx = p.x; al.ty = p.y; al.face = p.x < al.fromX ? -1 : 1;
  rt.allies.push(al); u.out = al; sfx('leap');
}
// 突襲貓在路上的移動：貼著怪物走，不會越跑越遠
function moveCat(a, foe, dt) {
  const u = a.cat; let t = null, bd = 3;
  for (const e of catFoes(u, unitStats(u).range + 0.7)) { const q = Math.abs(e.d - a.d) - (e.d > a.d ? 0.4 : 0); if (q < bd) { bd = q; t = e; } }
  const goal = t ? Math.min(map.len - 0.3, t.d + 0.42) : a.d, v = a.spd * dt;
  if (!foe && Math.abs(goal - a.d) > 0.03) { const o = a.d; a.d += clamp(goal - a.d, -v, v); const p = pathPoint(o), q = pathPoint(a.d); if (Math.abs(q.x - p.x) > 0.001) a.face = q.x < p.x ? -1 : 1; }
}
// ---- 老鷹貓：俯衝 → 抓起 → 往回飛 → 丟下 ----
const SWOOP = { go: 0.34, carry: 0.75, back: 0.45 };
function startSwoop(u, d, st) {
  const far = e => e.boss || (e.flying ? Math.hypot(e.x - map.entry.x, e.y - map.entry.y) : e.d) > 3;   // 剛走出來的不抓，抓了也是白抓
  const cx = UX(u), cy = UY(u), ok = rt.enemies.filter(e => !e.dead && !e.phaseOn && !e.held && far(e) && Math.hypot(e.x - cx, e.y - cy) <= st.range);
  if (!ok.length) { u.cd = 0.1; return; }
  const e = ok.reduce((p, q) => (q.boss ? -9 : 0) + q.d > (p.boss ? -9 : 0) + p.d ? q : p);
  u.cd = 1 / st.rate; u.atkCnt = (u.atkCnt || 0) + 1; u.face = e.x < cx ? -1 : 1;
  u.swoop = { e, t: 0, ph: 'go', x: cx, y: cy, sx: cx, sy: cy }; sfx('leap');
}
function stepSwoop(u, d, dt) {
  const w = u.swoop, e = w.e; w.t += dt; const ease = p => p * p * (3 - 2 * p);
  if (w.ph === 'go') {
    const p = Math.min(1, w.t / SWOOP.go), k = ease(p); w.x = w.sx + (e.x - w.sx) * k; w.y = w.sy + (e.y - w.sy) * k;
    if (p < 1) return;
    w.t = 0;
    if (e.dead || e.held || (e.boss && rt.time < (e.bossGrab || 0))) { if (!e.dead && e.boss) { applyHit(e, u, d, unitStats(u), 1.6); rt.shake = 0.25; } w.ph = 'back'; w.sx = w.x; w.sy = w.y; return; }
    e.grabN = (e.grabN || 0) + 1; e.held = u; w.ph = 'carry'; w.sx = e.x; w.sy = e.y;
    // 前 2 次直接丟回剛出來的地方；之後只能往回丟幾格，才不會永遠打不完。菁英只能拖回一半路程
    const total = e.flying ? Math.hypot(map.entry.x - e.x, map.entry.y - e.y) : e.d;
    const dist = e.boss || e.grabN > 2 ? 2 : e.elite ? total * 0.5 : total;
    if (e.boss) { e.bossGrab = rt.time + 6; rt.shake = Math.max(rt.shake, 0.25); }
    if (e.flying) { const dx = map.entry.x - e.x, dy = map.entry.y - e.y, l = Math.hypot(dx, dy) || 1, m = Math.min(dist, l * 0.98); w.tx = e.x + dx / l * m; w.ty = e.y + dy / l * m; }
    else { w.td = Math.max(0, e.d - dist); const q = smoothPoint(w.td); w.tx = q.x; w.ty = q.y; }
    u.face = w.tx < w.sx ? -1 : 1; burst(e.x, e.y, 8, { colors: ['#fff', '#c9a06a'], sp: 2 }); return;
  }
  if (w.ph === 'carry') {
    if (e.dead) { e.held = null; w.ph = 'back'; w.t = 0; w.sx = w.x; w.sy = w.y; return; }
    const p = Math.min(1, w.t / SWOOP.carry), k = ease(p); w.x = w.sx + (w.tx - w.sx) * k; w.y = w.sy + (w.ty - w.sy) * k; e.x = w.x; e.y = w.y; e.lift = Math.sin(Math.min(1, p * 1.15) * Math.PI * 0.86) * 0.9;
    if (p < 1) return;
    e.held = null; e.lift = 0; if (!e.flying) e.d = w.td;
    const st = unitStats(u); applyHit(e, u, d, st, e.boss ? 1.6 : 1); for (const o of rt.enemies) if (o !== e && !o.dead && Math.hypot(o.x - w.tx, o.y - w.ty) < 0.8) dealDamage(o, st.dmg * 0.5, u, true);
    if (!e.dead) { e.slowP = Math.max(e.slowP, 0.6); e.slowT = Math.max(e.slowT, 0.7); }
    rt.fx.push({ type: 'boom', x: w.tx, y: w.ty, r: 0.8, t: 0.3, T: 0.3, color: '#ffe9c0' }); burst(w.tx, w.ty, 10, { colors: ['#fff6df', '#c79558'], sp: 2.6 }); sfx('bonk');
    w.ph = 'back'; w.t = 0; w.sx = w.x; w.sy = w.y; return;
  }
  const p = Math.min(1, w.t / SWOOP.back), k = ease(p); w.x = w.sx + (UX(u) - w.sx) * k; w.y = w.sy + (UY(u) - w.sy) * k; u.face = UX(u) < w.sx ? -1 : 1;
  if (p >= 1) { u.swoop = null; u.face = 1; }
}
const swoopPose = w => ({ k: 1, h: w.ph === 'go' ? 0.25 + 1.1 * Math.sin(Math.min(1, w.t / SWOOP.go) * Math.PI) : w.ph === 'carry' ? 0.62 + (w.e.lift || 0) : 0.7 * (1 - Math.min(1, w.t / SWOOP.back)), f: w.ph === 'go' ? 2 : w.ph === 'carry' ? 3 : 1, sq: 0.03 * Math.sin(w.t * 26), x: w.x, y: w.y });
const catReset = u => { u.out = null; u.down = false; u.hpK = 1; if (u.swoop) { if (u.swoop.e) { u.swoop.e.held = null; u.swoop.e.lift = 0; } u.swoop = null; } };
function pushBack(e, dist) {
  e.pushN = (e.pushN || 0) + 1;
  e.d = Math.max(0, e.d - dist * Math.pow(0.82, e.pushN - 1));
}
function applyHit(e, u, d, st, mul) {
  if (e.dead) return;
  let dmg = st.dmg * (mul || 1);
  if (d.stack) { u.stkN = u.stkE === e ? Math.min(d.stack.max, (u.stkN || 0) + 1) : 0; u.stkE = e; dmg *= 1 + d.stack.p * u.stkN; }
  if (d.antiAir && e.flying) dmg *= 1.3;
  if (isKeeper('captain') && (e.boss || e.elite) && d.attackType === 'ranged') dmg *= 1.2;
  const luck = 0.1 * ((S.boons && S.boons.clover) || 0);
  let crit = 0;   // 暴擊：數字變大、變金色並帶爆炸底
  if (luck && Math.random() < luck) { dmg *= 2; crit = 1; }
  if (d.hook) { u.hookN = (u.hookN || 0) + 1; if (u.hookN % d.hook.every === 0 && !e.boss && !e.flying) { pushBack(e, d.hook.pull * (e.elite ? 0.4 : 1) * (u.tier === 3 ? 1.5 : 1)); addFloat(e.x, e.y - 0.6, '🎣 上鉤！', '#8fe0ff', 13); burst(e.x, e.y, 10, { colors: ['#bfeaff', '#fff'], sp: 2, g: 6 }); } }
  const cold = e.slowT > 0 || e.frozenT > 0;
  let cp = (d.crit ? (d.crit.cold && cold ? d.crit.cold : d.crit.toxic && e.poisonT > 0 ? d.crit.toxic : d.crit.p) + (u.tier === 3 ? 0.15 : 0) : u.tier === 3 ? 0.22 : 0) + tribeV(d, 'crit') + (cold && synLv('frost') >= 6 ? 0.55 : 0);
  if (cp > 0 && Math.random() < cp) { dmg *= (d.crit ? d.crit.mul + (u.tier === 3 ? 0.5 : 0) : 1.75) + tribeV(d, 'cdmg') + Math.max(0, cp - 1); crit = 1; }   // 超過 100% 的暴擊率轉成暴擊傷害
  if (d.pct) dmg += e.maxHp * d.pct * (e.boss ? 0.35 : e.elite ? 0.6 : 1) * PCT_MUL[u.tier] * (mul || 1);
  dealDamage(e, dmg, u, false, crit);
  if (e.dead) return;
  // 斬殺低血量小怪（三階門檻大幅提升至 25%）
  const execThr = d.exec ? (u.tier === 3 ? Math.max(d.exec, 0.25) : d.exec) : 0;
  if (execThr && !e.boss && !e.elite && e.hp / e.maxHp <= execThr) {
    addFloat(e.x, e.y - 0.7, u.tier === 3 ? '👑 覺醒斬殺！' : '⚔ 斬殺！', '#c77dff', 13);
    dealDamage(e, e.hp + 99, u, true);
    return;
  }
  const frostMul = (synLv('frost') >= 2 ? 1.3 : 1) * (1 + 0.3 * ((S.boons && S.boons.icebox) || 0));
  if (d.slow) {
    const sp = Math.min(0.75, d.slow.p + (u.tier === 3 ? 0.12 : 0));
    const stDur = d.slow.t * frostMul * (u.tier === 3 ? 1.6 : (u.tier === 2 ? 1.2 : 1));
    e.slowP = Math.max(e.slowP, sp * (e.boss ? 0.5 : 1));
    e.slowT = Math.max(e.slowT, stDur);
    if (u.tier === 3) {
      const miniFz = e.boss ? 0.25 : (e.elite ? 0.45 : 0.75);
      freezeE(e, miniFz);
      if (spriteOk('vfx_ice')) rt.fx.push({ type: 'vfx', key: 'vfx_ice', x: e.x, y: e.y, size: 0.78, t: 0.26, T: 0.26 });
    }
  }
  const fireMul = 1 + (tribe('fire').burn || 0);
  if (d.toxin) { const [a, b] = toxOf(u); addToxin(e, a, b, 1, 4); e.toxU = u; }
  if (d.detonate && e.burnT > 0) {   // 辣椒貓：引爆灼燒，並把火傳給旁邊的怪
    const b = e.burnDps, dmg0 = b * Math.min(e.burnT, 4) * d.detonate * [0, 1, 1.15, 1.35][u.tier], r = u.tier === 3 ? 1.4 : 1.05; e.burnT = 0; e.burnDps = 0;
    rt.fx.push({ type: 'vfx', key: 'fx_kaboom', x: e.x, y: e.y, size: r * 1.5, t: 0.4, T: 0.4 }); sfx('slam');
    for (const o of rt.enemies.slice()) if (o !== e && !o.dead && !o.held && Math.hypot(o.x - e.x, o.y - e.y) <= r) { dealDamage(o, dmg0 * 0.5, u, true); if (!o.dead) { o.burnDps = Math.max(o.burnDps, b * 0.8); o.burnT = Math.max(o.burnT, 3); o.burnBy = u; } }
    dealDamage(e, dmg0, u, false, 1); if (e.dead) return;
  } else if (d.burn) {
    const bMul = u.tier === 3 ? 1.45 : 1;
    e.burnDps = Math.max(e.burnDps, st.dmg * (d.burn / d.dmg) * fireMul * bMul);
    e.burnT = Math.max(e.burnT, u.tier === 3 ? 4.5 : 2.8); e.burnBy = u;
  }
  if (d.poison) {
    e.poisonDps = Math.min(st.dmg * 2.8, (e.poisonDps || 0) + d.poison * TIER_MUL[u.tier] * (u.tier === 3 ? 0.9 : 0.65));
    e.poisonT = Math.max(e.poisonT, u.tier === 3 ? 5.5 : 4.0);
    if (spriteOk('vfx_poison_hit')) rt.fx.push({ type: 'vfx', key: 'vfx_poison_hit', x: e.x, y: e.y, size: u.tier === 3 ? 1.05 : 0.78, t: 0.3, T: 0.3 });
    else if (spriteOk('vfx_poison')) rt.fx.push({ type: 'vfx', key: 'vfx_poison', x: e.x, y: e.y, size: 0.78, t: 0.28, T: 0.28 });
  }
  if (d.shock) { e.shockT = Math.max(e.shockT, d.shock + (u.tier === 3 ? 1.5 : 0)); }
  if (d.shred) { e.shredT = Math.max(e.shredT, u.tier === 3 ? 4.5 : 3.0); }
  if (d.kb && !e.boss && !e.flying) { pushBack(e, d.kb * (u.tier === 3 ? 1.55 : 1) * (e.elite ? 0.45 : 1)); }
  if (d.freeze) freezeChain(e, d.freeze, u, dmg);
}
function freezeChain(e, fz, u, dmg) {
  const fMul = u.tier === 3 ? fz.m3 || 1.65 : (u.tier === 2 ? 1.25 : 1);
  const f = x => fz.t * (x.boss ? 0.35 : x.elite ? 0.6 : 1) * fMul;
  freezeE(e, f(e));
  const r = fz.r + (u.tier === 3 ? 0.65 : (u.tier === 2 ? 0.25 : 0));
  for (const o of rt.enemies) {
    if (o === e || o.dead || Math.hypot(o.x - e.x, o.y - e.y) > r) continue;
    freezeE(o, f(o) * 0.85);
    dealDamage(o, dmg * (u.tier === 3 ? 0.45 : 0.3), u, true);
  }
  rt.fx.push({ type: 'ring', x: e.x, y: e.y, r: 0.2, max: r, t: 0.38, T: 0.38, color: u.tier === 3 ? '#ffe066' : '#bfefff' });
  if (spriteOk('vfx_ice')) rt.fx.push({ type: 'vfx', key: 'vfx_ice', x: e.x, y: e.y, size: Math.min(2.2, r * (u.tier === 3 ? 1.1 : 0.95)), t: 0.4, T: 0.4 });
}
function splashAt(x, y, radius, u, d, st, primary) {
  for (const o of rt.enemies) {
    if (o === primary || o.dead || Math.hypot(o.x - x, o.y - y) > radius) continue;
    dealDamage(o, st.dmg * (u.tier === 3 ? 0.72 : 0.6), u, true);
    if (d.burn) { o.burnDps = Math.max(o.burnDps, st.dmg * (d.burn / d.dmg) * (1 + (tribe('fire').burn || 0)) * (u.tier === 3 ? 0.85 : 0.6)); o.burnT = u.tier === 3 ? 4.0 : 2.5; o.burnBy = u; }
  }
  if ((d.burn || d.fam === 'fire') && spriteOk('vfx_fire')) {
    rt.fx.push({ type: 'vfx', key: 'vfx_fire', x, y, size: Math.min(2.3, radius * (u.tier === 3 ? 1.35 : 1.15)), t: 0.38, T: 0.38 });
  } else {
    rt.fx.push({ type: 'boom', x, y, r: radius, t: 0.32, T: 0.32, color: FAMILY[d.fam].color });
  }
  if (u.tier === 3) rt.fx.push({ type: 'ring', x, y, r: 0.2, max: radius * 1.15, t: 0.34, T: 0.34, color: '#ffe066' });
}
function chainLightning(u, d, st, first) {
  const hit = new Set();
  let cur = first, from = { x: UX(u), y: UY(u) }, mul = 1;
  const bounces = d.chain + (u.tier === 3 ? 3 : (u.tier - 1)) + (synLv('elem') >= 2 ? 1 : 0);
  for (let k = 0; k < bounces && cur; k++) {
    applyHit(cur, u, d, st, mul);
    hit.add(cur);
    rt.fx.push({ type: 'bolt', x1: from.x, y1: from.y, x2: cur.x, y2: cur.y, t: 0.18, T: 0.18 });
    if (spriteOk('vfx_shock')) rt.fx.push({ type: 'vfx', key: 'vfx_shock', x: cur.x, y: cur.y, size: u.tier === 3 ? 1.15 : 0.85, t: 0.26, T: 0.26 });
    from = { x: cur.x, y: cur.y }; mul *= 0.8;
    let nx = null, nd = 2.0;
    for (const o of rt.enemies) { if (o.dead || hit.has(o)) continue; const dd = Math.hypot(o.x - cur.x, o.y - cur.y); if (dd < nd) { nd = dd; nx = o; } }
    cur = nx;
  }
}

const canMess = (ab, u) => !u.out && !u.down && !u.swoop && !(ab.maxTier && u.tier > ab.maxTier) && !(ab.light && CARD[u.id].heavy) && !(ab.ability === 'gulp' && isBig(u));
// 糖霜護盾擋下一次干擾
function shieldBlock(u) {
  if (u.immuneT > 0) return true;
  if (!(u.sugar > 0)) return false;
  u.sugar--; addFloat(UX(u), u.r + 0.2, '🤍 糖霜抵擋！', '#ff9ec0', 13); burst(UX(u), UY(u), 12, { colors: ['#ffc0dc', '#fff'], sp: 2.2, star: true }); return true;
}
function sendHome(u) {   // 退回手牌：階級拆成同數量的卡，強化記在卡上
  const i = S.units.indexOf(u); if (i < 0) return;
  S.units.splice(i, 1); if (selected === u) { selected = null; hideInfo(); }
  (S.kept = S.kept || {})[u.id] = (S.kept[u.id] || []).concat([{ bonusDmg: u.bonusDmg, bonusRate: u.bonusRate, bless: u.bless, enA: u.enA || 0, enS: u.enS || 0 }]);
  for (let k = 0; k < u.tier; k++) addFreeCard(u.id);
  burst(UX(u), UY(u), 16, { colors: ['#ffd0dc', '#fff', '#d8506a'], sp: 2.4, star: true });
}
function mischief(e, u, ab) {
  const x = UX(u), y = UY(u), k = ab.ability;
  if (k === 'bite') { u.weakT = ab.dur; addFloat(x, u.r, '🌶️ 攻擊力 -45%', '#ff7a5c', 13); burst(x, y, 12, { colors: ['#ff7a3c', '#ffd24a'], sp: 2.4 }); }
  else if (k === 'frost') {
    u.iceT = ab.dur; addFloat(x, u.r, '❄️ 凍住了！', '#6ed7ff', 13);
    rt.fx.push({ type: 'ring', x, y, r: 0.2, max: 1.9, t: 0.5, T: 0.5, color: '#9fe4ff' });
    for (const b of S.units) if (b !== u && nearU(u, b) && !shieldBlock(b)) b.chillT = 3;
  } else if (k === 'swap') {
    const o = shuffle(S.units.filter(b => b !== u && !CARD[b.id].heavy && b.tier < 3 && sizeOf(b)[0] === sizeOf(u)[0] && sizeOf(b)[1] === sizeOf(u)[1])).find(b => !shieldBlock(b));
    if (!o) return;
    [u.c, o.c] = [o.c, u.c]; [u.r, o.r] = [o.r, u.r];
    for (const b of [u, o]) { b.stunT = Math.max(b.stunT, ab.dur); addFloat(UX(b), b.r, '🔀 換位！', '#ff9fd0', 13); burst(UX(b), UY(b), 14, { colors: ['#ff9fd0', '#fff3a6'], sp: 2.2, star: true }); }
    computeAuras();
  } else if (k === 'bounce') {
    const list = [u]; if (chapNow() >= 4) for (const b of S.units) if (b !== u && b.tier === 1 && canMess(ab, b) && nearU(u, b) && list.length < 3 && !shieldBlock(b)) list.push(b);
    for (const b of list) { addFloat(UX(b), b.r, '📕 退回手牌！', '#ff8aa0', 13); sendHome(b); }
    toast(`📕 退貨書靈把 ${list.length > 1 ? list.length + ' 隻貓咪' : CARD[u.id].name} 退回手牌，下一波再放回去！`); computeAuras(); renderTavern();
  } else if (k === 'gulp') {
    const i = S.units.indexOf(u); if (i < 0) return;
    S.units.splice(i, 1); if (selected === u) { selected = null; hideInfo(); } e.belly = u;
    addFloat(x, u.r, '🧋 被吸走了！', '#a8d977', 14); toast(`🧋 ${CARD[u.id].name} 被吸進杯子了！快打倒貪吃珍奶怪救牠`); burst(x, y, 16, { colors: ['#a8d977', '#fff'], sp: 2.4 }); computeAuras();
  }
}
function freeBelly(e) {   // 打倒珍奶怪：貓咪回到原位，位置被佔就回手牌
  const u = e.belly; if (!u) return; e.belly = null; sfx('rescue');
  if (!fitWhy(u.id, u.c, u.r)) { S.units.push(u); u.stunT = 0.6; addFloat(UX(u), u.r, '💚 得救了！', '#b8f08a', 14); } else { S.units.push(u); sendHome(u); renderTavern(); }
  computeAuras();
}
function enemyAbility(e, u, ab) {
  if (u.immuneT > 0) return;
  const ux = UX(u), uy = UY(u);
  const dx = ux - e.x, dy = uy - e.y, dl = Math.hypot(dx, dy) || 1;
  e.tx = dx / dl; e.ty = dy / dl; e.lunge = 0.32; e.lungeT = 0.32;
  rt.fx.push({ type: 'beam', x1: e.x, y1: e.y, x2: ux, y2: uy, t: 0.3, T: 0.3, color: ab.color || (ab.ability === 'freeze' ? '#6ed7ff' : '#c0703a') });
  if (u.sugar > 0) {
    u.sugar--; u.flash = 0.4;
    addFloat(ux, uy - 0.3, '🤍 糖霜抵擋！', '#ff9ec0', 13);
    if (spriteOk('spell_sugarshield')) rt.fx.push({ type: 'vfx', key: 'spell_sugarshield', x: ux, y: uy, size: 1.05, t: 0.38, T: 0.38 });
    else rt.fx.push({ type: 'ring', x: ux, y: uy, r: 0.3, max: 0.8, t: 0.35, T: 0.35, color: '#ffc0d8' });
    sfx('bonk');
    return;
  }
  if (MISCHIEF[ab.ability]) { mischief(e, u, ab); sfx({ bite: 'bite', swap: 'swap', bounce: 'bounce', gulp: 'gulp', frost: 'ice' }[ab.ability]); return; }
  if (ab.ability === 'freeze') { sfx('ice'); u.iceT = ab.dur; addFloat(ux, uy - 0.3, '❄️ 凍結！', '#6ed7ff', 13); }
  else { u.stunT = ab.dur; addFloat(ux, uy - 0.3, '💥 被拆塔！', '#e07a52', 13); rt.shake = Math.max(rt.shake, 0.12); }
  sfx('hurt');
}

function enemyAttack(e, tgt) {
  const dmg = e.atk * e.atkRate;
  e.atkCd = e.atkRate * (1 - 0.3 * e.slowP);
  const dx = tgt.x - e.x, dy = tgt.y - e.y, dl = Math.hypot(dx, dy) || 1;
  e.tx = dx / dl; e.ty = dy / dl; e.lunge = 0.32; e.lungeT = 0.32;
  const hit = a => {
    a.hp -= dmg; a.hitT = 0.18;
    addFloat(a.x + rand(-0.12, 0.12), a.y - 0.45, '-' + fmt(dmg), '#ff8a3d', e.boss ? 14 : 11);
  };
  hit(tgt);
  // Boss 重擊：波及附近所有召喚物
  if (e.boss) {
    for (const a of rt.allies) if (a !== tgt && a.hp > 0 && Math.hypot(a.x - tgt.x, a.y - tgt.y) < 0.9) hit(a);
    rt.fx.push({ type: 'ring', x: tgt.x, y: tgt.y, r: 0.2, max: 0.9, t: 0.3, T: 0.3, color: '#e63946' });
    rt.shake = Math.max(rt.shake, 0.15);
  }
  rt.fx.push({ type: 'vfx', key: 'vfx_slash_fire', x: tgt.x, y: tgt.y, size: 0.8, t: 0.26, T: 0.26 });
  sfx('bonk');
}

function leak(e) {
  if (e.belly) { toast(`💔 ${CARD[e.belly.id].name} 被貪吃珍奶怪帶走了…`); e.belly = null; }
  let dmg = e.leak;
  if (S.shield > 0) { const a = Math.min(S.shield, dmg); S.shield -= a; dmg -= a; }
  S.hp -= dmg; S.stageLeaks += e.leak;
  rt.shake = Math.max(rt.shake, e.boss ? 0.6 : 0.2);
  addFloat(map.castle.x, map.castle.y - 0.6, `-${e.leak}❤️`, '#ff6b5a', 15);
  const hp = $('#hHp'); hp.classList.remove('hurt'); void hp.offsetWidth; hp.classList.add('hurt');
  sfx('hurt');
  S.waveLeak = (S.waveLeak || 0) + 1;
  if (S.hp <= 0 && isKeeper('phoenix') && !S.reborn) {
    S.reborn = true; S.hp = 15; sfx('reborn'); rt.shake = 0.7; showUltCutin('fire', '🔥 浴火重生！');
    for (const x of rt.enemies) if (!x.dead) { x.d = Math.max(0, x.d - (x.boss ? 3 : 6)); if (x.flying) { x.x = map.entry.x; x.y = map.entry.y; } x.burnT = 4; x.burnDps = Math.max(x.burnDps || 0, hpBase() * 0.25); }
    toast('🔥 浴火重生：主堡以 15 血復活！');
  }
  if (S.hp <= 0) { S.hp = 0; gameOver(); }
}

function update(dt) {
  rt.time += dt; heartFreeze();
  if (S.phase === 'wave' && synLv('mech') >= 6) { const k = Math.floor(rt.time / 9); if (rt.odN !== k) { rt.odN = k; for (const u of S.units) if (isFam(CARD[u.id], 'mech')) { u.flash = 0.4; addFloat(UX(u), u.r + 0.1, '超載！', '#8fd8ff', 13); } } }
  if (rt.overT > 0) rt.overT -= dt;
  if (rt.rallyT > 0) rt.rallyT -= dt;
  if (rt.feast && (rt.feast.t -= dt) <= 0) rt.feast = null;
  if (rt.goldenT > 0) rt.goldenT -= dt;
  for (const k in S.skillCd) if (S.skillCd[k] > 0) S.skillCd[k] = Math.max(0, S.skillCd[k] - dt);

  // 出怪
  if (rt.queue.length) {
    rt.spawnT -= dt;
    while (rt.spawnT <= 0 && rt.queue.length) { spawnEnemy(rt.queue.shift()); rt.spawnT += rt.interval; }
  }
  if (chapNow() >= 4 && rt.enemies.length && (rt.windT -= dt) <= 0) {
    rt.windT = 12; let n = 0; sfx('wind');
    for (const u of shuffle(S.units.slice()).slice(0, 2)) if (!shieldBlock(u)) { u.chillT = 3; n++; addFloat(UX(u), u.r, '🌬️ 寒風', '#a8e4ff', 13); }
    if (n) for (let i = 0; i < 14; i++) rt.fx.push({ type: 'part', key: 'fx_flake', x: rand(-1, COLS * 0.6), y: rand(0, ROWS), vx: rand(3.5, 6), vy: rand(0.2, 1), spin: 3, delay: rand(0, 0.4), size: rand(0.3, 0.55), t: 1.5, T: 1.5 });
  }
  // 自動技能 (每 2 波)
  for (const a of rt.autoQ) {
    if (a.done) continue;
    a.t -= dt;
    if (a.t <= 0) { if (castSkill(a.fam, true)) a.done = true; else a.t = 1; }
  }

  // 敵人
  for (const e of rt.enemies) {
    if (e.dead) continue;
    if (e.held) { if (!S.units.includes(e.held) || !e.held.swoop) { e.held = null; e.lift = 0; } else { if (e.hitT > 0) e.hitT -= dt; e.blocked = false; continue; } }
    if (e.trait === 'slide') { e.slowT = 0; e.slowP = 0; e.frozenT = 0; }
    if (e.trait === 'phase') { e.traitCd -= dt; if (e.traitCd <= 0) { e.phaseOn = !e.phaseOn; e.traitCd = e.phaseOn ? 1.1 : 3.4; } }
    if (e.trait === 'blink' && e.frozenT <= 0) {
      e.traitCd -= dt;
      if (e.traitCd <= 0) {
        e.traitCd = 4; burst(e.x, e.y, 10, { colors: ['#ffe36a', '#fff'], sp: 2, star: true });
        e.d = Math.min(map.len - 0.6, e.d + 1); const q = smoothPoint(e.d); burst(q.x, q.y, 10, { colors: ['#ffe36a', '#fff'], sp: 2, star: true });
      }
    }
    if (e.burnT > 0) { e.burnT -= dt; if (e.trait === 'ember') e.hp = Math.min(e.maxHp, e.hp + e.burnDps * dt * 0.5); else { allyBy = e.burnBy || null; dealDamage(e, e.burnDps * dt, null, true); allyBy = null; } if (e.dead) continue; }
    if (e.poisonT > 0) { e.poisonT -= dt; allyBy = e.toxU || null; dealDamage(e, e.poisonDps * dt, null, true); allyBy = null; if (e.dead) continue; }   // 燒死、毒死也算貓咪的功勞
    if (e.shockT > 0) e.shockT -= dt;
    if (e.shredT > 0) e.shredT -= dt;
    if (e.suckT > 0) e.suckT -= dt;
    if (e.frozenT > 0) e.frozenT -= dt;
    if (e.fzCd > 0) e.fzCd -= dt;
    if (e.slowT > 0) e.slowT -= dt; else e.slowP = 0;
    if (e.hitT > 0) e.hitT -= dt;
    // 狂暴怪半血加速
    if (e.enrage && !e.enraged && e.hp <= e.maxHp * 0.5) {
      e.enraged = true; e.spd *= 1.6;
      addFloat(e.x, e.y - 0.5, '⚡狂暴！', '#ff6e40', 12);
    }
    // 治療怪定期回血
    if (e.healer && e.frozenT <= 0) {
      e.healCd -= dt;
      if (e.healCd <= 0) {
        e.healCd = 4.5;
        rt.fx.push({ type: 'ring', x: e.x, y: e.y, r: 0.2, max: 1.5, t: 0.4, T: 0.4, color: '#6ee787' });
        for (const o of rt.enemies) if (!o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= 1.5) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.08);
      }
    }
    if (e.flying) {
      // 飛行怪：無視地面路線與召喚物，從起點直線飛向主堡
      if (e.frozenT <= 0) {
        const dx = map.castle.x - e.x, dy = map.castle.y - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        const step = e.spd * (1 - e.slowP) * dt;
        e.x += dx / dist * step; e.y += dy / dist * step;
        e.d = (e.flyDist - dist) / Math.max(0.1, e.flyDist) * map.len;
        if (dist <= step + 0.25) { e.dead = true; leak(e); if (S.phase === 'over') return; continue; }
      }
      e.blocked = false;
    } else {
      let blocker = null;
      for (const a of rt.allies) if (a.hp > 0 && a.d >= e.d - 0.15 && a.d - e.d < 0.55) { blocker = a; break; }
      if (blocker) e.blocked = true;
      else {
        e.blocked = false;
        let mv = e.spd * (1 - e.slowP);
        if (e.trait === 'roll') {
          const sg = map.segs.findIndex(z => e.d <= z.s + z.l);
          if (sg !== e.seg || e.slowT > 0) { e.seg = sg; e.roll = 0; }
          e.roll = Math.min(1.4, (e.roll || 0) + dt * 0.4); mv *= 0.75 + e.roll;
        }
        if (e.frozenT <= 0) e.d += mv * dt;
      }
      const p = smoothPoint(e.d); if (Math.abs(p.x - e.x) > 0.002) e.face = p.x < e.x ? -1 : 1; e.x = p.x; e.y = p.y;
    }
    // 特殊怪能力：拆塔 / 時停 場上貓咪
    if (e.special || e.boss) {
      e.abCd = (e.abCd == null ? 3 : e.abCd) - dt;
      if (e.abCd <= 0 && e.frozenT <= 0) {
        const ab = e.special || { ability: 'smash', range: 2.0, cd: 6, dur: 2.5 };
        let tgt = null, td = ab.range;
        for (const u of S.units) { const dd = Math.hypot(UX(u) - e.x, UY(u) - e.y); if (dd < td && u.stunT <= 0 && u.iceT <= 0 && (u.immuneT || 0) <= 0 && canMess(ab, u)) { td = dd; tgt = u; } }
        if (tgt && !(ab.ability === 'gulp' && e.belly)) { enemyAbility(e, tgt, ab); e.abCd = ab.cd; } else e.abCd = 0.3;
      }
    }
    // 攻擊召喚物 (飛行怪不打地面召喚物)
    if (e.lunge > 0) e.lunge -= dt;
    e.atkCd -= dt;
    if (!e.flying && e.frozenT <= 0 && e.atkCd <= 0) {
      let tgt = null, td = 0.7;
      for (const a of rt.allies) {
        if (a.hp <= 0) continue;
        const dd = Math.hypot(a.x - e.x, a.y - e.y);
        if (dd < td) { td = dd; tgt = a; }
      }
      if (tgt) enemyAttack(e, tgt);
      else e.atkCd = 0.1;
    }
    const lk = e.lunge > 0 ? Math.sin((e.lunge / (e.lungeT || 0.32)) * Math.PI) * 0.22 : 0;
    e.ox = (e.tx || 0) * lk; e.oy = (e.ty || 0) * lk;
    if (!e.flying && e.d >= map.len) { e.dead = true; leak(e); if (S.phase === 'over') return; }
  }

  stepMush(dt); stepCharmed(dt);
  // 召喚友軍 (逆向行走擋怪＋交鋒動畫)
  for (const a of rt.allies) {
    if (a.hp <= 0) continue;
    if (a.dashT > 0) { a.dashT -= dt; const k = 1 - Math.max(0, a.dashT) / 0.28; a.x = a.fromX + (a.tx - a.fromX) * k; a.y = a.fromY + (a.ty - a.fromY) * k; continue; }
    if (a.hitT > 0) a.hitT -= dt;
    if (a.lunge > 0) a.lunge -= dt;
    if (a.turnT > 0) { a.turnT -= dt; continue; }   // 剛被催眠：先原地轉身
    let foe = null;
    for (const e of rt.enemies) if (!e.dead && !e.flying && !e.held && a.d >= e.d - 0.15 && a.d - e.d < 0.55 && (!foe || e.d > foe.d)) foe = e;
    if (foe) {
      const dmg = a.dps * dt;
      allyBy = a.owner || null; dealDamage(foe, dmg, a.cat || null, true); allyBy = null;
      a.acc += dmg; a.accT += dt;
      if (a.accT > 0.55) {
        a.lunge = 0.32; a.lungeT = 0.32; if (!a.ch || Math.abs(foe.x - a.x) > 0.05) a.face = foe.x < a.x ? -1 : 1;
        if (a.ch) { const dx = foe.x - a.x, dy = foe.y - a.y, dl = Math.hypot(dx, dy); a.tx = dl > 0.02 ? dx / dl : a.face; a.ty = dl > 0.02 ? dy / dl : 0; foe.hitT = Math.max(foe.hitT || 0, 0.15); }
        { const v = tribe('summon').venom; if (v && !a.cat) addToxin(foe, v * stageScale(), 0.003, 1, 3.5, S.units.find(b => b.id === 'mushy')); }   // 毒菇貓領隊：召喚物攻擊帶毒
        rt.fx.push({ type: 'vfx', key: 'vfx_slash', x: (a.x + foe.x) / 2, y: (a.y + foe.y) / 2, size: 0.7, t: 0.24, T: 0.24 });
        addFloat(foe.x, foe.y - 0.5, fmt(a.acc), '#b8ffb0', 11); a.acc = 0; a.accT = 0;
      }
    } else if (!a.cat) a.d -= a.spd * dt;
    if (a.cat) moveCat(a, foe, dt);
    if (a.d <= 0) a.hp = 0;
    if (a.ch) a.busy = !!foe;
    const p = smoothPoint(a.d); if (a.ch && !foe && Math.abs(p.x - a.x) > 0.002) a.face = p.x < a.x ? -1 : 1; a.x = p.x; a.y = p.y;
  }
  stepCharmed(0);
  for (const a of rt.allies) if (a.hp <= 0 && !a.gone) { a.gone = true; if (a.boom && a.d > 0) knightBoom(a); rt.fx.push({ type: 'pop', x: a.x, y: a.y, r: 0.3, t: 0.3, T: 0.3, color: '#8fe08f' }); }
  rt.allies = rt.allies.filter(a => a.hp > 0);

  // 單位攻擊
  for (const u of S.units) {
    const d = CARD[u.id];
    if (u.flash > 0) u.flash -= dt;
    if (u.atkT > 0) u.atkT = Math.max(0, u.atkT - dt);
    if (u.castT > 0) u.castT = Math.max(0, u.castT - dt);
    if (u.immuneT > 0) u.immuneT = Math.max(0, u.immuneT - dt);
    if (u.sporeT > 0) u.sporeT -= dt;
    if (u.chillT > 0) u.chillT -= dt;
    if (u.weakT > 0) u.weakT -= dt;
    if (u.leap) stepLeap(u, d, dt);
    if (u.swoop) stepSwoop(u, d, dt);
    if (d.bolt && u.stunT <= 0 && u.iceT <= 0) {   // 棉花糖風暴貓：全地圖落雷
      u.boltT = (u.boltT == null ? 2.5 : u.boltT) - dt;
      if (u.boltT <= 0) {
        const l = rt.enemies.filter(e => !e.dead && !e.phaseOn).sort((a, b) => b.hp - a.hp).slice(0, d.bolt.n + u.tier - 1);
        if (!l.length) u.boltT = 0.3;
        else {
          u.boltT = d.bolt.cd; u.atkAnim = u.atkT = 0.5; const st = unitStats(u);
          for (const e of l) { rt.fx.push({ type: 'bolt', x1: e.x + rand(-0.3, 0.3), y1: e.y - 3, x2: e.x, y2: e.y, t: 0.26, T: 0.26 }); if (spriteOk('vfx_shock')) rt.fx.push({ type: 'vfx', key: 'vfx_shock', x: e.x, y: e.y, size: 1.3, t: 0.32, T: 0.32 }); applyHit(e, u, d, st, d.bolt.mul); }
          sfx('cast');
        }
      }
    }
    if (d.warp && u.stunT <= 0 && u.iceT <= 0) {
      u.warpT = (u.warpT == null ? 3 : u.warpT) - dt;
      if (u.warpT <= 0 && rt.enemies.length) {
        u.warpT = d.warp.cd * (u.tier === 3 ? 0.75 : 1); u.atkAnim = u.atkT = 0.5;
        for (const e of rt.enemies) { e.slowP = Math.max(e.slowP, d.warp.p * (e.boss ? 0.5 : 1)); e.slowT = Math.max(e.slowT, d.warp.t * (1 + 0.25 * (u.tier - 1))); }
        rt.fx.push({ type: 'rune', x: UX(u), y: UY(u), r: 3.2, color: '#c9a8ff', clock: true, t: 1.2, T: 1.2 });
        addFloat(UX(u), u.r - 0.1, '🕰️ 時光減速', '#dcc8ff', 14);
      }
    }
    if (d.purify) {
      u.purT = (u.purT || d.purify) - dt;
      if (u.purT <= 0) {
        u.purT = d.purify;
        let cured = 0;
        for (const b of S.units) if (nearU(b, u) && (b.iceT > 0 || b.stunT > 0)) { b.iceT = 0; b.stunT = 0; b.immuneT = 1.5; cured++; }
        if (cured) { rt.fx.push({ type: 'ring', x: UX(u), y: UY(u), r: 0.2, max: 1.4, t: 0.4, T: 0.4, color: '#fff3a0' }); addFloat(UX(u), u.r + 0.2, '✨淨化', '#fff3a0', 12); }
      }
    }
    if (d.charge) stepCharge(u, d, dt);
    if (u.stunT <= 0 && u.iceT <= 0) { if (d.plant) stepPlant(u, d, dt); if (d.suck) stepSuck(u, d, dt); if (d.charm) stepCharm(u, d, dt); }
    if (u.stunT > 0 || u.iceT > 0) { u.stunT = Math.max(0, u.stunT - dt); u.iceT = Math.max(0, u.iceT - dt); continue; }
    // 純召喚師：定時施放 4 幀召喚法術（攻速加成可縮短召喚冷卻！）
    if (d.summon) {
      const tb = hasTerrainBonus(u) ? map.terrain.spd : 0;
      const spdMul = (1 + (u._auraSpd || 0) + (u.bonusRate || 0) + tb) * (rt.goldenT > 0 ? 1.35 : 1) * (rt.overT > 0 ? 1.5 : 1);
      u.sumT -= dt * spdMul;
      if (u.sumT <= 0 && !spawnAlly(d.summon, u.tier, 0, u)) u.sumT = 0.3;
      else if (u.sumT <= 0) {
        u.castT = 0.55; u.flash = 0.25;
        if (spriteOk('vfx_summon')) rt.fx.push({ type: 'vfx', key: 'vfx_summon', x: UX(u), y: u.r + 0.6, size: u.tier === 3 ? 1.55 : 1.2, t: 0.52, T: 0.52 });
        if (u.tier === 3) rt.fx.push({ type: 'ring', x: UX(u), y: u.r + 0.65, r: 0.2, max: 1.45, t: 0.5, T: 0.5, color: '#ffe066' });
        else if (!spriteOk('vfx_summon')) rt.fx.push({ type: 'ring', x: UX(u), y: u.r + 0.65, r: 0.15, max: 0.95, t: 0.45, T: 0.45, color: '#8ef58c' });
        u.sumT = u.tier === 3 ? d.summon.cd * 0.78 : d.summon.cd;
        if (u._echo > 0 && Math.random() < u._echo) u.sumT = 0.6;
        sfx('cast');
      }
    }
    // 純召喚師不進行普攻
    if (d.noAttack) continue;
    if (d.charge) continue;
    u.cd -= dt;
    if (u.cd > 0) continue;
    const st = unitStats(u);
    if (d.leap || d.grab) { (d.leap ? startLeap : startSwoop)(u, d, st); if (u.leap || u.swoop) { if (u._echo > 0 && !(u.echoed > 0)) u.echoed = Math.floor(u._echo + Math.random()) + 1; if (u._echo > 0 && --u.echoed > 0) { u.cd = Math.min(u.cd, 1.3); rt.fx.push({ type: 'vfx', key: 'proj_note', x: UX(u) + 0.25, y: u.r - 0.05, size: 0.55, t: 0.45, T: 0.45 }); } else u.echoed = 0; } continue; }
    const isMelee = d.attackType === 'melee';
    const cx = UX(u), cy = UY(u);
    const pickTarget = () => {
      let t = null; const r2 = st.range * st.range;
      for (const e of rt.enemies) {
        if (e.dead || e.phaseOn || (isMelee && e.flying)) continue;
        const dx = e.x - cx, dy = e.y - cy;
        if (dx * dx + dy * dy <= r2 && (!t || e.d > t.d)) t = e;
      }
      return t;
    };
    let best = pickTarget();
    if (!best) { u.cd = 0.05; continue; }
    u.cd = 1 / st.rate; u.atkCnt = (u.atkCnt || 0) + 1;
    if (u._echo > 0 && !(u.echoed > 0)) u.echoed = Math.floor(u._echo + Math.random()) + 1; if (u._echo > 0 && --u.echoed > 0) { u.cd = Math.min(u.cd, 0.16); rt.fx.push({ type: 'vfx', key: 'proj_note', x: UX(u) + 0.25, y: u.r - 0.05, size: 0.55, t: 0.45, T: 0.45 }); } else u.echoed = 0;   // 指揮家貓：再打一次
    // 觸發攻擊動畫（拉弓 / 揮劍 / 重擊 / 施法）
    const dx = best.x - cx, dy = best.y - cy, dl = Math.hypot(dx, dy) || 1;
    u.atkDx = dx / dl; u.atkDy = dy / dl; u.face = dx < 0 ? -1 : 1;
    u.atkAnim = clamp(0.8 / st.rate, 0.24, 0.5); u.atkT = u.atkAnim;
    const strike = () => {
    if (best.dead) best = pickTarget();
    if (!best || !S.units.includes(u)) return;
    u.flash = 0.08;
    // 電磁烤箱貓：每第 3 次（金牌三階每第 2 次！）攻擊釋放 EMP 電磁波，範圍感電並碎盾
    const empEvery = d.emp ? (u.tier === 3 ? Math.max(2, d.emp - 1) : d.emp) : 0;
    if (empEvery && u.atkCnt % empEvery === 0) {
      rt.fx.push({ type: 'ring', x: best.x, y: best.y, r: 0.2, max: u.tier === 3 ? 2.1 : 1.6, t: 0.35, T: 0.35, color: u.tier === 3 ? '#ffe066' : '#6ee7ff' });
      if (spriteOk('vfx_shock')) rt.fx.push({ type: 'vfx', key: 'vfx_shock', x: best.x, y: best.y, size: u.tier === 3 ? 1.65 : 1.3, t: 0.34, T: 0.34 });
      for (const o of rt.enemies) if (!o.dead && Math.hypot(o.x - best.x, o.y - best.y) <= (u.tier === 3 ? 2.1 : 1.6)) { o.shockT = Math.max(o.shockT, u.tier === 3 ? 4.8 : 3.5); if (o.eShield > 0) o.eShield = 0; dealDamage(o, st.dmg * (u.tier === 3 ? 0.85 : 0.65), u, true); }
      addFloat(best.x, best.y - 0.6, u.tier === 3 ? '⚡超能EMP！' : '⚡EMP！', '#6ee7ff', 12);
    }
    if (d.pierce) {
      const L = st.range * 1.25, vx = u.atkDx, vy = u.atkDy;
      rt.fx.push({ type: 'rainbow', x1: cx, y1: cy - 0.2, x2: cx + vx * L, y2: cy + vy * L, w: u.tier === 3 ? 0.5 : 0.34, t: 0.42, T: 0.42 });
      for (const e of rt.enemies.slice()) {
        const k = (e.x - cx) * vx + (e.y - cy) * vy; if (k < 0 || k > L) continue;
        if (Math.abs((e.x - cx) * vy - (e.y - cy) * vx) < (u.tier === 3 ? 0.65 : 0.5)) { applyHit(e, u, d, st); burst(e.x, e.y, 6, { colors: ['#ff8fa8', '#fff08a', '#8fd8ff'], sp: 2.2, star: true }); }
      }
    } else if (d.chain) chainLightning(u, d, st, best);
    else if (isMelee) {
      // 近戰(1格)：貓咪 4 幀揮擊動畫＋依屬性選擇 Flow 專屬近戰刀光特效（三階額外疊加黃金爆發劍氣）
      const ang = Math.atan2(dy, dx);
      let slashKey = 'vfx_slash';
      if (d.burn || d.fam === 'fire') slashKey = 'vfx_slash_fire';
      else if (d.slow || d.freeze || d.fam === 'frost') slashKey = 'vfx_slash_frost';
      else if (d.emp || d.shock || d.id === 'smith' || d.fam === 'mech') slashKey = 'vfx_slash_elec';
      else if (d.poison || (d.crit && d.crit.toxic)) slashKey = 'vfx_slash_poison';
      if (spriteOk(slashKey)) {
        rt.fx.push({ type: 'vfx', key: slashKey, x: best.x, y: best.y, angle: ang, size: u.tier === 3 ? 1.55 : (u.tier === 2 ? 1.18 : 0.98), t: 0.3, T: 0.3 });
        if (u.tier === 3 && slashKey !== 'vfx_slash' && spriteOk('vfx_slash')) {
          rt.fx.push({ type: 'vfx', key: 'vfx_slash', x: best.x, y: best.y, angle: ang, size: 1.7, t: 0.32, T: 0.32 });
        }
        if (u.tier === 3) rt.fx.push({ type: 'ring', x: best.x, y: best.y, r: 0.18, max: 0.95, t: 0.28, T: 0.28, color: '#ffe066' });
      } else {
        rt.fx.push({ type: 'slash', x: best.x, y: best.y, angle: ang, color: FAMILY[d.fam].color, tier: u.tier, t: 0.24, T: 0.24 });
      }
      applyHit(best, u, d, st);
      if (d.splash) splashAt(best.x, best.y, d.splash + (u.tier === 3 ? 0.55 : (u.tier === 2 ? 0.2 : 0)), u, d, st, best);
      sfx('bonk');
    } else {
      // 遠程：發射專屬 Nano Banana 子彈＋柔和蓄力閃光（不在貓咪臉上疊假弓箭）
      const ang = Math.atan2(dy, dx);
      rt.fx.push({ type: 'ring', x: cx + u.atkDx * 0.34, y: cy + u.atkDy * 0.24, r: 0.05, max: 0.4, t: 0.16, T: 0.16, color: d.animStyle === 'bow' ? '#fff3b0' : FAMILY[d.fam].color });
      rt.projs.push({
        x: cx, y: cy, tgt: best, tx: best.x, ty: best.y, spd: u.tier === 3 ? 11.5 : 9.5,
        u, d, st, tier: u.tier, proj: d.proj || 'muffin',
        angle: ang, trail: []
      });
      if (d.multi) {
        const more = rt.enemies.filter(e => e !== best && !e.dead && !e.phaseOn && Math.hypot(e.x - cx, e.y - cy) <= st.range).sort((a, b) => b.d - a.d).slice(0, d.multi - 1 + (u.tier === 3 ? 1 : 0));
        for (const q of more) rt.projs.push({
        x: cx, y: cy, tgt: q, tx: q.x, ty: q.y, spd: u.tier === 3 ? 11.5 : 9.5,
        u, d, st, tier: u.tier, proj: d.proj || 'muffin',
        angle: Math.atan2(q.y - cy, q.x - cx), trail: []
      });
      }
    }
    };
    rt.later.push({ t: u.atkAnim * 0.4, fn: strike });
  }

  // 延遲出手（等揮擊／施法動作到位）
  if (rt.later.length) { const due = []; rt.later = rt.later.filter(q => (q.t -= dt) > 0 || (due.push(q), false)); for (const q of due) q.fn(); }
  // 投射物
  for (const p of rt.projs) {
    trailFx(p, dt);
    if (p.tgt && !p.tgt.dead) { p.tx = p.tgt.x; p.ty = p.tgt.y; }
    const dx = p.tx - p.x, dy = p.ty - p.y, dist = Math.hypot(dx, dy), step = p.spd * dt;
    p.angle = Math.atan2(dy, dx);
    if (p.trail) {
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > (p.tier === 3 ? 7 : 4)) p.trail.shift();
    }
    if (dist <= step + 0.05) {
      p.done = true;
      if (p.tgt && !p.tgt.dead) applyHit(p.tgt, p.u, p.d, p.st);
      if (p.d.splash) splashAt(p.tx, p.ty, p.d.splash + (p.u.tier === 3 ? 0.55 : (p.u.tier === 2 ? 0.2 : 0)), p.u, p.d, p.st, p.tgt);
      if (p.tier === 3) rt.fx.push({ type: 'ring', x: p.tx, y: p.ty, r: 0.14, max: 0.72, t: 0.24, T: 0.24, color: '#ffe07a' });
    } else { p.x += dx / dist * step; p.y += dy / dist * step; }
  }
  rt.projs = rt.projs.filter(p => !p.done);
  rt.enemies = rt.enemies.filter(e => !e.dead);

  if (S.phase === 'wave' && !rt.queue.length && !rt.enemies.length && !rt.allies.some(a => a.ch)) endWave();   // 被催眠的怪還在場上，不算清完
}

function updateVisual(dt) {
  updateParts(dt);
  const spawned = [];
  for (const f of rt.fx) {
    f.t -= dt;
    if (f.t <= 0 && f.onEnd && spriteOk(f.onEnd.key)) {
      spawned.push({ type: 'vfx', key: f.onEnd.key, x: f.onEnd.tx, y: f.onEnd.ty, size: 1.7, t: 0.45, T: 0.45 });
      spawned.push({ type: 'ring', x: f.onEnd.tx, y: f.onEnd.ty, r: 0.15, max: 1.25, t: 0.38, T: 0.38, color: f.onEnd.key.includes('flame') ? '#ffae33' : '#9eeaff' });
    }
  }
  rt.fx = rt.fx.filter(f => f.t > 0);
  if (spawned.length) rt.fx.push(...spawned);
  for (const f of rt.floats) { f.t -= dt; f.y -= dt * 0.7; }
  rt.floats = rt.floats.filter(f => f.t > 0);
  if (rt.shake > 0) rt.shake -= dt;
  if (S.phase !== 'wave') for (const u of S.units) { if (u.flash > 0) u.flash -= dt; if (u.atkT > 0) u.atkT = Math.max(0, u.atkT - dt); if (u.castT > 0) u.castT = Math.max(0, u.castT - dt); }
}

function endWave() {
  rt.later = [];
  rt.allies = []; rt.projs = []; rt.autoQ = []; rt.overT = 0; rt.rallyT = 0; rt.goldenT = 0; rt.feast = null;
  for (const u of S.units) { u.stunT = 0; u.iceT = 0; u.sugar = 0; u.immuneT = 0; u.sporeT = 0; u.chillT = 0; u.weakT = 0; u.warpT = 3; u.boltT = null; u.plT = null; u.sukT = null; u.chT = null; u.echoed = 0; u.leap = null; catReset(u); u.atkT = 0; u.castT = 0; u.flash = 0; }
  S.freeReroll = true;
  S.sellsThisWave = 0;
  S.slotSpinsWave = 0;
  if (S.iceCloneCd > 0) S.iceCloneCd--;
  const tk = rt.runToken;
  // 橘貓小領主：第 1 波結束送金色麵糰
  if (isKeeper('apprentice') && S.wave === 2) { addFreeCard('golddough'); setTimeout(() => { if (rt.runToken === tk) toast('🥯 大塊頭秘方：獲得「金色麵糰」萬用卡！'); }, 900); }
  // 炎龍領主：本關擊殺 >= 25 覺醒，每波結束最左與最右兩隻永久成長
  if (isKeeper('dragonchef') && S.stageKills >= 10 && S.units.length) {
    const sorted = S.units.slice().sort((a, b) => a.c - b.c);
    const picks = sorted.length > 1 ? [sorted[0], sorted[sorted.length - 1]] : [sorted[0]];
    for (const u of picks) { u.bonusDmg += 4; u.bonusRate += 0.08; addFloat(UX(u), u.r + 0.2, '🐉+4攻+8%速', '#ffbb55', 12); }
  }
  if (isKeeper('fairy')) { if (!S.waveLeak) for (const u of S.units) { u.bonusDmg += 2; addFloat(UX(u), u.r + 0.2, '🌈+2攻', '#ffc8f0', 12); } else S.hp = Math.min(S.maxHp, S.hp + 3); }
  S.waveLeak = 0;
  // 鍛造師：鄰格永久加攻
  for (const s of S.units) {
    if (!CARD[s.id].forge) continue;
    for (const b of S.units) { const kin = isFam(CARD[b.id], 'mech'); if (b === s || !(kin || nearU(b, s))) continue; const up = s.tier * (kin ? 2 : CARD[s.id].forge); b.bonusDmg += up; addFloat(UX(b), b.r + 0.3, `🔨+${up}`, '#ffd28a', 12); }
  }
  // 冰雪女皇：凍結商店進下一波時，複製第 1 格凍結貓咪（0G，冷卻 2 波）
  if (isKeeper('icequeen') && S.frozen && S.iceCloneCd <= 0) {
    const first = S.shop.find(id => id && CARD[id].fam !== 'spell');
    if (first) { addFreeCard(first); S.iceCloneCd = 1; setTimeout(() => { if (rt.runToken === tk) toast(`❄️ 冰封複製：獲得免費「${CARD[first].name}」！`); }, 800); }
  }
  // 經濟規則：每輪 10G，未用完的金幣存入烤箱加快預熱
  const wasted = S.gold;
  const heatBonus = wasted > 0 ? Math.min(HEAT_MAX - 1, wasted * 10) : 0;
  if (heatBonus > 0) S.heat = Math.min(HEAT_MAX - 1, (S.heat || 0) + heatBonus);
  S.gold = roundGold(); S.rollsUsed = 0; trk('wave'); endlessTick();
  S.luckyRolls = Math.min(5, S.units.reduce((n, u) => n + (CARD[u.id].lucky ? u.tier : 0), 0));
  if (!lastWave()) {
    for (let k = 0; k < ((S.boons && S.boons.tip) || 0); k++) addFreeCard('potion');
    if (isKeeper('pirate')) { const n = (rt.killG >= 12 ? 1 : 0) + (rt.loot || 0); for (let k = 0; k < n; k++) S.gift.push(pick(CARDS.filter(c => c.lv <= S.tavernLv)).id); if (n) setTimeout(() => { if (rt.runToken === tk) toast(`🏴‍☠️ 戰利品：${n} 張免費貓咪，先放到場上！`); }, 900); }
  }
  rt.loot = 0;
  if (S.wave % 3 === 0 && !lastWave()) S.boonDue = true;
  if (S.wave === 4 && !lastWave() && !S.mode) S.eventDue = true;
  S.tavernCost = Math.max(0, S.tavernCost - 1);
  const thaw = S.frozen; if (thaw) S.frozen = false; else rollShop();
  recordBest();
  emptyWarned = false;
  sfx('coin');
  if (lastWave()) {
    S.phase = 'clear';
    save(); renderAll();
    playJingle('win', 12400); if (!Music.on) sfx('win');
    setTimeout(() => say('clear'), 350);
    setTimeout(showStageClear, 500);
  } else {
    S.wave++;
    S.phase = 'prep';
    const nw = waveIn();
    const waveHint = nw === 5 ? '・下波：菁英來襲！' : nw === WAVES_PER_STAGE ? '・下波：魔王戰！' : (chapNow() >= 3 && nw === 8) ? '・下波：額外菁英！' : '';
    toast(`✅ 波次完成！新的一輪：${roundGold()} 金幣${heatBonus ? `・剩 ${wasted}G 存烤箱預熱 +${heatBonus}%` : ''}${freeRolls() ? `・免費重刷 ${freeRolls()} 次` : ''}${thaw ? '・卡片已解凍' : ''}${waveHint}`);
    if (thaw) { iceShatter(); setTimeout(() => { if (rt.runToken === tk) sfx('thaw'); }, 180); }
    // 第 8 波等對空提醒：短暫橫幅提示後自動消失
    if (nw === 8) showWaveBanner('⚠️ 第 8 波有對空敵人，記得佈置遠程貓咪！');
    else if (nw === 5) showWaveBanner('⚠️ 第 5 波：菁英「焦糖布丁王」來襲！');
    else if (nw === WAVES_PER_STAGE) showWaveBanner(`☠️ 第 ${nw} 波：魔王戰登場！`);
    // 每 5 波自動彈出烘焙拉霸機（免費 1 次）
    if (S.wave % 5 === 0) {
      S.slotFree = 1; S.slotSpinsWave = 0;
      setTimeout(() => { if (rt.runToken === tk && S.phase === 'prep' && $('#modal').classList.contains('hidden')) showSlotMachine(); }, 520);
    }
    save(); renderAll();
  }
}

function showStageClear() {
  if (S.mode) { showModeEnd(true); return; }
  const next = MAPS[subOf(S.stage + 1) - 1];
  mapCh = 0;
  // 3 個關卡任務 → 一般難度最多 3 顆星；入門難度最多 2 顆星（鼓勵挑戰一般難度）
  const easy = isEasy();
  const m1 = S.hp >= S.maxHp * 0.8;
  const m2 = (S.stageT3Count || 0) >= 1;
  const m3 = !!S.stageSynHit && S.stageLeaks <= 3;
  const rawStars = (m1 ? 1 : 0) + (m2 ? 1 : 0) + (m3 ? 1 : 0);
  const starsNow = easy ? Math.min(2, rawStars) : rawStars;
  const prevBest = META.stageBest[S.stage] || 0;
  const gained = Math.max(0, starsNow - prevBest);
  if (starsNow > prevBest) META.stageBest[S.stage] = starsNow;
  const baseScore = S.stageKills * 100 + Math.max(0, 30 - S.stageLeaks * 3) * 50 + starsNow * 500 + (S.stageMaxTier || 1) * 200;
  const stageScore = Math.round(baseScore * (easy ? 1.0 : 1.25));
  const bonusDia = easy ? 0 : 1;
  if (!META.stageScores) META.stageScores = {};
  const prevScore = META.stageScores[S.stage] || 0;
  const isNewScore = stageScore > prevScore;
  if (isNewScore) META.stageScores[S.stage] = stageScore;
  META.maxUnlockedStage = Math.max(META.maxUnlockedStage || 1, S.stage + 1);
  if (bonusDia > 0) META.dia = (META.dia || 0) + bonusDia;
  if (gained > 0 || isNewScore || bonusDia > 0) { META.stars += gained; META.totalEarned += gained; saveMeta(); }
  else saveMeta();
  const diffBanner = easy
    ? `<div class="cry-box" style="background:linear-gradient(180deg,#5b8c5a,#3b643a);border-color:#c9f5c2"><b>🌱 入門難度通關</b><span>入門最多獲得 2 顆星・切換「一般難度」可拿滿 3 顆星、分數 ×1.25 與額外 +1 ${DIA}！</span></div>`
    : `<div class="cry-box"><b>⚔️ 一般難度通關獎勵</b><span>獲得挑戰加成：分數 ×1.25・額外 +1 ${DIA}・可奪滿 3 顆星！</span></div>`;
  const missions = [
    [m1, '完美守護：主堡剩餘血量 ≥ 80%'],
    [m2, '合體大師：本關完成至少 1 次金牌（3階）合體'],
    [m3, '羈絆達人：啟動種族羈絆且主堡失血 ≤ 3'],
  ];
  showModal(`<div class="clear-compact"><h2>🏆 第 ${stLabel(S.stage)} 關 通關評價</h2>
    ${diffBanner}
    <div class="star-row">${[1, 2, 3].map(i => `<span class="${i <= starsNow ? 'lit' : ''}">${STAR}</span>`).join('')}</div>
    <p class="cl-sc">分數 <b>${stageScore}</b>${isNewScore ? ' 🎉新紀錄！' : ''}・<b>+${gained} ${STAR}</b>${bonusDia ? `・<b>+${bonusDia} ${DIA}</b>` : ''}</p>
    <div class="missions">${missions.map(([ok, txt]) => `<div class="mission ${ok ? 'ok' : ''}"><span class="ms-ico">${ok ? '✅' : '⬜'}</span><span>${txt}</span></div>`).join('')}</div>
    <div class="stats">
      <div>擊殺<b>${S.stageKills}</b></div>
      <div>最高合體<b style="color:${['', '#a85f1c', '#64748b', '#b97a08'][S.stageMaxTier] || '#a85f1c'}">${TIER_FRAME[S.stageMaxTier]}</b></div>
      <div>受傷<b>${S.stageLeaks}</b></div>
      <div>下一關<b>${next.name}</b></div>
    </div>
    <div class="cl-pair">
      <button class="big hbtn" id="btnClearImg">📸 存圖</button>
      <button class="big hbtn" id="btnClearShare"><img class="btn-ico" src="./assets/ui/ico_share.webp" alt=""> 分享</button>
    </div>
    <button class="big start hbtn cl-next" id="btnNext">下一關（換領主）➜</button></div>`, panel => {
    panel.querySelector('#btnClearImg').addEventListener('click', () => saveStageClearCard(S.stage, starsNow, stageScore, missions));
    panel.querySelector('#btnClearShare').addEventListener('click', () => shareStageClearCard(S.stage, starsNow, stageScore, missions));
    panel.querySelector('#btnNext').addEventListener('click', () => { hideModal(); nextStage(); });
  });
}

function generateStageClearCanvas(stageNum, starsNow, stageScore, missions) {
  const m = MAPS[(stageNum - 1) % MAPS.length];
  const cv = document.createElement('canvas');
  cv.width = 800; cv.height = 500;
  const c = cv.getContext('2d');
  const bg = c.createLinearGradient(0, 0, 0, 500);
  bg.addColorStop(0, '#fff9e6'); bg.addColorStop(1, '#efd39d');
  c.fillStyle = bg; c.fillRect(0, 0, 800, 500);
  c.strokeStyle = '#6b4320'; c.lineWidth = 10; c.strokeRect(18, 18, 764, 464);
  c.strokeStyle = '#d49a3a'; c.lineWidth = 3; c.strokeRect(30, 30, 740, 440);
  c.fillStyle = '#4a2c10'; c.font = 'bold 34px system-ui, "Microsoft JhengHei", sans-serif';
  c.textAlign = 'left'; c.fillText(`第 ${stLabel(stageNum)} 關・${m.name} 通關！`, 56, 86);
  c.fillStyle = '#c98810'; c.font = 'bold 46px system-ui, sans-serif';
  c.fillText('★'.repeat(starsNow) + '☆'.repeat(3 - starsNow), 56, 146);
  c.fillStyle = '#7a4400'; c.font = 'bold 30px system-ui, "Microsoft JhengHei", sans-serif';
  c.fillText(`${stageScore} 分`, 230, 142);
  const k = keeper() || KEEPERS[0];
  if (spriteOk(k.sprite)) {
    const img = SPRITES[k.sprite];
    const h = 165, w = h * img.naturalWidth / Math.max(1, img.naturalHeight);
    c.drawImage(img, 735 - w, 52, w, h);
  }
  c.fillStyle = 'rgba(255,252,240,.88)';
  roundRect(c, 56, 178, 490, 62, 12); c.fill();
  c.strokeStyle = '#c9a05c'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#4a311e'; c.font = 'bold 19px system-ui, "Microsoft JhengHei", sans-serif';
  c.fillText(`擊殺 ${S.stageKills}   ｜   最高合體 ${TIER_FRAME[S.stageMaxTier]}   ｜   主堡失血 ${S.stageLeaks}`, 76, 216);
  let y = 272;
  (missions || []).forEach(([ok, txt]) => {
    c.fillStyle = ok ? '#2e6f30' : '#8a7052';
    c.font = 'bold 19px system-ui, "Microsoft JhengHei", sans-serif';
    c.fillText(`${ok ? '✅' : '⬜'} ${txt}`, 64, y);
    y += 40;
  });
  c.fillStyle = '#8b5a24'; c.font = 'bold 16px system-ui, "Microsoft JhengHei", sans-serif';
  c.textAlign = 'right'; c.fillText(`領主喵喵：烤箱保衛戰 ｜ 領主：${k.name}`, 740, 444);
  return cv;
}

function saveStageClearCard(stageNum, starsNow, stageScore, missions) {
  try {
    const cv = generateStageClearCanvas(stageNum, starsNow, stageScore, missions);
    const a = document.createElement('a');
    a.href = cv.toDataURL('image/png'); a.download = `lord-meow-stage${stageNum}-clear.png`;
    document.body.appendChild(a); a.click(); a.remove();
    sfx('coin'); toast('📸 破關戰績圖片已下載！');
  } catch (e) { toast('產生圖片失敗'); }
}

async function shareStageClearCard(stageNum, starsNow, stageScore, missions) {
  const m = MAPS[(stageNum - 1) % MAPS.length];
  const text = `🏆 我通關了《領主喵喵：烤箱保衛戰》第${stLabel(stageNum)}關「${m.name}」！\n${'★'.repeat(starsNow)}${'☆'.repeat(3 - starsNow)}｜${stageScore}分｜擊殺 ${S.stageKills} 隻`;
  try {
    if (navigator.share) {
      const cv = generateStageClearCanvas(stageNum, starsNow, stageScore, missions);
      const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
      const file = blob ? new File([blob], `lord-meow-stage${stageNum}-clear.png`, { type: 'image/png' }) : null;
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: '領主喵喵：烤箱保衛戰', text, files: [file] });
        return;
      }
      await navigator.share({ title: '領主喵喵：烤箱保衛戰', text });
      return;
    }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  saveStageClearCard(stageNum, starsNow, stageScore, missions);
  try { if (navigator.clipboard) await navigator.clipboard.writeText(text); } catch (e) {}
  toast('📋 破關戰績已存圖並複製文字！');
}

// 每關開始／換領主時：血量與「每關一次」的能力重置
function keeperReset() { S.maxHp = mods().maxHp || ((isKeeper('tank') ? 60 : 30) + (isEasy() ? 10 : 0)); S.hp = S.maxHp; S.kept = {}; S.rerollN = 0; S.twinUsed = S.reborn = false; S.waveLeak = 0; }
function playStage(stageNum) {
  if (S.mode) leaveMode();
  S.stage = stageNum; S.wave = 1; S.phase = 'prep';
  S.gold = ROUND_GOLD; keeperReset();
  S.shield = 0;
  S.tavernLv = 1; S.tavernCost = upgradeBase(1); S.skillCd = {}; S.boons = {}; S.boonDue = false; S.angelPick = 0; S.rollsUsed = 0; S.luckyRolls = 0;
  S.units = []; S.free = []; S.gift = []; S.frozen = false; S.freeReroll = false; S.heat = 0;
  rt.overT = rt.rallyT = rt.goldenT = 0; rt.feast = null; rt.queue = [];
  S.stageKills = 0; S.stageLeaks = 0; S.stageMaxTier = 1;
  S.stageSynHit = false; S.stageT3Count = 0; S.sellsThisWave = 0; S.iceCloneCd = 0;
  buildMap(stageNum - 1);
  rollShop(); computeAuras();
  rt.enemies = []; rt.allies = []; rt.projs = []; rt.floats = []; rt.fx = []; rt.later = []; rt.parts = [];
  selected = null; hideInfo();
  save(); hideLobby(); hideModal(); renderAll();
  toast(`🗺️ 進入第 ${stLabel(stageNum)} 關：${map.name}`);
}

function generateScoreCardCanvas() {
  const cv = document.createElement('canvas');
  cv.width = 800; cv.height = 480;
  const c = cv.getContext('2d');
  // Warm parchment bakery card
  const bg = c.createLinearGradient(0, 0, 0, 480);
  bg.addColorStop(0, '#fff7e0'); bg.addColorStop(1, '#ecd09b');
  c.fillStyle = bg; c.fillRect(0, 0, 800, 480);
  c.strokeStyle = '#6b4320'; c.lineWidth = 10; c.strokeRect(18, 18, 764, 444);
  c.strokeStyle = '#d49a3a'; c.lineWidth = 3; c.strokeRect(30, 30, 740, 420);
  // Header
  c.fillStyle = '#4a2c10'; c.font = 'bold 34px system-ui, "Microsoft JhengHei", sans-serif';
  c.textAlign = 'left'; c.fillText('領主喵喵：烤箱保衛戰', 56, 86);
  c.fillStyle = '#8b5a24'; c.font = 'bold 18px system-ui, "Microsoft JhengHei", sans-serif';
  c.fillText(`累積星星 ⭐ ${META.totalEarned}   ｜   最佳進度 ${bestText()}   ｜   目前領主：${(keeper() || KEEPERS[0]).name}`, 56, 120);
  // Keeper portrait
  const k = keeper() || KEEPERS[0];
  if (spriteOk(k.sprite)) {
    const img = SPRITES[k.sprite];
    const h = 150, w = h * img.naturalWidth / Math.max(1, img.naturalHeight);
    c.drawImage(img, 730 - w, 48, w, h);
  }
  // 5-stage score table
  let y = 175;
  const totalScore = Object.values(META.stageScores || {}).reduce((a, b) => a + b, 0);
  MAPS.forEach((m, idx) => {
    const st = idx + 1;
    const stars = META.stageBest[st] || 0;
    const score = (META.stageScores && META.stageScores[st]) || 0;
    c.fillStyle = 'rgba(255,252,240,.85)';
    roundRect(c, 56, y, 688, 42, 10); c.fill();
    c.strokeStyle = '#c9a05c'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#4a311e'; c.font = 'bold 19px system-ui, "Microsoft JhengHei", sans-serif';
    c.textAlign = 'left'; c.fillText(`第 ${st} 關・${m.name}`, 76, y + 27);
    c.fillStyle = '#c98810'; c.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), 340, y + 27);
    c.fillStyle = '#7a4400'; c.textAlign = 'right';
    c.fillText(score ? `${score} 分` : '未通關', 720, y + 27);
    y += 49;
  });
  c.fillStyle = '#4a2c10'; c.font = 'bold 20px system-ui, "Microsoft JhengHei", sans-serif';
  c.textAlign = 'left'; c.fillText(`累積總分：${totalScore} 分`, 56, 434);
  c.fillStyle = '#8b5a24'; c.font = '15px system-ui, "Microsoft JhengHei", sans-serif';
  c.textAlign = 'right'; c.fillText('快來挑戰我的領主紀錄！', 744, 434);
  return cv;
}

function saveScoreCard() {
  try {
    const cv = generateScoreCardCanvas();
    const url = cv.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url; a.download = 'lord-meow-score.png';
    document.body.appendChild(a); a.click(); a.remove();
    sfx('coin'); toast('📸 戰績圖片已下載！');
  } catch (e) { toast('產生圖片失敗'); }
}

async function shareScore(alsoDownload) {
  const totalScore = Object.values(META.stageScores || {}).reduce((a, b) => a + b, 0);
  const lines = MAPS.map((m, i) => {
    const st = i + 1, s = META.stageBest[st] || 0, sc = (META.stageScores && META.stageScores[st]) || 0;
    return sc ? `第${st}關 ${m.name}：${'★'.repeat(s)} ${sc}分` : `第${st}關 ${m.name}：未通關`;
  });
  const text = `🐾 領主喵喵：烤箱保衛戰\n⭐ 累積星星：${META.totalEarned}｜總分：${totalScore}｜最佳：${bestText()}\n${lines.join('\n')}`;
  try {
    if (navigator.share) {
      const cv = generateScoreCardCanvas();
      const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
      const file = blob ? new File([blob], 'lord-meow-score.png', { type: 'image/png' }) : null;
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: '領主喵喵：烤箱保衛戰', text, files: [file] });
        return;
      }
      await navigator.share({ title: '領主喵喵：烤箱保衛戰', text });
      return;
    }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  if (alsoDownload) saveScoreCard();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try { await navigator.clipboard.writeText(text); toast('📋 戰績文字已複製，快貼給朋友吧！'); return; } catch (e) {}
  }
  toast('📸 已為你產生戰績圖片！');
}

// 憤怒鳥式道路選關座標（對應 9:16 冒險地圖蜿蜒路徑從下方起點走到上方城堡）
const STAGE_NODE_POS = [
  { x: 35.6, y: 87.0 }, { x: 67.4, y: 70.9 }, { x: 34.7, y: 54.7 }, { x: 65.9, y: 39.1 }, { x: 50.1, y: 20.7 },
];
// 背景圖以 cover 鋪滿，換算石台在螢幕上的實際位置（任何手機比例都對得準）
function coverPos(p, W, H, ratio = 1080 / 1920) {
  const w = Math.max(W, H * ratio), h = w / ratio;
  return { x: (W - w) / 2 + w * p.x / 100, y: (H - h) / 2 + h * p.y / 100 };
}
// 飄浮光點（封面、大廳、關卡地圖共用）
function fillMotes(el, n) {
  if (!el || el.children.length) return;
  el.innerHTML = Array.from({ length: n }, () => `<i style="left:${rand(2, 98)}%;top:${rand(20, 104)}%;--s:${rand(3, 8).toFixed(1)}px;--d:${rand(6, 14).toFixed(1)}s;--w:${(-rand(0, 14)).toFixed(1)}s;--x:${rand(-40, 40).toFixed(0)}px"></i>`).join('');
}
// 關卡情報：出場怪物、魔王、地形優勢，再決定出發
function showStageInfo(st) {
  const ch = CHAPTERS[chapOf(st) - 1], sb = subOf(st), m = MAPS[sb - 1], mis = mischiefFor(st), stars = META.stageBest[st] || 0, score = (META.stageScores && META.stageScores[st]) || 0;
  const mob = (sp, nm, c = '') => `<div class="si-mob ${c}"><img src="./assets/enemies/${sp}.webp" alt=""><small>${nm}</small></div>`;
  showModal(`<div class="si-head" style="background-image:url('./assets/maps/map${sb}.jpg')"><span>第 ${chapOf(st)} 章・${stLabel(st)}</span><b>${m.name}</b><em>${[1, 2, 3].map(i => `<i class="${i <= stars ? 'lit' : ''}">★</i>`).join('')}</em></div>
    <p class="si-story">${ch.story}</p>
    <div class="si-row"><b>難度</b><span class="si-diff">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= chapOf(st) ? 'on' : ''}"></i>`).join('')}</span>${score ? `<small>最高 ${score} 分</small>` : ''}</div>
    <div class="si-row"><b>地形優勢</b><span>${m.terrain.fams.map(f => `<u style="background:${FAMILY[f].color}">${FAMILY[f].name}</u>`).join('')} 攻擊 +${Math.round(m.terrain.dmg * 100)}%、攻速 +${Math.round(m.terrain.spd * 100)}%</span></div>
    <div class="si-row"><b>章節規則</b><span>${ch.ico} ${ch.rule}</span></div>
    <div class="si-mobs">${LOCAL_MOBS[sb - 1].map(e => mob(e.sprite, e.name)).join('')}${mis.map(e => mob(e.sprite, e.name)).join('')}${mob('cake_boss', BOSS_NAMES[sb - 1], 'boss')}</div>
    <button class="splash-btn si-go" id="siGo">出發！</button><button class="hbtn si-x" id="siX">再看看</button>`, panel => {
    panel.querySelector('#siGo').addEventListener('click', () => { hideModal(); hideStageMap(); sfx('start'); playStage(st); });
    panel.querySelector('#siX').addEventListener('click', () => { hideModal(); paused = true; });
  });
}

function hideStageMap() {
  const sm = $('#stageMap');
  if (sm) sm.classList.add('hidden');
}

let mapCh = 0;
function showStageSelect() {
  const sm = $('#stageMap');
  if (!sm) return;
  const maxUnl = Math.max(META.maxUnlockedStage || 1, S.mode ? 1 : S.stage || 1);
  const starSum = c => [1, 2, 3, 4, 5].reduce((n, b) => n + (META.stageBest[(c - 1) * 5 + b] || 0), 0);
  const totalStars = [1, 2, 3, 4, 5].reduce((n, c) => n + starSum(c), 0), topCh = Math.min(5, chapOf(Math.min(maxUnl, LAST_STAGE)));
  mapCh = Math.min(topCh, mapCh || (S.mode ? topCh : chapOf(S.stage)));
  const sEl = $('#smapStars');
  if (sEl) sEl.innerHTML = `${STAR} ${totalStars}/${LAST_STAGE * 3}`;
  const bgEl = sm.querySelector('.smap-bg');
  if (bgEl) {
    const hasCustom = mapCh >= 2 && mapCh <= 5;
    bgEl.style.backgroundImage = hasCustom ? `url('./assets/ui/stage_map_${mapCh}.jpg')` : "url('./assets/ui/stage_map.jpg')";
    bgEl.style.filter = 'none';
  }
  sm.querySelector('.smap-title').textContent = `第${'一二三四五'[mapCh - 1]}章 ${CHAPTERS[mapCh - 1].name}`;
  $('#smapHint').textContent = `${CHAPTERS[mapCh - 1].ico} ${CHAPTERS[mapCh - 1].rule}`;
  $('#smapChap').innerHTML = CHAPTERS.map((c, i) => `<button class="${i + 1 === mapCh ? 'on' : ''} ${i + 1 > topCh ? 'lock' : ''}" data-c="${i + 1}"><i>${i + 1 > topCh ? '🔒' : c.ico}</i><b>${c.name}</b><small>★${starSum(i + 1)}/15</small></button>`).join('');
  $('#smapChap').querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    const c = +b.dataset.c; if (c > topCh) { sfx('err'); toast(`🔒 先通過第 ${c - 1} 章的 ${c - 1}-5 關`); return; }
    mapCh = c; sfx('place'); showStageSelect();
  }));
  sm.classList.remove('hidden');
  fillMotes(sm.querySelector('.motes'), 16);
  const box = sm.getBoundingClientRect();
  const nodes = MAPS.map((m, idx) => {
    const st = (mapCh - 1) * STAGES_PER + idx + 1;
    const pos = coverPos(STAGE_NODE_POS[idx], box.width, box.height);
    pos.y = Math.min(pos.y, $('#smapChap').offsetTop - 66);   // 矮螢幕：不要被下方章節列蓋住
    const unlocked = st <= maxUnl;
    const stars = META.stageBest[st] || 0;
    const score = (META.stageScores && META.stageScores[st]) || 0;
    const cls = ['snode'];
    if (!unlocked) cls.push('locked');
    else if (stars > 0) cls.push('cleared');
    if (st === S.stage && unlocked && !S.mode) cls.push('cur');
    const starHTML = [1, 2, 3].map(i => `<i class="${i <= stars ? 'lit' : ''}">★</i>`).join('');
    return `<button class="${cls.join(' ')}" data-st="${st}" style="left:${pos.x}px;top:${pos.y}px" ${unlocked ? '' : 'disabled'}>
      <span class="sn-stars">${starHTML}</span>
      <span class="sn-pin">${unlocked ? stLabel(st) : '🔒'}</span>
      <span class="sn-lbl">${m.name}</span>
      ${score ? `<span class="sn-score">${score}分</span>` : ''}
    </button>`;
  }).join('');
  $('#smapNodes').innerHTML = nodes;
  $('#smapNodes').querySelectorAll('.snode[data-st]').forEach(b => b.addEventListener('click', () => {
    sfx('place'); showStageInfo(Number(b.dataset.st));
  }));
  sm.classList.remove('hidden');
}

function showShareModal() {
  const shareText = '🍞 世界上最後一座烤箱，由貓領主守護！《領主喵喵：烤箱保衛戰》42 隻貓咪合體升級，餓瘋的甜點怪物休想偷吃！手機免費玩';
  const shareUrl = shareLink();
  showModal(`<h2><img class="btn-ico" src="./assets/ui/ico_share.webp" alt=""> 分享遊戲給朋友</h2>
    <p style="font-size:14px;color:#7d5429">邀請朋友一起來守住最後一座烤箱！</p>
    <img class="share-preview-img" src="./icons/og-share.jpg" alt="領主喵喵：烤箱保衛戰">
    <div class="stage-actions">
      <button class="hbtn" id="btnShareCopy">📋 複製連結</button>
      <button class="hbtn start" id="btnShareNow"><img class="btn-ico" src="./assets/ui/ico_share.webp" alt=""> 分享遊戲</button>
      <button class="hbtn" id="btnShareClose">返回</button>
    </div>`, panel => {
    panel.querySelector('#btnShareCopy').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`); toast('📋 遊戲連結已複製，快貼給朋友！'); }
      catch (e) { toast(`分享連結：${shareUrl}`); }
    });
    panel.querySelector('#btnShareNow').addEventListener('click', async () => {
      if (navigator.share) {
        try { await navigator.share({ title: '領主喵喵：烤箱保衛戰', text: shareText, url: shareUrl }); return; }
        catch (e) { if (e && e.name === 'AbortError') return; }
      }
      try { await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`); toast('📋 遊戲連結已複製，快貼給朋友！'); }
      catch (e) { toast(`分享連結：${shareUrl}`); }
    });
    panel.querySelector('#btnShareClose').addEventListener('click', () => hideModal());
  });
}

function nextStage() {
  if (S.stage >= LAST_STAGE) { S.stage = 1; toast('👑 恭喜全破！五個章節都守住了！'); } else S.stage++;
  S.wave = 1; S.phase = 'prep';
  S.gold = ROUND_GOLD; keeperReset(); S.shield = 0;
  S.tavernLv = 1; S.tavernCost = upgradeBase(1); S.skillCd = {}; S.boons = {}; S.boonDue = false; S.angelPick = 0; S.rollsUsed = 0; S.luckyRolls = 0;
  S.units = []; S.free = []; S.gift = []; S.frozen = false; S.freeReroll = true;
  S.stageKills = 0; S.stageLeaks = 0; S.stageMaxTier = 1;
  S.stageSynHit = false; S.stageT3Count = 0; S.sellsThisWave = 0; S.iceCloneCd = 0;
  buildMap(S.stage - 1);
  rollShop(); computeAuras();
  rt.enemies = []; rt.allies = []; rt.projs = []; rt.floats = []; rt.fx = []; rt.later = []; rt.parts = [];
  selected = null; hideInfo();
  save(); renderAll(); stageGate();
  setTimeout(() => showKeeperPicker(() => toast(`🗺️ 第 ${stLabel(S.stage)} 關：${map.name} 開始！`)), 200);
}
function gameOver() {
  S.phase = 'over'; playJingle('lose', 5600); say('lose');
  recordBest();
  lsDel(SAVE_KEY);
  rt.queue = []; flushMeta();
  if (S.mode) { const m = S; setTimeout(() => { if (S === m) showModeEnd(false); }, 700); renderAll(); return; }
  setTimeout(() => showModal(`<h2>💥 主堡陷落</h2>
    <p>你守到了 <b>第 ${stLabel(S.stage)} 關 第 ${S.wave} 波</b></p>
    <div class="stats"><div>總擊殺<b>${S.kills}</b></div><div>最佳紀錄<b>${bestText()}</b></div></div>
    <button class="big start hbtn" id="btnAgain">再來一局</button>`, panel => {
    panel.querySelector('#btnAgain').addEventListener('click', () => { hideModal(); newGame(); });
  }), 400);
  renderAll();
}
function newGame() {
  if (S.mode) return enterMode(S.mode);
  S = newState();
  rollShop(); buildMap(0); computeAuras();
  rt.enemies = []; rt.allies = []; rt.projs = []; rt.fx = []; rt.floats = []; rt.queue = [];
  selected = null; hideInfo();
  save(); renderAll();
  setTimeout(() => showKeeperPicker(), 200);
}

// =====================================================================
// 浮動文字 / 提示
// =====================================================================
function addFloat(x, y, text, color, size) {
  if (rt.floats.length > 70) rt.floats.shift();
  // 文字訊息用小一號的字，並往上錯開，不要疊在一起；數字維持原樣
  const word = /[\u4e00-\u9fff]{2}/.test(text); size = size || 12;
  if (word) { size = Math.min(size, 10.5); for (let k = 0; k < 5 && rt.floats.some(f => f.word && Math.abs(f.y - y) < 0.38 && Math.abs(f.x - x) < 2.6); k++) y -= 0.4; }
  rt.floats.push({ x, y, text, word, color: color || '#fff', size, t: word ? 1.1 : 0.85, T: word ? 1.1 : 0.85 });
}
let toastTimer = 0;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
}
function showModal(html, bind, isBar) {
  const m = $('#modal'), panel = m.querySelector('.panel');
  m.classList.toggle('bar-mode', !!isBar); m.classList.remove('boon-mode');
  panel.innerHTML = html; modalBack = null;
  m.classList.remove('hidden');
  paused = true;
  if (bind) bind(panel);
}
function hideModal() { $('#modal').classList.add('hidden'); $('#modal').classList.remove('bar-mode', 'boon-mode'); paused = false; modalBack = null; if (Snd.voice && /k_/.test(Snd.voice.src)) { Snd.voice.pause(); Music.duck = 0; } }
let modalBack = null;   // 按返回鍵時要做的事

// =====================================================================
// 畫布與渲染
// =====================================================================
const canvas = $('#board');
const ctx = canvas.getContext('2d');
let dpr = 1, CW = 0, CH = 0, cs = 40, ox = 0, oy = 0;

function resize() {
  const wrap = $('#boardWrap');
  CW = wrap.clientWidth; CH = wrap.clientHeight;
  dpr = Math.min(window.devicePixelRatio || 1, Perf.dprCap);
  canvas.width = Math.round(CW * dpr); canvas.height = Math.round(CH * dpr);
  const availW = CW - SKILL_RIGHT_GUTTER - 6;
  cs = Math.max(10, Math.floor(Math.min(availW / COLS, (CH - 8) / ROWS)));
  ox = Math.floor(6 + (availW - cs * COLS) / 2);
  const spare = CH - cs * ROWS; oy = Math.floor(spare - Math.min(spare / 2, 10));   // 棋盤貼齊底部，空間留給上方資訊列
  bgCanvas = null;
}
const PX = x => ox + x * cs;
const PY = y => oy + y * cs;

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

function render() {
  ctx.imageSmoothingQuality = 'high';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.save();
  if (rt.shake > 0) ctx.translate(rand(-3, 3) * rt.shake * 4, rand(-3, 3) * rt.shake * 4);

  drawGrid();
  drawPath();

  // 光環連線
  const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 300);
  ctx.save();
  ctx.setLineDash([4, 4]); ctx.lineDashOffset = -performance.now() / 60;
  ctx.lineWidth = 2;
  ctx.strokeStyle = `rgba(245, 158, 11, ${0.45 + 0.35 * pulse})`;
  for (const l of rt.links) {
    if (drag && drag.kind === 'unit' && (drag.unit === l.a || drag.unit === l.b)) continue;
    ctx.beginPath(); ctx.moveTo(PX(UX(l.a)), PY(UY(l.a))); ctx.lineTo(PX(UX(l.b)), PY(UY(l.b))); ctx.stroke();
  }
  ctx.restore();

  // 選取 / 拖曳時的射程
  const showRange = (u, c, r) => {
    const st = unitStats(u);
    ctx.beginPath(); ctx.arc(PX(UX(u)), PY(UY(u)), st.range * cs, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,250,215,.2)'; ctx.fill();
  };
  if (selected && S.units.includes(selected)) showRange(selected, selected.c, selected.r);

  drawDropHints();
  // 單位
  { const m = mergeMates(drag || picked); for (const u of S.units) u._glow = m.includes(u); }
  const drawU = u => {
    const dragging = drag && drag.kind === 'unit' && drag.unit === u;
    const z = sizeOf(u), k = z[0] * z[1] === 4 ? 2 : z[0] * z[1] === 2 ? 1.62 : 1, bs = cs * k;
    drawUnitSprite(ctx, u, PX(UX(u)) - bs / 2, PY(u.r + z[1]) - cs * 0.2 - bs * 0.8, bs, dragging ? 0.3 : 1);
  };
  for (const u of S.units.slice().sort((a, b) => (a.r + sizeOf(a)[1]) - (b.r + sizeOf(b)[1]))) if (!u.leap && !u.swoop) drawU(u);
  // 拖曳落點提示
  if (drag && drag.hover && drag.hover.c != null) drawHover();

  // 友軍
  if (S.phase === 'wave') for (const m of rt.mush) { const im = SPRITES[m.tier === 3 ? 'fx_mush3' : 'fx_mush1']; if (!im) continue; const k = Math.min(1, m.t / 0.35), h = cs * (m.tier === 3 ? 0.72 : 0.5 + 0.06 * m.tier) * k * (1 + 0.04 * Math.sin(m.t * 4)), w = h * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, PX(m.x) - w / 2, PY(m.y) + cs * 0.2 - h, w, h); }
  for (const a of rt.allies) {
    if (!a.ch) { drawAllySprite(ctx, a, PX(a.x), PY(a.y), cs); continue; }
    const e = a.ch, z = cs * (0.3 + 0.14 * e.size), x = PX(a.x), y = PY(a.y) - cs * e.size * 0.72 - z * 0.62; e.x = a.x; e.y = a.y; e.hitT = a.hitT; e.lunge = a.lunge;
    ellipse(ctx, PX(a.x), PY(a.y) + cs * 0.16 * e.size, cs * 0.42 * e.size, cs * 0.15 * e.size); ctx.fillStyle = 'rgba(120,235,120,.45)'; ctx.fill(); ctx.strokeStyle = '#58c95a'; ctx.lineWidth = 2; ctx.stroke();
    // 面向走的方向（轉身時左右慢慢翻過去）、腳步往前踩、打怪時撲向對手
    const h0 = e.hp, d0 = e.d, f0 = e.face, lk = a.lunge > 0 ? Math.sin(a.lunge / (a.lungeT || 0.32) * Math.PI) * 0.26 : 0, fl = a.flip || a.face;
    e.hp = Math.max(1, e.maxHp * a.hp / a.maxHp); e.d = map.len * 2 - a.d; e.face = Math.abs(fl) < 0.12 ? (fl < 0 ? -0.12 : 0.12) : fl; e.blocked = !!a.busy || a.turnT > 0; e.lungeT = a.lungeT; e.tx = Math.abs(a.tx || 0) > 0.1 ? a.tx : a.face;
    drawEnemySprite(ctx, e, PX(a.x + (a.tx || 0) * lk), PY(a.y + (a.ty || 0) * lk), cs); e.hp = h0; e.d = d0; e.face = f0; e.blocked = false;
    if (spriteOk('fx_hypno')) { ctx.save(); ctx.translate(x, y); ctx.rotate(rt.time * 5); ctx.globalAlpha = a.chT < 1 ? 0.5 + 0.5 * Math.sin(rt.time * 18) : 1; ctx.drawImage(SPRITES.fx_hypno, -z / 2, -z / 2, z, z); ctx.restore(); }
  }
  // 合體提示要蓋在怪物上面，留到最後畫
  // 敵人 (後面的先畫)
  const es = rt.enemies.slice().sort((a, b) => a.d - b.d);
  for (const e of es) drawEnemySprite(ctx, e, PX(e.x + (e.ox || 0)), PY(e.y + (e.oy || 0) - (e.lift || 0)), cs);
  for (const u of S.units) if (u.leap || u.swoop) drawU(u);
  // 投射物（每隻貓咪專屬子彈；冰箭/火球/電彈/金箭優先使用 Flow 高質感特效）
  for (const p of rt.projs) {
    const isT3 = p.tier === 3;
    const isIce = p.d && (p.d.id === 'frostbow' || p.proj === 'icicle');
    const isFire = p.proj === 'ember' || p.proj === 'lava' || p.proj === 'dragon';
    const isElec = p.proj === 'spark' || p.proj === 'magnet';
    const isArrow = p.d && p.d.id === 'archer';
    if (p.trail && p.trail.length > 1) {
      ctx.save();
      const trCol = isIce ? '124,232,255' : (isFire ? '255,154,60' : (isElec ? '110,200,255' : (isT3 ? '255,218,90' : '255,248,220')));
      for (let i = 0; i < p.trail.length - 1; i++) {
        const k = (i + 1) / p.trail.length;
        ctx.strokeStyle = `rgba(${trCol},${k * (isT3 ? 0.7 : 0.45)})`;
        ctx.lineWidth = (isT3 ? 4.8 : (isIce || isFire || isElec ? 3.4 : 2.2)) * k;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(PX(p.trail[i].x), PY(p.trail[i].y));
        ctx.lineTo(PX(p.trail[i + 1].x), PY(p.trail[i + 1].y));
        ctx.stroke();
      }
      ctx.restore();
    }
    let pk = null;
    if (isIce && spriteOk('vfx_ice_arrow')) pk = 'vfx_ice_arrow';
    else if (isFire && spriteOk('vfx_fireball')) pk = 'vfx_fireball';
    else if (isElec && spriteOk('vfx_elec_bolt')) pk = 'vfx_elec_bolt';
    else if (isArrow && spriteOk('vfx_arrow')) pk = 'vfx_arrow';
    else pk = isT3 && spriteOk('proj_' + p.proj + '_3') ? 'proj_' + p.proj + '_3' : (spriteOk('proj_' + p.proj) ? 'proj_' + p.proj : null);
    if (pk) {
      const img = SPRITES[pk];
      const base = isT3 ? cs * 0.88 : ((isIce || isFire || isElec || isArrow) ? cs * 0.62 : (p.tier === 2 ? cs * 0.52 : cs * 0.44));
      const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
      const w = ratio >= 1 ? base : base * ratio;
      const h = ratio >= 1 ? base / ratio : base;
      ctx.save();
      ctx.translate(PX(p.x), PY(p.y));
      ctx.rotate(p.angle || 0);
      if (isT3) {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, base * 0.75);
        g.addColorStop(0, 'rgba(255,235,140,.65)');
        g.addColorStop(1, 'rgba(255,200,60,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, base * 0.75, 0, Math.PI * 2); ctx.fill();
      }
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(PX(p.x), PY(p.y), Math.max(2.5, cs * (isT3 ? 0.13 : 0.08)), 0, Math.PI * 2);
      ctx.fillStyle = isT3 ? '#ffd34d' : FAMILY[p.d.fam].color; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.88)'; ctx.lineWidth = 1.4; ctx.stroke();
    }
  }
  if (rt.goldenT > 0) { ctx.save(); ctx.globalAlpha = 0.10 + 0.05 * Math.sin(performance.now() / 200); ctx.fillStyle = '#ffcc33'; ctx.fillRect(0, 0, CW, CH); ctx.restore(); }
  drawFx();
  drawParts();
  drawMergeMates();
  drawFloats();
  ctx.restore();

  drawBanner();
}

// 靜態背景 (木桌＋格紋桌布＋麵團路徑) 預先畫到離屏畫布，換地圖或縮放時重畫
const CLOTHS = ['#e8848a', '#f0a65a', '#7fb0d8', '#8cc48c', '#b993d6'];
let bgCanvas = null;
function buildBg() {
  if (!map || !CW) return;
  bgCanvas = document.createElement('canvas');
  bgCanvas.width = Math.round(CW * dpr); bgCanvas.height = Math.round(CH * dpr);
  const c = bgCanvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingQuality = 'high';
  const mapImg = spriteOk('map' + (map.idx + 1)) ? SPRITES['map' + (map.idx + 1)] : null;
  // 木桌
  c.fillStyle = '#c4975f'; c.fillRect(0, 0, CW, CH);
  if (mapImg) {
    // Flow 地形背景：cover 鋪滿整個戰場
    const sc = Math.max(CW / mapImg.naturalWidth, CH / mapImg.naturalHeight);
    const w = mapImg.naturalWidth * sc, h = mapImg.naturalHeight * sc;
    c.drawImage(mapImg, (CW - w) / 2, (CH - h) / 2, w, h);
  }
  let seed = 7 + map.idx * 13;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  if (!mapImg) {
  const plank = Math.max(36, cs * 1.35);
  for (let y = 0, i = 0; y < CH; y += plank, i++) {
    c.fillStyle = i % 2 ? '#c99c64' : '#bf915a'; c.fillRect(0, y, CW, plank);
    c.strokeStyle = 'rgba(90,55,25,.35)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, y + 0.5); c.lineTo(CW, y + 0.5); c.stroke();
    c.strokeStyle = 'rgba(120,80,40,.18)'; c.lineWidth = 1;
    for (let k = 0; k < 4; k++) {
      const yy = y + plank * (0.2 + 0.2 * k) + rnd() * 4;
      c.beginPath(); c.moveTo(0, yy);
      for (let x = 0; x <= CW; x += 40) c.lineTo(x, yy + Math.sin(x / 60 + k + i) * 2);
      c.stroke();
    }
  }
  // 格紋桌布 (左上、右下)
  const cloth = CLOTHS[map.idx % CLOTHS.length];
  const drawCloth = (x, y, w, h, rot) => {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.fillStyle = '#fbf3e4'; c.fillRect(-w / 2, -h / 2, w, h);
    const q = 9;
    c.globalAlpha = 0.55; c.fillStyle = cloth;
    for (let yy = -h / 2; yy < h / 2; yy += q * 2) c.fillRect(-w / 2, yy, w, q);
    for (let xx = -w / 2; xx < w / 2; xx += q * 2) c.fillRect(xx, -h / 2, q, h);
    c.globalAlpha = 1; c.restore();
  };
  drawCloth(20, 30, 170, 120, -0.5);
  drawCloth(CW - 10, CH - 20, 190, 130, -0.45);
  } // end !mapImg
  // 麵粉灑落
  c.fillStyle = 'rgba(255,255,255,.35)';
  for (let k = 0; k < 90; k++) { c.beginPath(); c.arc(rnd() * CW, rnd() * CH, rnd() * 1.6 + 0.3, 0, Math.PI * 2); c.fill(); }
  // 擺放格（排除路徑與水/山地形障礙）
  for (let r = 0; r < ROWS; r++) for (let col = 0; col < COLS; col++) {
    if (isPath(col, r)) continue;
    const blk = isBlocked(col, r);
    if (blk) {
      const tk = blk === 'water' ? 'terrain_water' : 'terrain_mountain';
      if (spriteOk(tk)) {
        const img = SPRITES[tk];
        const s = cs * 1.06;
        const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
        const w = ratio >= 1 ? s : s * ratio, h = ratio >= 1 ? s / ratio : s;
        c.drawImage(img, PX(col) + (cs - w) / 2, PY(r) + (cs - h) / 2, w, h);
      } else {
        roundRect(c, PX(col) + 2, PY(r) + 2, cs - 4, cs - 4, cs * 0.2);
        c.fillStyle = blk === 'water' ? 'rgba(95,185,230,.72)' : 'rgba(130,105,82,.78)';
        c.fill();
        c.strokeStyle = blk === 'water' ? '#3a8ab5' : '#5e432e';
        c.lineWidth = 1.5; c.stroke();
      }
      continue;
    }
    roundRect(c, PX(col) + 2, PY(r) + 2, cs - 4, cs - 4, cs * 0.18);
    // 棋盤淡色格，不搶背景
    c.fillStyle = (col + r) % 2 ? 'rgba(255,250,225,.15)' : 'rgba(255,250,225,.06)'; c.fill();
    c.strokeStyle = 'rgba(255,250,235,.2)'; c.lineWidth = 1; c.stroke();
  }
  // 烘焙石磚路線
  c.save();
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.rect(0, 0, CW, CH); c.clip();
  const line = (w, color) => {
    c.beginPath();
    { const a = map.pts[0], b = map.pts[1]; c.moveTo(PX(a.x + Math.sign(a.x - b.x) * 9), PY(a.y + Math.sign(a.y - b.y) * 9)); }   // 入口的路一直接到畫面邊緣
    map.pts.forEach(p => c.lineTo(PX(p.x), PY(p.y)));
    c.strokeStyle = color; c.lineWidth = w; c.stroke();
  };
  // 立體路面：落影 → 路緣 → 路面 → 地圖專屬色的碎石與糖粒
  const PAL = [['#8a5f33', '#f0d9a8', '#e2c388'], ['#8d4a1c', '#f3bd74', '#e19c4c'], ['#4b3f78', '#d6c8f2', '#b7a4e0'], ['#4e7f94', '#e9f6fa', '#bfe0ea'], ['#4a2430', '#c99a86', '#a87262']][map.idx % 5];
  c.save(); c.translate(0, cs * 0.09); line(cs * 1.0, 'rgba(40,22,8,.38)'); c.restore();
  line(cs * 0.96, PAL[0]); line(cs * 0.86, PAL[2]);
  c.save(); c.translate(0, -cs * 0.025); line(cs * 0.76, PAL[1]); c.restore();
  for (let k = 0; k < map.len * 11; k++) {
    const q = pathPoint(rnd() * map.len), dx = (rnd() - 0.5) * 0.66, dy = (rnd() - 0.5) * 0.66, z = cs * (0.018 + rnd() * 0.04);
    ellipse(c, PX(q.x + dx), PY(q.y + dy), z * 1.3, z); c.fillStyle = k % 3 ? PAL[2] : 'rgba(255,255,255,.55)'; c.fill();
  }
  // 行進方向小箭頭
  c.strokeStyle = PAL[0]; c.globalAlpha = 0.34; c.lineWidth = Math.max(2, cs * 0.06);
  for (let q = 0.9; q < map.len - 0.7; q += 1.35) {
    const a = pathPoint(q), b = pathPoint(q + 0.12), g = Math.atan2(b.y - a.y, b.x - a.x);
    c.save(); c.translate(PX(a.x), PY(a.y)); c.rotate(g); c.beginPath(); c.moveTo(-cs * 0.07, -cs * 0.11); c.lineTo(cs * 0.05, 0); c.lineTo(-cs * 0.07, cs * 0.11); c.stroke(); c.restore();
  }
  c.globalAlpha = 1;
  c.restore();
  c.fillStyle = 'rgba(255,255,255,.72)';
  for (let k = 0; k < 40; k++) {
    const p = pathPoint(rnd() * map.len);
    c.beginPath(); c.arc(PX(p.x + (rnd() - 0.5) * 0.7), PY(p.y + (rnd() - 0.5) * 0.7), rnd() * 1.4 + 0.3, 0, Math.PI * 2); c.fill();
  }
  // 四周暗角，讓視線集中在戰場
  { const g = c.createRadialGradient(CW / 2, CH * 0.48, Math.min(CW, CH) * 0.42, CW / 2, CH * 0.48, Math.max(CW, CH) * 0.72);
    g.addColorStop(0, 'rgba(30,14,4,0)'); g.addColorStop(1, 'rgba(30,14,4,.42)'); c.fillStyle = g; c.fillRect(0, 0, CW, CH); }
  // 起點 (果凍傳送攪拌碗)
  const en = map.entry;
  if (spriteOk('portal_start')) {
    const img = SPRITES.portal_start;
    const s = cs * 1.08, ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
    const w = ratio >= 1 ? s : s * ratio, h = ratio >= 1 ? s / ratio : s;
    c.drawImage(img, PX(en.x) - w / 2, PY(en.y) - h / 2, w, h);
  } else {
    c.beginPath(); c.arc(PX(en.x), PY(en.y), cs * 0.38, 0, Math.PI * 2);
    c.fillStyle = 'rgba(165,122,214,.65)'; c.fill();
    c.strokeStyle = '#4a311e'; c.lineWidth = 1.5; c.stroke();
  }
  roundRect(c, PX(en.x) - cs * 0.34, PY(en.y) + cs * 0.24, cs * 0.68, cs * 0.28, 6);
  c.fillStyle = 'rgba(74,49,30,.85)'; c.fill();
  c.fillStyle = '#fff5d6'; c.font = `bold ${Math.round(cs * 0.21)}px system-ui, sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('起點', PX(en.x), PY(en.y) + cs * 0.38);
}

function drawGrid() {
  if (!bgCanvas) buildBg();
  ctx.drawImage(bgCanvas, 0, 0, CW, CH);
}
function drawPath() {
  // 主堡 (烘焙糖霜城堡)
  ctx.save();
  const cx = PX(map.castle.x), cy = PY(map.castle.y);
  if (spriteOk('castle')) {
    const img = castleImg();
    const h = cs * 1.62, w = h * img.naturalWidth / Math.max(1, img.naturalHeight);
    if (S.shield > 0) {   // 有護盾：城堡輪廓發出藍白光，不畫圓圈
      const g = tintSheet(img, 1, 0, '#8fe4ff'), q = 3 + Math.sin(performance.now() / 260); ctx.save(); ctx.globalAlpha = 0.42;
      for (let i = 0; i < 10; i++) ctx.drawImage(g, cx - w / 2 + Math.cos(i * 0.628) * q, cy - h * 0.62 + Math.sin(i * 0.628) * q, w, h);
      ctx.restore();
    }
    ctx.drawImage(img, cx - w / 2, cy - h * 0.62, w, h);
    if (S.shield > 0 && spriteOk('ico_shield')) {
      const z = cs * 0.62, sx = cx - cs * 0.62, sy = cy + cs * 0.1; ctx.drawImage(SPRITES.ico_shield, sx - z * 0.44, sy - z / 2, z * 0.88, z);
      ctx.font = `900 ${Math.round(cs * 0.3)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 3.5; ctx.strokeStyle = '#1d4f7a'; ctx.strokeText(S.shield, sx, sy); ctx.fillStyle = '#fff'; ctx.fillText(S.shield, sx, sy);
    }
  } else {
    ctx.beginPath(); ctx.arc(cx, cy, cs * 0.52, 0, Math.PI * 2);
    ctx.fillStyle = '#fff6d6'; ctx.fill();
    ctx.strokeStyle = S.shield > 0 ? '#6ed7ff' : '#f5b942'; ctx.lineWidth = S.shield > 0 ? 4 : 3; ctx.stroke();
    ctx.font = `${Math.round(cs * 0.6)}px ${EMOJI_FONT}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🏡', cx, cy + cs * 0.02);
  }
  const w = cs * 0.96, h = Math.max(5, cs * 0.13), yy = cy + cs * 0.44;
  roundRect(ctx, cx - w / 2 - 1, yy - 1, w + 2, h + 2, h / 2); ctx.fillStyle = '#4a311e'; ctx.fill();
  roundRect(ctx, cx - w / 2, yy, Math.max(h, w * clamp(S.hp / S.maxHp, 0, 1)), h, h / 2); ctx.fillStyle = '#e63946'; ctx.fill();
  ctx.restore();
}

// 拿起卡牌時的場地提示：貓咪卡＝綠色可放格，強化卡＝可強化的貓咪亮圈，法術卡＝路線發光
// 與地圖方格完全重合的圓角方塊（w×h 格）
function cellTile(c, col, row, w, h) { roundRect(c, PX(col) + 2, PY(row) + 2, cs * w - 4, cs * h - 4, cs * 0.18); }
function drawDropHints() {
  const dr = drag || picked; if (!dr) return;
  const d = dr.kind === 'unit' ? null : CARD[dr.cardId], kind = d ? spellKind(d) : '', a = 0.5 + 0.5 * Math.sin(performance.now() / 180);
  ctx.save();
  if (kind === 'enhance') {
    ctx.fillStyle = 'rgba(28,14,48,.34)'; ctx.fillRect(0, 0, CW, CH);
    for (const u of S.units) if (d.spell !== 'wild' || u.tier < 3) {
cellTile(ctx, u.c, u.r, ...sizeOf(u)); ctx.fillStyle = `rgba(255,150,230,${0.32 + 0.24 * a})`; ctx.fill();
    }
  } else if (kind === 'field') {
    ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath();
    map.pts.forEach((p, i) => i ? ctx.lineTo(PX(p.x), PY(p.y)) : ctx.moveTo(PX(p.x), PY(p.y)));
    ctx.strokeStyle = `rgba(120,215,255,${0.22 + 0.2 * a})`; ctx.lineWidth = cs * 0.86; ctx.stroke();
  } else for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (isPath(c, r) || isBlocked(c, r)) continue;
    if (unitAt(c, r)) continue;
    ctx.fillStyle = `rgba(255,252,214,${0.24 + 0.14 * a})`; cellTile(ctx, c, r, 1, 1); ctx.fill();
  }
  ctx.restore();
}
// 正在拿的貓（場上或卡牌）可以跟誰合體
function mergeMates(dr) {
  if (!dr) return [];
  if (dr.kind === 'unit') return S.units.filter(u => u !== dr.unit && u.id === dr.unit.id && u.tier + dr.unit.tier <= 3);
  const d = CARD[dr.cardId];
  return d.fam === 'spell' ? [] : S.units.filter(u => u.id === d.id && u.tier < 3);
}
// 合體提示：金色光圈＋箭頭標籤，拖場上的貓時再拉一條連線
function drawMergeMates() {
  const dr = drag || picked, mates = mergeMates(dr); if (!mates.length) return;
  const T = performance.now(), a = 0.5 + 0.5 * Math.sin(T / 170), add = dr.kind === 'unit' ? dr.unit.tier : 1;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (spriteOk('ico_sparkle')) for (const u of mates) {
    const x = PX(UX(u)), y = PY(u.r + 0.45);
    for (let i = 0; i < 4; i++) { const q = T / 900 + i * Math.PI / 2, z = cs * (0.17 + 0.07 * Math.sin(T / 150 + i * 2)); ctx.drawImage(SPRITES.ico_sparkle, x + Math.cos(q) * cs * 0.52 - z / 2, y + Math.sin(q) * cs * 0.46 - z / 2, z, z); }
    if (dr.kind === 'unit' && spriteOk('fx_star')) {   // 星星從手上的貓一路飛向可合體的貓
      const x0 = PX(UX(dr.unit)), y0 = PY(UY(dr.unit)), n = Math.max(2, Math.round(Math.hypot(x - x0, y - y0) / (cs * 0.75)));
      for (let i = 0; i < n; i++) { const p = (i / n + T / 1000 / n * 1.6) % 1, z = cs * 0.2, lift = Math.sin(p * Math.PI) * cs * 0.35; ctx.globalAlpha = 0.9 * Math.min(1, Math.sin(p * Math.PI) * 2); ctx.drawImage(SPRITES.fx_star, x0 + (x - x0) * p - z / 2, y0 + (y - y0) * p - lift - z / 2, z, z); }
      ctx.globalAlpha = 1;
    }
  }
  for (const u of mates) {
    const nt = u.tier + add, txt = '合體 ' + TIER_ROMAN[nt], f = Math.max(11, cs * 0.27), h = f + 6, below = u.r === 0;
    ctx.font = `900 ${f}px system-ui, sans-serif`;
    const w = ctx.measureText(txt).width + 14, x = clamp(PX(UX(u)), w / 2 + 3, CW - w / 2 - 3), ty = below ? PY(u.r + 1) + h / 2 + 6 + 3 * a : PY(u.r) - h / 2 - 8 - 3 * a;
    const tip = below ? ty - h / 2 - 6 : ty + h / 2 + 6, bs = below ? ty - h / 2 + 1 : ty + h / 2 - 1, px = PX(UX(u));
    ctx.fillStyle = nt === 3 ? '#ffb400' : '#ffe27a'; ctx.strokeStyle = '#5a2f0a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px - 6, bs); ctx.lineTo(px, tip); ctx.lineTo(px + 6, bs); ctx.closePath(); ctx.fill(); ctx.stroke();
    roundRect(ctx, x - w / 2, ty - h / 2, w, h, h / 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#4a2406'; ctx.fillText(txt, x, ty + 0.5);
  }
  ctx.restore();
}
// 合體後輸出是原本單隻的幾倍
const tierGain = (a, b) => (TIER_MUL[b] * (1 + 0.12 * (b - 1))) / (TIER_MUL[a] * (1 + 0.12 * (a - 1)));
function drawHover() {
  const h = drag.hover;
  const colors = { place: '#5fe07a', move: '#5fe07a', merge: '#ffcc33', magnet: '#7fc7ff', swap: '#7fe9e9', spellUnit: '#ff8de0', spellBoard: '#ffa64d', bad: '#ff5a4a' };
  const col = colors[h.action];
  if (!col || h.action === 'merge') return;
  ctx.save();
  ctx.fillStyle = col + '8c';
  const hz = (h.action === 'place' || h.action === 'move') ? sizeOf({ id: drag.kind === 'unit' ? drag.unit.id : drag.cardId }) : ONE;
  if (h.target) { const tz = sizeOf(h.target); cellTile(ctx, h.target.c, h.target.r, tz[0], tz[1]); } else cellTile(ctx, h.c, h.r, hz[0], hz[1]);
  ctx.fill();
  if (h.action === 'spellBoard' && drag.cardId === 'frosttrap') {
    ctx.beginPath(); ctx.arc(PX(UX(h)), PY(UY(h)), 1.9 * cs, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(120,220,255,.3)'; ctx.fill();
  }
  ctx.restore();
  // 放置/移動時預覽射程
  if (h.action === 'place' || h.action === 'move') {
    const u = drag.kind === 'unit' ? drag.unit : Object.assign(blankUnitRuntime(), { id: drag.cardId });
    const st = unitStats(u);
    ctx.save();
    ctx.beginPath(); ctx.arc(PX(h.c + sizeOf(u)[0] / 2), PY(h.r + sizeOf(u)[1] / 2), st.range * cs, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,250,215,.22)'; ctx.fill();
    ctx.restore();
  }
}
function drawFx() {
  for (const f of rt.fx) {
    const k = f.t / f.T;
    ctx.save();
    if (drawFx2(f, k)) { ctx.restore(); continue; }
    if (f.type === 'boom') {
      ctx.globalAlpha = k * 0.8;
      const g = ctx.createRadialGradient(PX(f.x), PY(f.y), 0, PX(f.x), PY(f.y), f.r * cs * (1.1 - k * 0.3));
      g.addColorStop(0, '#fff3c0'); g.addColorStop(0.4, f.color); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(PX(f.x), PY(f.y), f.r * cs, 0, Math.PI * 2); ctx.fill();
    } else if (f.type === 'ring' || f.type === 'pop') {
      const rr = f.type === 'pop' ? f.r * (1.6 - k * 0.6) : f.r + (f.max - f.r) * (1 - k);
      ctx.globalAlpha = k;
      sparkBurst(PX(f.x), PY(f.y), rr * cs, f.color, k);
    } else if (f.type === 'bolt') {
      // 雙層分岔發光閃電
      const pts = [{ x: PX(f.x1), y: PY(f.y1) }];
      const n = 5;
      for (let i = 1; i < n; i++) {
        const t = i / n;
        pts.push({ x: PX(f.x1 + (f.x2 - f.x1) * t) + rand(-6, 6), y: PY(f.y1 + (f.y2 - f.y1) * t) + rand(-6, 6) });
      }
      pts.push({ x: PX(f.x2), y: PY(f.y2) });
      ctx.globalAlpha = k;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
      for (const [w, col] of [[15, 'rgba(110,200,255,.16)'], [10, 'rgba(110,200,255,.3)'], [5, '#6ec8ff'], [2, '#fff']]) { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); }
    } else if (f.type === 't3burst') {
      // 三階金牌進化爆卡＋黃金光柱特效
      const age = f.T - f.t;
      const cx = PX(f.x), cy = PY(f.y);
      ctx.globalAlpha = Math.min(1, k * 1.4) * 0.55;
      const grad = ctx.createLinearGradient(cx, cy - cs * 3.5, cx, cy + cs * 0.4);
      grad.addColorStop(0, 'rgba(255,240,140,0)'); grad.addColorStop(0.5, 'rgba(255,220,90,.85)'); grad.addColorStop(1, 'rgba(255,195,50,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - cs * 0.75 * k, cy - cs * 3.5, cs * 1.5 * k, cs * 3.9);
      // 飛散金星粒子
      ctx.globalAlpha = Math.min(1, k * 1.5);
      for (const p of f.parts) {
        const px = PX(p.x + p.vx * age), py = PY(p.y + p.vy * age + 2.4 * age * age);
        ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.arc(px, py, p.sz * Math.max(0.3, k), 0, Math.PI * 2); ctx.fill();
      }
      // 弧線彈出的 3 張發光金卡
      for (const card of f.cards) {
        const cx2 = PX(card.x + card.vx * Math.min(0.65, age));
        const cy2 = PY(card.y + card.vy * age * 0.65 + 2.6 * age * age);
        ctx.save();
        ctx.translate(cx2, cy2);
        ctx.rotate(card.vx * age * 1.1);
        roundRect(ctx, -12, -16, 24, 32, 5);
        ctx.fillStyle = '#fff3b0'; ctx.fill();
        ctx.strokeStyle = '#d98c00'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#e09600'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('★', 0, 1);
        ctx.restore();
      }
    } else if (f.type === 'part') {
      // 全場大招後續飛散／天降小元素動畫（流星火球、烈焰柱、冰矛、雪晶、金羽、電齒輪、星瓣）
      if (f.t <= f.T && spriteOk(f.key)) {
        const age = Math.max(0, f.T - f.t);
        const k2 = clamp(f.t / f.T, 0, 1);
        const px = PX(f.x + (f.vx || 0) * age);
        const py = PY(f.y + (f.vy || 0) * age);
        const sz = cs * (f.size || 1.0);
        ctx.save();
        ctx.globalAlpha = Math.min(1, k2 * 1.6);
        ctx.translate(px, py);
        if (f.spin) ctx.rotate(f.spin * age);
        ctx.drawImage(SPRITES[f.key], -sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      }
    } else if (f.type === 'vfx') {
      // Google Flow 單張高質感戰鬥特效（火/冰/電/毒近戰刀光、爆炸、凍結、召喚陣、防護罩）
      if (spriteOk(f.key)) {
        const img = SPRITES[f.key];
        const pop = 0.75 + 0.4 * (1 - k);
        const sz = cs * (f.size || 1.0) * pop;
        ctx.save();
        ctx.globalAlpha = Math.min(1, k * 1.45);
        ctx.translate(PX(f.x), PY(f.y));
        if (f.angle) ctx.rotate(f.angle);
        if (f.spin) ctx.rotate((f.T - f.t) * f.spin);
        const asp = /^(proj_note|fx_)/.test(f.key) ? img.naturalHeight / img.naturalWidth : 1;
        ctx.drawImage(img, -sz / 2, -sz * asp / 2, sz, sz * asp);
        ctx.restore();
      }
    } else if (f.type === 'anim') {
      // 通用多幀動畫精靈渲染（揮劍劍氣 / 拉弓 / 召喚法陣 / 怪物啃咬 / 召喚物交鋒）
      const p = clamp(1 - f.t / f.T, 0, 0.999);
      const idx = Math.floor(p * f.frames);
      const key = f.prefix + idx;
      if (spriteOk(key)) {
        const img = SPRITES[key];
        const sz = cs * (f.size || 1.0);
        ctx.save();
        ctx.translate(PX(f.x), PY(f.y));
        if (f.angle) ctx.rotate(f.angle);
        ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      }
    } else if (f.type === 'slash') {
      // 近戰揮劍／重擊弧形刀光特效
      ctx.save();
      ctx.translate(PX(f.x), PY(f.y));
      ctx.rotate(f.angle || 0);
      ctx.globalAlpha = k;
      const rad = cs * (f.tier === 3 ? 0.62 : 0.46);
      ctx.strokeStyle = f.tier === 3 ? '#ffe066' : (f.color || '#fff2c2');
      ctx.lineWidth = (f.tier === 3 ? 8 : 5) * k; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, rad, -1.1 + (1 - k) * 0.4, 1.1 - (1 - k) * 0.15); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5 * k;
      ctx.beginPath(); ctx.arc(0, 0, rad * 0.94, -0.95, 0.95); ctx.stroke();
      ctx.restore();
    } else if (f.type === 'beam') {
      ctx.globalAlpha = k;
      ctx.strokeStyle = f.color; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(PX(f.x1), PY(f.y1)); ctx.lineTo(PX(f.x2), PY(f.y2)); ctx.stroke();
    } else if (f.type === 'flash') {
      ctx.save(); ctx.globalAlpha = 0.55 * f.t / f.T; ctx.fillStyle = f.color; ctx.fillRect(0, 0, CW, CH); ctx.restore();
    } else if (f.type === 'golden') {
      ctx.globalAlpha = k * 0.45;
      ctx.fillStyle = '#ffd36b'; ctx.fillRect(0, 0, CW, CH);
    } else if (f.type === 'snow') {
      ctx.globalAlpha = Math.min(1, k * 1.5) * 0.5;
      ctx.fillStyle = '#bfe8ff';
      ctx.fillRect(0, 0, CW, CH);
      ctx.globalAlpha = k;
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 40; i++) {
        const x = (i * 97.3 + (1 - k) * 60) % (cs * COLS), y = (i * 53.7 + (1 - k) * cs * 6) % (cs * ROWS);
        ctx.beginPath(); ctx.arc(PX(0) + x, PY(0) + y, 2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }
}
// =====================================================================
// 粒子與施法特效
// =====================================================================
// 攻擊精靈表：4 格（Flow 圖）或更多格都支援；4 格圖用「蓄力長、出手快、收招柔」的節奏並交疊補間
const sheetFrames = img => Math.max(1, Math.round(img.naturalWidth / Math.max(1, img.naturalHeight)));
const SHEET4 = [[0, 0], [0.07, 1], [0.34, 2], [0.64, 3], [0.9, 0]];
const SHEET6 = [[0, 0], [0.05, 1], [0.2, 2], [0.37, 3], [0.62, 4], [0.86, 5]];
function drawSheet(c, img, nf, p, x, y, w, h) {
  const fw = img.naturalWidth / nf, fh = img.naturalHeight;
  const put = f => c.drawImage(img, f * fw, 0, fw, fh, x, y, w, h);
  p = clamp(p, 0, 0.999);
  const T = nf === 4 ? SHEET4 : nf === 6 ? SHEET6 : null;
  if (!T) { put(Math.floor(p * nf)); return; }
  let i = 0; while (i < T.length - 1 && p >= T[i + 1][0]) i++;
  put(T[i][1]);
}
const Perf = { ms: 16, cap: 420, dprCap: 2.5, slow: 0 };
const glowCache = {};
function glowImg(col) {
  if (glowCache[col]) return glowCache[col];
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g2 = cv.getContext('2d'), g = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff'); g.addColorStop(0.14, col); g.addColorStop(0.3, col + 'b0'); g.addColorStop(1, col + '00');
  g2.fillStyle = g; g2.fillRect(0, 0, 64, 64);
  return (glowCache[col] = cv);
}
const hex6 = c => c.length === 4 ? '#' + [...c.slice(1)].map(x => x + x).join('') : c;
function addPart(o) {
  o.col = hex6(o.col);
  if (rt.parts.length >= Perf.cap) return;
  o.T = o.t; rt.parts.push(o);
}
function burst(x, y, n, o = {}) {
  const cols = (o.colors || ['#ffe08a']).map(hex6);
  if (Perf.cap < 300) n = Math.ceil(n / 2);
  for (let i = 0; i < n; i++) {
    const a = o.dir != null ? o.dir + rand(-(o.spread || 0.5), o.spread || 0.5) : rand(0, Math.PI * 2), v = (o.sp || 2.5) * rand(0.35, 1);
    addPart({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), g: o.g || 0, drag: o.drag == null ? 2.4 : o.drag, size: (o.size || 0.2) * rand(0.6, 1.25), col: pick(cols), t: (o.life || 0.55) * rand(0.6, 1.2), solid: o.solid, star: o.star, spin: rand(-5, 5) });
  }
}
function updateParts(dt) {
  for (const p of rt.parts) {
    p.t -= dt; if (p.wait > 0) { p.wait -= dt; p.t += dt; continue; }
    p.vy += (p.g || 0) * dt; const k = Math.max(0, 1 - (p.drag || 0) * dt); p.vx *= k; p.vy *= k;
    if (p.swirl) { const dx = p.x - p.cx, dy = p.y - p.cy; p.vx += -dy * p.swirl * dt - dx * 1.4 * dt; p.vy += dx * p.swirl * dt - dy * 1.4 * dt; }
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  rt.parts = rt.parts.filter(p => p.t > 0);
  ambient(dt);
}
// 各地圖的環境氣氛：花粉／熱沙／星塵／奶泡／火星
const AMB = [['#fff6b8', '#c9f59a'], ['#ffd08a', '#ffe9c0'], ['#cfc0ff', '#fff3b0'], ['#ffffff', '#ffe3ee'], ['#ff8a4a', '#ffc46b']];
let ambT = 0;
function ambient(dt) {
  if (Perf.cap < 300) return;
  ambT -= dt; if (ambT > 0) return; ambT = 0.22;
  const i = map.idx, up = i === 4 || i === 3;
  addPart({ x: rand(-0.3, COLS + 0.3), y: up ? rand(3, ROWS) : rand(0, ROWS), vx: i === 1 ? rand(0.4, 0.9) : rand(-0.15, 0.25), vy: up ? rand(-0.7, -0.3) : rand(-0.08, 0.2), size: rand(0.08, 0.2), col: pick(AMB[i]), t: rand(2.2, 4), drag: 0, amb: true, star: i === 2 && Math.random() < 0.4, spin: 0.6 });
}
function starPath(r) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * 0.26 : r; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath(); }
function drawParts() {
  ctx.save();
  for (const pass of [0, 1]) {
    // 深色地圖用加亮混色；淺色地圖用一般混色，避免過曝
    ctx.globalCompositeOperation = pass && map.idx === 4 ? 'lighter' : 'source-over';
    for (const p of rt.parts) {
      if (p.wait > 0 || !!p.solid === !!pass) continue;
      const k = p.t / p.T, a = p.amb ? Math.sin(k * Math.PI) * 0.7 : Math.min(1, k * 1.8), z = p.size * cs * (p.amb ? 1 : 0.45 + 0.55 * k);
      ctx.globalAlpha = a;
      const X = PX(p.x), Y = PY(p.y);
      if (p.solid) { ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(X, Y, z * 0.5, 0, Math.PI * 2); ctx.fill(); }
      else {
        ctx.drawImage(glowImg(p.col), X - z, Y - z, z * 2, z * 2);
        if (p.star) { ctx.save(); ctx.translate(X, Y); ctx.rotate(p.spin * (p.T - p.t)); ctx.fillStyle = '#fff'; starPath(z * 0.9); ctx.fill(); ctx.restore(); }
      }
    }
  }
  ctx.restore();
}
const TRAIL = { ember: '#ff8a3a', lava: '#ff6a2a', dragon: '#ff7a3a', baguette: '#ffb347', icicle: '#8fe8ff', snowball: '#c9f4ff', spark: '#8fc8ff', magnet: '#8fe0ff', shuriken: '#b9f07a', koban: '#ffe07a', gearclock: '#d0b0ff', cream: '#ffd0e4', milk: '#e8f4ff' };
function trailFx(p, dt) {
  const col = TRAIL[p.proj]; if (!col && p.tier < 3) return;
  p.tr = (p.tr || 0) - dt; if (p.tr > 0) return; p.tr = 0.028;
  addPart({ x: p.x, y: p.y, vx: rand(-0.4, 0.4), vy: rand(-0.4, 0.4), size: p.tier === 3 ? 0.26 : 0.16, col: p.tier === 3 ? '#ffd75a' : col, t: 0.28, drag: 1 });
}
// 旋轉魔法陣
// 柔光＋往外散開的星芒（取代原本的圓圈線條）
function sparkBurst(x, y, r, col, k, n = 7, rot = 0) {
  const g = glowImg(col), a = ctx.globalAlpha; ctx.globalAlpha = a * 0.5 * k; ctx.drawImage(g, x - r * 1.15, y - r * 1.15, r * 2.3, r * 2.3);
  ctx.globalAlpha = a; ctx.fillStyle = col;
  const z = Math.max(1.5, r * 0.16 * (0.35 + 0.65 * k));
  for (let i = 0; i < n; i++) { const q = rot + i * Math.PI * 2 / n + 0.4, X = x + Math.cos(q) * r * 0.9, Y = y + Math.sin(q) * r * 0.9; ctx.beginPath(); ctx.moveTo(X, Y - z); ctx.quadraticCurveTo(X, Y, X + z, Y); ctx.quadraticCurveTo(X, Y, X, Y + z); ctx.quadraticCurveTo(X, Y, X - z, Y); ctx.quadraticCurveTo(X, Y, X, Y - z); ctx.fill(); }
}
function drawRune(x, y, r, col, rot, clock) {
  ctx.save(); sparkBurst(x, y, r, col, 1, 9, rot * 0.5);
  if (clock && spriteOk('gearclock')) { const z = r * 0.9; ctx.translate(x, y); ctx.rotate(rot * 0.4); ctx.drawImage(SPRITES.gearclock, -z / 2, -z / 2, z, z); }
  ctx.restore();
}
const RAINBOW = ['#ff7f9c', '#ffb35c', '#fff07a', '#8ff09a', '#7fd0ff', '#bb9cff'];
function drawFx2(f, k) {
  const age = f.T - f.t;
  if (f.type === 'rune') {
    const g = 1 - Math.pow(1 - Math.min(1, age / 0.28), 3);
    ctx.globalAlpha = Math.min(0.9, k * 2.2);
    drawRune(PX(f.x), PY(f.y), f.r * cs * g, f.color, age * 2.4, f.clock); return true;
  }
  if (f.type === 'pillar') { // 光柱
    const w = f.w * cs * Math.sin(Math.min(1, k * 1.3) * Math.PI / 2), X = PX(f.x), Y = PY(f.y), g = ctx.createLinearGradient(X - w, 0, X + w, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.3, f.color); g.addColorStop(0.5, '#fff'); g.addColorStop(0.7, f.color); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = Math.min(0.62, k * 1.1); ctx.fillStyle = g; ctx.fillRect(X - w, -20, w * 2, Y + 20); return true;
  }
  if (f.type === 'wave') { // 衝擊波
    if (age < 0) return true;
    const g = 1 - Math.pow(1 - age / f.T, 3), r = f.r * cs * g;
    ctx.globalAlpha = Math.min(1, k * 1.2); sparkBurst(PX(f.x), PY(f.y), r, hex6(f.color), k, 10); return true;
  }
  if (f.type === 'scorch') { // 地面焦痕
    ctx.globalAlpha = Math.min(1, k * 1.5) * 0.42; const r = f.r * cs, g = ctx.createRadialGradient(PX(f.x), PY(f.y), 0, PX(f.x), PY(f.y), r);
    g.addColorStop(0, '#3a1a0a'); g.addColorStop(0.6, 'rgba(70,30,12,.7)'); g.addColorStop(1, 'rgba(70,30,12,0)'); ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(PX(f.x), PY(f.y), r, r * 0.7, 0, 0, Math.PI * 2); ctx.fill(); return true;
  }
  if (f.type === 'tint') { ctx.globalAlpha = Math.sin(k * Math.PI) * (f.a || 0.3); ctx.fillStyle = f.color; ctx.fillRect(0, 0, CW, CH); return true; }
  if (f.type === 'crystal') { // 冰晶從地面竄出
    if (age < 0) return true;
    const g = Math.min(1, age / 0.14), X = PX(f.x), Y = PY(f.y) + cs * 0.28; ctx.globalAlpha = Math.min(1, k * 2.4);
    for (const [dx, h, a] of [[-0.24, 0.5, -0.32], [0.24, 0.55, 0.32], [0, 0.88, 0]]) {
      const H = h * cs * g * f.r, W = cs * 0.13 * f.r; ctx.save(); ctx.translate(X + dx * cs * f.r, Y); ctx.rotate(a);
      const gr = ctx.createLinearGradient(-W, 0, W, 0); gr.addColorStop(0, '#dff8ff'); gr.addColorStop(0.5, '#8fdcff'); gr.addColorStop(1, '#4fa8e0');
      ctx.fillStyle = gr; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-W, 0); ctx.lineTo(-W * 0.8, -H * 0.7); ctx.lineTo(0, -H); ctx.lineTo(W * 0.8, -H * 0.7); ctx.lineTo(W, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    } return true;
  }
  if (f.type === 'rainbow') {
    ctx.globalAlpha = Math.min(0.95, k * 1.8); ctx.lineCap = 'round';
    const X1 = PX(f.x1), Y1 = PY(f.y1), X2 = PX(f.x2), Y2 = PY(f.y2), L = Math.hypot(X2 - X1, Y2 - Y1) || 1, nx = -(Y2 - Y1) / L, ny = (X2 - X1) / L, w = f.w * cs * (0.5 + 0.5 * k) / 6, e = Math.min(1, age / 0.1);
    RAINBOW.forEach((c, i) => { const o = (i - 2.5) * w; ctx.strokeStyle = c; ctx.lineWidth = w * 1.5; ctx.beginPath(); ctx.moveTo(X1 + nx * o * 0.3, Y1 + ny * o * 0.3); ctx.lineTo(X1 + (X2 - X1) * e + nx * o, Y1 + (Y2 - Y1) * e + ny * o); ctx.stroke(); });
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(X1, Y1); ctx.lineTo(X1 + (X2 - X1) * e, Y1 + (Y2 - Y1) * e); ctx.stroke(); return true;
  }
  if (f.type === 'cloud') {
    ctx.globalAlpha = k * 0.5; const g = 0.5 + 0.5 * (1 - k); ctx.fillStyle = f.color;
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + age; ctx.beginPath(); ctx.arc(PX(f.x + Math.cos(a) * f.r * g * 0.6), PY(f.y + Math.sin(a) * f.r * g * 0.45), cs * 0.42 * g, 0, Math.PI * 2); ctx.fill(); } return true;
  }
  if (f.type === 'corpse') { // 倒下：壓扁、淡出
    const e = f.e, key = spriteOk(e.look.sprite) ? e.look.sprite : null; if (!key) return true;
    const img = SPRITES[key], h = e.size * cs * 1.05 * (0.25 + 0.75 * k), w = e.size * cs * 1.05 * (1.5 - 0.5 * k) * img.naturalWidth / img.naturalHeight;
    ctx.globalAlpha = k; ctx.drawImage(img, PX(f.x) - w / 2, PY(f.y) + e.size * cs * 0.42 - h, w, h); return true;
  }
  return false;
}
// 五種大招的演出
function skillFx(fam, alive) {
  const cx = COLS / 2, cy = ROWS / 2, kx = map.castle.x, ky = map.castle.y, push = o => { o.T = o.T || o.t; rt.fx.push(o); };
  if (fam === 'fire') {
    const b = alive.slice().sort((p, q) => alive.filter(o => Math.hypot(o.x - q.x, o.y - q.y) < 1.6).length - alive.filter(o => Math.hypot(o.x - p.x, o.y - p.y) < 1.6).length)[0];
    if (!b) return;
    push({ type: 'tint', color: '#ff5a1a', a: 0.26, t: 0.9 }); push({ type: 'rune', x: b.x, y: b.y, r: 2.3, color: '#ff9a3a', t: 1.3 });
    push({ type: 'scorch', x: b.x, y: b.y, r: 1.9, t: 3 }); push({ type: 'pillar', x: b.x, y: b.y, w: 0.9, color: '#ff9a3a', t: 0.55 });
    for (const [i, r] of [[0, 2.6], [1, 3.6]]) push({ type: 'wave', x: b.x, y: b.y, r, color: i ? '#ff6a2a' : '#ffd36b', t: 0.6 + i * 0.15 + i * 0.12, T: 0.6 + i * 0.15 });
    burst(b.x, b.y, 70, { colors: ['#ff6a2a', '#ffb347', '#ffe58a'], sp: 6, size: 0.34, life: 0.9, up: 1.2, g: 3 });
    for (let i = 0; i < 34; i++) addPart({ x: b.x + rand(-1.8, 1.8), y: b.y + rand(-0.6, 0.8), vx: rand(-0.3, 0.3), vy: rand(-2.6, -1), size: rand(0.1, 0.24), col: pick(['#ff8a3a', '#ffd36b']), t: rand(0.9, 1.8), wait: rand(0, 0.7), drag: 0.4 });
  } else if (fam === 'frost') {
    push({ type: 'tint', color: '#7fd0ff', a: 0.3, t: 1.7 }); push({ type: 'rune', x: cx, y: cy, r: 3.7, color: '#4fb8ea', t: 1.9 });
    for (const e of alive) push({ type: 'crystal', x: e.x, y: e.y, r: Math.min(1.5, 0.75 + e.size * 0.5), t: 1.3 + rand(0, 0.25), T: 1.3 });
    push({ type: 'wave', x: cx, y: cy, r: 6.5, color: '#7fd4f5', t: 0.95 });
    for (let i = 0; i < 95; i++) { const a = rand(0, 6.28), r = rand(1, 5); addPart({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, cx, cy, swirl: 3.2, vx: -Math.sin(a) * 3.5, vy: Math.cos(a) * 3.5, size: rand(0.1, 0.28), col: pick(['#8fdcff', '#5fc4f5', '#e8faff']), t: rand(0.9, 1.8), wait: rand(0, 0.3), drag: 0.2, star: Math.random() < 0.25, spin: 3 }); }
  } else if (fam === 'summon') {
    push({ type: 'rune', x: kx, y: ky, r: 2.2, color: '#5fc25a', t: 1.6 }); push({ type: 'pillar', x: kx, y: ky, w: 0.8, color: '#c8f57a', t: 1 });
    push({ type: 'wave', x: kx, y: ky, r: 2.8, color: '#c8ff9a', t: 0.8 });
    for (let i = 0; i < 60; i++) { const a = rand(0, 6.28), r = rand(0.6, 1.9); addPart({ x: kx + Math.cos(a) * r, y: ky + Math.sin(a) * r * 0.6, vx: 0, vy: rand(-3.2, -1.2), size: rand(0.12, 0.28), col: pick(['#c8ff9a', '#ffe58a', '#fff']), t: rand(0.7, 1.4), wait: rand(0, 0.6), drag: 0.3, star: i % 3 === 0, spin: 3 }); }
  } else if (fam === 'mech') {
    push({ type: 'tint', color: '#5ac8ff', a: 0.18, t: 0.8 });
    const us = S.units.slice().sort((a, b) => a.c + a.r - b.c - b.r);
    us.forEach((u, i) => {
      const x = UX(u), y = UY(u); push({ type: 'rune', x, y: y + 0.25, r: 0.75, color: '#38b4e8', t: 1.2 });
      if (i) push({ type: 'bolt', x1: UX(us[i - 1]), y1: us[i - 1].r + 0.4, x2: x, y2: y - 0.1, t: 0.5 });
      burst(x, y, 9, { colors: ['#8fe8ff', '#fff'], sp: 3, up: 1.5, g: 5, size: 0.16 });
    });
  } else if (fam === 'aura') {
    push({ type: 'tint', color: '#ffd36b', a: 0.26, t: 1.1 }); push({ type: 'rune', x: cx, y: cy, r: 3.4, color: '#f0a828', t: 1.6 });
    for (const i of [0, 1, 2]) push({ type: 'wave', x: cx, y: cy, r: 3 + i * 1.8, color: '#ffd36b', t: 0.75 + i * 0.32, T: 0.75 });
    for (const u of S.units) { push({ type: 'pillar', x: UX(u), y: u.r + 0.8, w: 0.3, color: '#ffcf4a', t: 0.95 }); burst(UX(u), u.r + 0.4, 8, { colors: ['#ffe58a', '#fff'], sp: 1.6, up: 2.2, star: true, life: 0.9 }); }
  }
}

function drawFloats() {
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const f of rt.floats) {
    ctx.globalAlpha = Math.min(1, f.t / f.T * 1.6);
    const pop = 1 + (f.word ? 0.2 : 0.55) * Math.max(0, (f.t / f.T - 0.82) / 0.18);
    ctx.font = `900 ${(f.size * pop).toFixed(1)}px system-ui, sans-serif, ${EMOJI_FONT}`;
    ctx.lineWidth = f.word ? 2.6 : 4; ctx.lineJoin = 'round'; ctx.strokeStyle = f.color === '#e63946' ? '#fff6d6' : '#4a311e';
    let fx = PX(f.x); if (f.word) { const w = ctx.measureText(f.text).width / 2 + 5; fx = clamp(fx, w, Math.max(w, CW - w)); }   // 不超出畫面
    if (f.crit) {   // 暴擊：紅色爆炸星芒＋金色大字
      const w = ctx.measureText(f.text).width / 2 + 8, X = PX(f.x), Y = PY(f.y) + 1, n = 12, h = f.size * 0.95 * pop;
      ctx.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2 - Math.PI / 2, k = i % 2 ? 0.8 : 1.22; ctx.lineTo(X + Math.cos(a) * w * k, Y + Math.sin(a) * h * k); } ctx.closePath();
      ctx.fillStyle = '#d8301c'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff3c4'; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = '#5a1206';
    }
    ctx.strokeText(f.text, fx, PY(f.y));
    ctx.fillStyle = f.crit ? '#ffe45c' : f.color; ctx.fillText(f.text, fx, PY(f.y));
  }
  ctx.restore();
}
function drawBanner() {
  ctx.save();
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.font = '900 13px system-ui, sans-serif';
  const buffs = [];
  if (rt.overT > 0) buffs.push(`⚙️過載 ${rt.overT.toFixed(1)}s`);
  if (rt.rallyT > 0) buffs.push(`📯戰吼 ${rt.rallyT.toFixed(1)}s`);
  if (buffs.length) {
    const t = buffs.join('  '), bw = ctx.measureText(t).width + 12;
    roundRect(ctx, (CW - bw) / 2, 46, bw, 20, 9); ctx.fillStyle = 'rgba(214,120,0,.95)'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(t, (CW - bw) / 2 + 6, 49);
  }
  if (S.phase === 'prep' && !drag && !picked && !selected && oy > 112) {
    const w = waveIn();
    const txt = w === 5 ? '下一波：⚠️ 菁英布丁王' : w === WAVES_PER_STAGE ? '下一波：☠️ 魔王蛋糕' : `佈置階段 — 第 ${S.wave} 波`;
    const lm = localWave(w);
    const sub = lm.length ? '出沒：' + lm.map(m => m.name).join('・') : '拖曳卡牌到桌上・同名重疊可合體';
    const bw = Math.min(CW - 150, 244), top = oy > 112, bx = top ? 78 : map.castle.x > COLS / 2 ? 8 : CW - bw - 60, by = top ? 73 : CH - 45;   // 不擋城堡
    roundRect(ctx, bx, by, bw, 42, 13);
    ctx.fillStyle = 'rgba(255,248,224,.94)'; ctx.fill();
    ctx.strokeStyle = '#7d5429'; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#4a311e'; ctx.font = '900 14.5px system-ui, sans-serif';
    ctx.fillText(txt, bx + bw / 2, by + 5);
    ctx.fillStyle = '#6b4520'; ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(sub, bx + bw / 2, by + 24, bw - 12);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------
// 外觀繪製 (日後可替換為 PNG 精靈圖)
// ---------------------------------------------------------------------
// 精靈圖：放在 assets/units/<卡牌id>.png 與 assets/enemies/<名稱>.png (透明背景 PNG)
// 檔案存在就自動使用，不存在則以 Emoji / 程式繪製代替。
const SPRITE_FILES = {
  units: ['archer', 'pyro', 'drummer', 'banner', 'treant', 'golddough'],
  keepers: ['keeper_boss', 'keeper_pastry', 'keeper_cashier', 'keeper_astro', 'keeper_apprentice'],
  ui: ['oven', 'sugar', 'castle', 'portal_start', 'terrain_water', 'terrain_mountain',
       'skill_fire', 'skill_frost', 'skill_summon', 'skill_mech', 'skill_aura',
       'spell_potion', 'spell_sugarshield', 'spell_wallshield', 'spell_frosttrap', 'spell_haste',
       'spell_movebag', 'spell_whiskreset', 'spell_carameltape', 'spell_roulette', 'spell_doubleferment',
       'ico_coin', 'ico_shield', 'ico_store', 'ico_crown', 'lobby_book', 'lobby_map', 'em_bolt', 'em_boss', 'em_bow', 'em_box', 'em_broken', 'em_camera', 'em_cat', 'em_check', 'em_chili', 'em_heart', 'em_lock', 'em_melee', 'em_menu', 'em_moon', 'em_mug', 'em_note', 'em_paw', 'em_sprout', 'em_tent', 'em_tornado', 'em_warn', 'boon_spice', 'boon_tip', 'boon_scope', 'boon_clover', 'boon_coupon', 'boon_gift', 'lobby_oven', 'lobby_potion',
       'btn_reroll', 'btn_upgrade', 'btn_freeze', 'btn_start', 'prop_book',
       'btn_bg_wood', 'btn_bg_gold', 'btn_bg_ice', 'btn_bg_start',
       'fx_sword_0', 'fx_sword_1', 'fx_sword_2', 'fx_sword_3',
       'fx_bow_0', 'fx_bow_1', 'fx_bow_2', 'fx_bow_3',
       'fx_summon_0', 'fx_summon_1', 'fx_summon_2', 'fx_summon_3',
       'fx_bite_0', 'fx_bite_1', 'fx_bite_2',
       'fx_clash_0', 'fx_clash_1', 'fx_clash_2',
       'vfx_slash', 'vfx_arrow', 'vfx_fire', 'vfx_ice', 'vfx_shock', 'vfx_poison', 'vfx_summon', 'vfx_shield', 'fx_iceblock', 'fx_frostslow', 'fx_flake', 'fx_star', 'fx_spore', 'fx_mush1', 'fx_mush3', 'fx_spores', 'fx_hypno', 'fx_vortex', 'fx_kaboom',
       'vfx_ice_arrow', 'vfx_fireball', 'vfx_elec_bolt', 'vfx_poison_hit', 'vfx_slash_fire', 'vfx_slash_elec', 'vfx_slash_frost', 'vfx_slash_poison',
       'ico_home', 'ico_music', 'ico_sound', 'ico_reset', 'ico_shop', 'ico_star', 'ico_play', 'ico_book',
       'ico_share', 'ico_pin', 'ico_trophy',
       'ult_fire', 'ult_frost', 'ult_summon', 'ult_mech', 'ult_aura',
       'ult_vfx_meteor', 'ult_vfx_blizzard', 'ult_vfx_sunburst',
       'el_meteor', 'el_flame_pillar', 'el_icicle_shard', 'el_snow_flurry',
       'el_feather_gold', 'el_gear_spark', 'el_bolt_strike', 'el_star_petal',
       'ring_atk', 'ring_spd', 'badge_tier1', 'badge_tier2', 'badge_tier3', 'ico_stun', 'ico_ice', 'ico_sparkle', 'ico_heal', 'ico_split'],
  tiers: CARDS.map(c => c.id),   // 全部 27 隻貓咪皆有 _1/_2/_3 三階段外觀與 _atk 4幀攻擊動畫
  projs: ['muffin', 'ember', 'baguette', 'lava', 'dragon', 'cream', 'croissant', 'milk',
          'brownie', 'icicle', 'snowball', 'waffle', 'magnet', 'cookie', 'dagger', 'spark', 'shuriken', 'hook', 'koban', 'gearclock', 'rainbow', 'mushy', 'swirl', 'vortex', 'pepper', 'note', 'pinball', 'cheese', 'mortar'],
  maps: 5,
  enemies: ['chili', 'glutton', 'bookmark', 'prank', 'frostking', 'slime_red', 'slime_blue', 'slime_yellow', 'slime_purple', 'slime_green', 'slime_brown', 'pudding', 'cake_boss', 'gingerbread', 'smasher', 'freezer', 'ally_knight', 'ally_angel', 'gingerbread_3', 'ally_knight_3',
    'shroom', 'bee', 'beetle', 'waffle', 'ghostbook', 'starling', 'boba', 'pearl', 'penguin', 'candle', 'choco',
    'balloon', 'mirrorshield', 'donutmag', 'hourglass', 'macaron_red', 'macaron_blue'],
};
const SPRITES = {};
// 逐張精靈表校正倍率：確保貓咪、怪物與召喚物攻擊時本體大小與待機完全一致，不因揮擊特效而縮小
// 有走路動畫的敵人
const WALKERS = new Set(['chili','glutton','bookmark','prank','frostking','shroom','bee','beetle','waffle','ghostbook','starling','boba','pearl','penguin','candle','choco']);
const ATK_FIT = {tiramisu_atk:1.105,cheese_atk:1.132,pinball_atk:1.086,carpet_atk:1.077,mirror_atk:1.125,mortar_atk:1.054,tiramisu_2_atk:1.07,cheese_2_atk:1.124,pinball_2_atk:1.101,carpet_2_atk:1.174,mirror_2_atk:1.087,mortar_2_atk:1.125,tiramisu_3_atk:1.105,cheese_3_atk:1.183,pinball_3_atk:1.05,carpet_3_atk:1.206,mirror_3_atk:1.137,mortar_3_atk:1.252,balloon_atk:1.05,mirrorshield_atk:1.336,donutmag_atk:1.314,hourglass_atk:1.074,macaron_red_atk:1.12,macaron_blue_atk:1.169,hypno_atk:1.629,hypno_2_atk:1.456,hypno_3_atk:1.405,maestro_atk:1.319,maestro_2_atk:1.332,maestro_3_atk:1.332,vacuum_atk:1.625,vacuum_2_atk:1.614,vacuum_3_atk:1.619,pepper_atk:1.513,pepper_2_atk:1.514,pepper_3_atk:1.519,mushy_atk:1.361,mushy_2_atk:1.367,mushy_3_atk:1.263,dash_atk:1.31,dash_2_atk:1.36,dash_3_atk:1.4,eagle_atk:1.36,eagle_2_atk:1.28,eagle_3_atk:1.32,fatcat_atk:1.194,fatcat_2_atk:1.28,fatcat_3_atk:1.195,duo_atk:1.0,tower_atk:1.0,duo_2_atk:1.0,tower_2_atk:1.0,duo_3_atk:1.0,tower_3_atk:1.0,chili_walk:1.107,chili_atk:1.131,glutton_walk:1.075,glutton_atk:1.716,bookmark_walk:1.612,bookmark_atk:1.771,prank_walk:1.077,prank_atk:2.027,frostking_walk:1.061,frostking_atk:1.603,
  ninja_atk:1.052,ninja_2_atk:1.101,ninja_3_atk:1.120,angler_atk:1.242,angler_2_atk:1.260,angler_3_atk:1.269,lucky_atk:1.059,lucky_2_atk:1.061,lucky_3_atk:1.109,clock_atk:1.205,clock_2_atk:1.218,clock_3_atk:1.168,unicorn_atk:1.272,unicorn_2_atk:1.281,unicorn_3_atk:1.262,shroom_walk:1.09,shroom_atk:1.82,bee_walk:1.213,bee_atk:1.353,beetle_walk:1.341,beetle_atk:1.607,waffle_walk:1.053,waffle_atk:1.323,ghostbook_walk:1.612,ghostbook_atk:1.771,starling_walk:1.077,starling_atk:2.027,boba_walk:1.075,boba_atk:1.716,penguin_walk:1.061,penguin_atk:1.603,pearl_walk:1.593,pearl_atk:1.593,candle_walk:1.107,candle_atk:1.131,choco_walk:1.332,choco_atk:1.557,
  angel_2_atk:1.394,angel_3_atk:1.398,angel_atk:1.223,archer_2_atk:1.25,archer_3_atk:1.295,archer_atk:1.25,
  assassin_2_atk:1.246,assassin_3_atk:1.37,assassin_atk:1.25,banner_2_atk:1.326,banner_3_atk:1.373,banner_atk:1.136,
  dragon_2_atk:1.442,dragon_3_atk:1.444,dragon_atk:1.434,drummer_2_atk:1.26,drummer_3_atk:1.396,drummer_atk:1.299,
  elemking_2_atk:1.332,elemking_3_atk:1.351,elemking_atk:1.229,frostbow_2_atk:1.257,frostbow_3_atk:1.283,frostbow_atk:1.245,
  gear_2_atk:1.306,gear_3_atk:1.394,gear_atk:1.413,heart_2_atk:1.365,heart_3_atk:1.248,heart_atk:1.251,
  horn_2_atk:1.323,horn_3_atk:1.242,horn_atk:1.315,imp_2_atk:1.243,imp_3_atk:1.235,imp_atk:1.328,
  knight_2_atk:1.315,knight_3_atk:1.244,knight_atk:1.214,lava_2_atk:1.307,lava_3_atk:1.257,lava_atk:1.156,
  magbot_2_atk:1.305,magbot_3_atk:1.24,magbot_atk:1.357,magcore_2_atk:1.211,magcore_3_atk:1.331,magcore_atk:1.19,
  pyro_2_atk:1.238,pyro_3_atk:1.289,pyro_atk:1.19,queen_2_atk:1.31,queen_3_atk:1.296,queen_atk:1.171,
  rock_2_atk:1.34,rock_3_atk:1.215,rock_atk:1.256,smith_2_atk:1.209,smith_3_atk:1.188,smith_atk:1.153,
  spark_2_atk:1.35,spark_3_atk:1.208,spark_atk:1.406,storm_2_atk:1.304,storm_3_atk:1.401,storm_atk:1.388,
  titan_2_atk:1.309,titan_3_atk:1.359,titan_atk:1.195,treant_2_atk:1.235,treant_3_atk:1.556,treant_atk:1.306,
  water_2_atk:1.314,water_3_atk:1.333,water_atk:1.399,wolf_2_atk:1.414,wolf_3_atk:1.315,wolf_atk:1.272,
  yeti_2_atk:1.285,yeti_3_atk:1.248,yeti_atk:1.428,
  ally_angel_atk:1.45,ally_knight_3_atk:1.52,ally_knight_atk:1.5,cake_boss_atk:1.445,freezer_atk:1.228,
  gingerbread_3_atk:1.4,gingerbread_atk:1.302,pudding_atk:1.488,slime_blue_atk:1.549,slime_brown_atk:1.575,
  slime_green_atk:1.472,slime_purple_atk:1.757,slime_red_atk:1.619,slime_yellow_atk:1.576,smasher_atk:1.309,
};
// 還沒載到的圖：回報沒有，同時插隊先載
const spriteOk = k => { const im = SPRITES[k]; if (im && im.naturalWidth) return true; if (k && ASSET.src.has(k) && !ASSET.st.has(k)) wantAssets([k]); return false; };
const spriteDirty = { timer: 0, tavern: false, skills: false };
// =====================================================================
// v54 分批載入：先載教學與目前關卡要用的，其他在背景慢慢補
// ASSET.st：沒有＝還沒排、0＝排隊中、1＝下載中、2＝完成（失敗兩次也算完成，不擋玩家）
// =====================================================================
const ASSET = { src: new Map(), st: new Map(), q: [], bg: [], run: 0, max: 6, bgOn: false, idle: false };
const assetDone = k => !ASSET.src.has(k) || ASSET.st.get(k) === 2;
function wantAssets(keys) {   // 插隊：排到最前面，順序照 keys
  const l = keys.filter(k => ASSET.src.has(k) && !(ASSET.st.get(k) > 0)); if (!l.length) return;
  const set = new Set(l); ASSET.q = [...set, ...ASSET.q.filter(k => !set.has(k))]; for (const k of set) ASSET.st.set(k, 0);
  pumpAssets();
}
function pumpAssets() {
  while (ASSET.run < ASSET.max) {
    let k = ASSET.q.shift(), low = false;
    if (!k && ASSET.bgOn && ASSET.run < 4) { low = true; do k = ASSET.bg.shift(); while (k && ASSET.st.has(k)); }
    if (!k) break;
    ASSET.st.set(k, 1); ASSET.run++; fetchAsset(k, low, 0);
  }
  if (ASSET.bgOn && !ASSET.idle && !ASSET.run && !ASSET.q.length && !ASSET.bg.length) { ASSET.idle = true; window.dispatchEvent(new Event('td:loaded')); }   // 全部載完，才開始存離線版
}
function fetchAsset(key, low, tries) {
  const im = new Image(), fin = () => { ASSET.st.set(key, 2); ASSET.run--; pumpAssets(); };
  if (low) im.fetchPriority = 'low';
  im.onload = () => { SPRITES[key] = im; spriteReady(key); fin(); };
  im.onerror = () => { if (tries < 1) setTimeout(() => fetchAsset(key, low, tries + 1), 1200); else fin(); };
  im.src = ASSET.src.get(key);
}
function spriteReady(key) {
  // 圖片載入期間合併重繪，避免每張圖都重建一次商店
  if (CARD[key] || /_(1|atk)$/.test(key) || /^spell_/.test(key)) spriteDirty.tavern = true;
  if (/^skill_/.test(key)) spriteDirty.skills = true;
  if (!spriteDirty.timer) spriteDirty.timer = setTimeout(() => {
    spriteDirty.timer = 0;
    if (!S || drag) return;
    if (spriteDirty.tavern) { spriteDirty.tavern = false; renderTavern(); }
    if (spriteDirty.skills) { spriteDirty.skills = false; renderSkills(true); }
    renderOven(true);
  }, 120);
  if (/^(map\d|terrain_|portal_start)/.test(key)) bgCanvas = null;
}
const catAtk = (id, t) => t > 1 ? `${id}_${t}_atk` : `${id}_atk`;
const foeKeys = n => [n, n + '_atk', n + '_walk'];
const UI_FIRST = /^(ico_(coin|shield|star|crown|sound|music)$|skill_|portal_|terrain_|oven$|sugar$|fx_(sword|bow|star|summon)|vfx_(slash|arrow|fire|summon)$|badge_|em_(menu|box)$)/;
// 進關卡前一定要有的圖
function stageNeed() {
  const st = S.stage, mob = LOCAL_MOBS[(subOf(st) - 1) % LOCAL_MOBS.length].map(m => m.sprite), own = [...S.units.map(u => [u.id, u.tier]), ...[...S.shop, ...S.free, ...S.gift].filter(Boolean).map(id => [id, 1])];
  const k = keeper() || KEEPERS[0], lv = S.tavernLv, w = S.wave;
  return ['map' + (map.idx + 1), META.castle || 'castle', k.sprite, 'kf:' + k.id,
    ...SPRITE_FILES.ui.filter(n => UI_FIRST.test(n)), ...ASSET.css, ...[...S.shop, ...S.free, ...S.gift].filter(id => id && CARD[id].fam === 'spell').map(id => CARD[id].sprite),
    ...own.filter(([id]) => !CARD[id] || CARD[id].fam !== 'spell').flatMap(([id, t]) => [catAtk(id, t), `face:${id}_${t}`]),
    ...['slime_red', 'slime_blue', ...(st > 1 || w > 1 ? ['slime_yellow', 'slime_purple', ...mob] : [])].flatMap(foeKeys),
    ...CARDS.filter(c => c.lv <= lv).flatMap(c => [catAtk(c.id, 1), `face:${c.id}_1`]), ...CARDS.filter(c => c.lv <= lv && c.proj).map(c => 'proj_' + c.proj), ...Object.values(META.wear || {}).filter(Boolean).map(v => 'skin_' + v)];
}
// 進去之後優先補的：這關後面的怪、已經有的貓咪升階後的樣子、高一級的貓咪
function stageSoon() {
  const lv = S.tavernLv, own = new Set([...S.units.map(u => u.id), ...S.shop.filter(Boolean)]);
  const mob = S.mode === 'endless' ? LOCAL_MOBS.flat().map(m => m.sprite) : LOCAL_MOBS[(subOf(S.stage) - 1) % LOCAL_MOBS.length].map(m => m.sprite);
  return ['css:ui/stage_map.jpg', ...mob.flatMap(foeKeys), ...['slime_yellow', 'slime_purple', 'slime_green'].flatMap(foeKeys), ...CARDS.filter(c => c.lv === lv + 1).flatMap(c => [catAtk(c.id, 1), `face:${c.id}_1`]), ...SPELLS.filter(c => c.lv <= lv + 1).map(c => c.sprite), ...SPRITE_FILES.ui.filter(n => !/^(ult_|el_|castle_|boon_|btn_)/.test(n)),
    ...[...own].filter(id => CARD[id].fam !== 'spell').map(id => catAtk(id, 2)), ...['slime_brown', 'pudding', 'smasher', 'freezer', 'cake_boss', 'pearl', ...mischiefFor(S.stage).map(m => m.sprite), ...mob].flatMap(foeKeys),
    ...CARDS.filter(c => c.lv <= lv + 2).map(c => catAtk(c.id, 1)), ...[...own].filter(id => CARD[id].fam !== 'spell').map(id => catAtk(id, 3)), 'gingerbread', 'gingerbread_atk', ...SPRITE_FILES.ui.filter(n => /^(boon_|fx_)/.test(n))];
}
const tutNeed = () => ['archer_atk', 'archer_2_atk', 'archer_3_atk', 'imp_atk', 'face:archer_1', 'face:archer_2', 'face:imp_1', 'proj_muffin', 'spell_potion', 'spell_frosttrap', ...KEEPERS.map(k => 'kf:' + k.id), ...SPRITE_FILES.keepers];
function loadSprites() {
  const A = ASSET.src, add = (key, src) => { if (!A.has(key)) A.set(key, src); };
  SPRITE_FILES.ui.forEach(id => add(id, `./assets/ui/${id}.webp`));
  SPRITE_FILES.keepers.forEach(id => add(id, `./assets/keepers/${id}.png`));
  KEEPERS.forEach(k => add('kf:' + k.id, kFace(k)));
  ASSET.css = ['ui/tavern_bar.jpg', 'ui/btn_wc_gold.webp', 'ui/btn_wc_cream.webp', 'ui/btn_wc_wood.webp', 'ui/btn_wc_frost.webp', ...['neutral', 'spell', 'fire', 'frost', 'mech', 'elem', 'summon', 'aura'].map(f => `cards/fam_${f}.png`)].map(f => { add('css:' + f, './assets/' + f); return 'css:' + f; });
  add('css:ui/stage_map.jpg', './assets/ui/stage_map.jpg'); add('css:ice', './assets/ui/card_ice.webp');
  const cats = [...SPRITE_FILES.tiers].sort((a, b) => CARD[a].lv - CARD[b].lv);
  cats.forEach(id => { add(`${id}_atk`, `./assets/units/${id}_atk.webp`); add(`face:${id}_1`, `./assets/faces/${id}_1.webp`); });
  SPRITE_FILES.projs.forEach(id => add(`proj_${id}`, `./assets/projectiles/${id}.png`));
  SPRITE_FILES.enemies.forEach(id => { add(id, `./assets/enemies/${id}.webp`); add(`${id}_atk`, `./assets/enemies/${id}_atk.webp`); if (WALKERS.has(id)) add(`${id}_walk`, `./assets/enemies/${id}_walk.webp`); });
  for (let i = 1; i <= SPRITE_FILES.maps; i++) add('map' + i, `./assets/maps/map${i}.jpg`);
  [2, 3].forEach(t => cats.forEach(id => { add(`${id}_${t}_atk`, `./assets/units/${id}_${t}_atk.webp`); add(`face:${id}_${t}`, `./assets/faces/${id}_${t}.webp`); }));
  SPRITE_FILES.projs.forEach(id => add(`proj_${id}_3`, `./assets/projectiles/${id}_3.png`));
  [1, 2, 3].forEach(t => add(`dash_down_${t}`, `./assets/units/dash_down_${t}.webp`));
  SKINS.forEach(s => add('skin_' + s.id, `./assets/skins/${s.id}.png`)); CASTLES.slice(1).forEach(s => add(s.id, `./assets/ui/${s.id}.webp`));
  // v4 效能優化：不把舊版靜態圖與未穿戴造型塞進背景預載佇列
  const activeSkins = new Set(Object.values(META.wear || {}).filter(Boolean).map(v => 'skin_' + v));
  ASSET.bg = [...A.keys()].filter(k => !/^skin_/.test(k) || activeSkins.has(k));
  SPRITE_FILES.units.forEach(id => add(id, `./assets/units/${id}.webp`));
  FACES.forEach(n => add('face:' + n, `./assets/faces/${n}.webp`));
}
// 進度條：要用的圖還沒到齊才會出現。cb 在載好（或玩家選擇先進去）之後呼叫
let gateNow = null;
const GATE_TIPS = ['3 隻一樣的貓咪放在一起，會合體升階', '同一族的貓咪越多，羈絆越強', '每輪給 10 金幣，沒花完不會留到下一輪', '按凍結，喜歡的卡片會留到下一輪', '對怪物的法術，要開戰後才能用'];
function loadGate(keys, delay, cb) {
  keys = [...new Set(keys)].filter(k => ASSET.src.has(k)); wantAssets(keys);
  const left = () => keys.filter(k => !assetDone(k)).length;
  if (gateNow) gateNow.close();
  if (!left()) { if (cb) cb(); return; }
  const n0 = left(), t0 = performance.now(); let el = null, over = false, shown = 0;
  const close = () => { if (over) return; over = true; clearInterval(iv); gateNow = null; if (el) { const e = el; e.classList.add('out'); setTimeout(() => e.remove(), 380); } if (cb) cb(); };
  const tick = () => {
    const l = left(), dt = performance.now() - t0; if (!l) { if (el) el.querySelector('.lg-bar i').style.width = '100%'; close(); return; }
    if (!el && dt >= delay) {
      el = document.createElement('div'); el.id = 'loadGate';
      el.innerHTML = `<div class="lg-box"><b class="lg-t">貓咪準備中 <span>0%</span></b><div class="lg-bar"><i></i></div><p>${GATE_TIPS[Math.floor(Math.random() * GATE_TIPS.length)]}</p><button class="hbtn hidden">先進去玩</button></div>`;
      el.onclick = e => { e.stopPropagation(); if (e.target.closest('button')) close(); }; $('#app').appendChild(el);
    }
    if (el) { shown = Math.max(shown, Math.min(99, Math.floor((1 - l / n0) * 100))); el.querySelector('span').textContent = shown + '%'; el.querySelector('.lg-bar i').style.width = Math.max(4, shown) + '%'; if (dt > delay + 12000) el.querySelector('button').classList.remove('hidden'); }
  };
  const iv = setInterval(tick, 100); gateNow = { close }; tick();
}
function stageGate() { loadGate(stageNeed(), 250, () => { wantAssets(stageSoon()); ASSET.bgOn = true; pumpAssets(); }); }
// 開場：第一次播影片，趁播放時載入；影片結束還沒好才出現進度條。第二次起不播影片
function bootLoad() {
  const first = !META.intro && !META.tut, need = [...(META.tut ? [] : tutNeed()), ...stageNeed()];
  const after = () => { ASSET.max = 8; loadGate(need, first ? 0 : 400, () => { wantAssets(stageSoon()); setTimeout(() => { ASSET.bgOn = true; pumpAssets(); }, 1500); }); };
  if (first && playIntro(false, after)) { ASSET.max = 3; wantAssets(need); setTimeout(() => { ASSET.max = 8; pumpAssets(); }, 4000); } else after();   // 先讓影片順順播，再全力載圖
}
const PEDESTAL = [null, ['#cd7f32', '#8a5220'], ['#e3e9f0', '#9aa6b4'], ['#f5b942', '#b07a1a']];
function ellipse(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }

const tintCache = new Map();
function tintSheet(img, nf, i, color) {
  const key = img.src + '|' + i + '|' + color; let cv = tintCache.get(key);
  if (cv) return cv;
  const fw = img.naturalWidth / nf, k = Math.min(1, 160 / img.naturalHeight);
  cv = document.createElement('canvas'); cv.width = Math.ceil(fw * k); cv.height = Math.ceil(img.naturalHeight * k);
  const g = cv.getContext('2d'); g.drawImage(img, i * fw, 0, fw, img.naturalHeight, 0, 0, cv.width, cv.height);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, cv.width, cv.height);
  if (tintCache.size > 160) tintCache.clear();
  tintCache.set(key, cv); return cv;
}
// 冰封／霜凍／香料霧：貓咪與怪物共用。w = 角色寬度，by = 腳底
function drawIceBlock(c, x, by, w, left, seed) {
  if (!spriteOk('fx_iceblock')) return;
  const sh = left < 0.4 ? Math.sin(performance.now() / 22 + seed) * w * 0.03 : 0;
  c.drawImage(SPRITES.fx_iceblock, x - w / 2 + sh, by - w * 0.92, w, w);
}
function drawFrostSlow(c, x, by, w, seed) {
  if (!spriteOk('fx_frostslow')) return;
  c.save(); c.globalAlpha *= 0.92; c.drawImage(SPRITES.fx_frostslow, x - w / 2, by - w * 0.27, w, w * 0.47);
  const t = performance.now() / 1000;
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.55 + i / 3 + seed * 0.13) % 1, z = w * (0.2 - 0.07 * p);
    c.globalAlpha = Math.sin(p * Math.PI); c.drawImage(SPRITES.fx_flake, x + (i - 1) * w * 0.32 + Math.sin(t * 2 + i) * w * 0.04 - z / 2, by - p * w * 0.62 - z / 2, z, z);
  }
  c.restore();
}
function drawUnitSprite(c, u, x, y, s, alpha) {
  const d = CARD[u.id];
  const cx = x + s / 2, base = y + s * 0.8;
  const t = performance.now() / 1000;
  c.save();
  c.globalAlpha = alpha == null ? 1 : alpha;
  // 金框光暈
  if (u.tier === 3) {
    const g = c.createRadialGradient(cx, y + s * 0.5, 0, cx, y + s * 0.5, s * 0.62);
    g.addColorStop(0, 'rgba(255,220,120,.55)'); g.addColorStop(1, 'rgba(255,220,120,0)');
    c.fillStyle = g; c.fillRect(x - s * 0.15, y - s * 0.15, s * 1.3, s * 1.3);
  }
  // 強化卡效果：腳下的火焰環（攻擊）／疾風環（攻速），強化越多越大越亮
  const enRing = (key, v, full, spin) => {
    if (!v || !spriteOk(key)) return;
    const k = Math.min(1, v / full), R = s * (0.5 + 0.12 * k);
    c.save(); c.globalAlpha *= 0.72 + 0.28 * k; c.translate(cx, base + s * 0.03); c.scale(1, 0.42); c.rotate(t * spin);
    c.drawImage(SPRITES[key], -R, -R, R * 2, R * 2); c.restore();
  };
  enRing('ring_atk', u.enA, 16, 0.9); enRing('ring_spd', u.enS, 0.8, -1.3);
  // 台座 (銅/銀/金)
  const [top, side] = PEDESTAL[u.tier];
  const pw = s * (0.38 + 0.035 * u.tier) * (u.id === 'tower' ? 0.66 : 1), ph = s * 0.12 * (isBig(u) ? 0.8 : 1);
  ellipse(c, cx, base + ph * 0.45, pw, ph); c.fillStyle = side; c.fill();
  ellipse(c, cx, base, pw, ph); c.fillStyle = top; c.fill();
  c.strokeStyle = '#4a311e'; c.lineWidth = 1.2; c.stroke();
  // 角色＋攻擊動畫（近戰撲擊揮斬 / 拉弓後拉蓄力 / 施法後座力）
  // 待機呼吸：身體輕微伸縮，腳不離地
  const breath = Math.sin(t * 2.6 + u.uid * 1.7);
  const bob = 0;
  let ax = 0, ay = 0, rot = 0, sx = 1 - 0.012 * breath, sy = 1 + 0.022 * breath;
  if (u.atkT > 0 && u.atkAnim > 0) {
    const p = 1 - u.atkT / u.atkAnim; // 0 → 1：蓄力 → 出手 → 收招
    const wind = p < 0.36 ? Math.sin(p / 0.36 * Math.PI) : 0;
    const hit = p > 0.3 ? Math.pow(1 - (p - 0.3) / 0.7, 2) * Math.min(1, (p - 0.3) / 0.12) : 0;
    const reach = d.attackType === 'melee' ? 0.4 : -0.09;
    ax = (u.atkDx || 0) * s * (reach * hit - 0.07 * wind);
    ay = (u.atkDy || 0) * s * (reach * 0.8 * hit - 0.05 * wind) - (d.attackType === 'melee' ? 0.12 * s * hit : 0);
    rot = (u.face || 1) * (0.16 * hit - 0.09 * wind);
    sx = 1 + 0.07 * wind + 0.05 * hit; sy = 1 - 0.09 * wind + 0.05 * hit;
  }
  if ((u.out || u.down) && c === ctx) {
    if (u.down) {   // 被打倒：趴在原位（不透明），下一波開戰自動復活
      const k = `${u.id}_down_${u.tier}`, im = SPRITES[k];
      if (spriteOk(k)) { const w = s * 1.12, h = w * im.naturalHeight / im.naturalWidth; c.drawImage(im, cx - w / 2, base + s * 0.12 - h, w, h);
        if (spriteOk('fx_star')) for (let i = 0; i < 3; i++) { const a = t * 2.6 + i * 2.094, z = s * (0.15 + 0.035 * Math.sin(a)); c.drawImage(SPRITES.fx_star, cx - w * 0.24 + Math.cos(a) * s * 0.22 - z / 2, base + s * 0.08 - h + Math.sin(a) * s * 0.06 - z / 2, z, z); } }
    }
    c.restore(); return;
  }
  const sw = u.swoop && c === ctx ? swoopPose(u.swoop) : null, lp = sw || (u.leap && c === ctx ? leapPose(u.leap) : null);
  if (lp) {
    const dx = (PX(sw ? sw.x : u.leap.x) - cx) * lp.k, dy = (PY(sw ? sw.y : u.leap.y) + cs * (sw ? 0.3 : 0.42) - base) * lp.k;
    ellipse(c, cx + dx, base + dy, s * (0.36 - 0.06 * lp.h), s * (0.1 - 0.015 * lp.h)); c.fillStyle = 'rgba(50,25,5,.32)'; c.fill();
    ax = dx; ay = dy - lp.h * cs; sx = 1 + lp.sq; sy = 1 - lp.sq; rot = 0;
  }
  const skey = spriteOk(`${u.id}_${u.tier}`) ? `${u.id}_${u.tier}` : u.id;
  // 統一使用 Flow 攻擊精靈表：待機顯示第 0 格，攻擊／召喚施法時播放 0→1→2→3 格，確保衣服、武器與大小完全一致！
  const isCasting = u.castT > 0 && d.summon;
  const isAttacking = u.atkT > 0 && u.atkAnim > 0;
  const atkKey = skinKey(u.id) || (spriteOk(`${u.id}_${u.tier}_atk`) ? `${u.id}_${u.tier}_atk` : (spriteOk(`${u.id}_atk`) ? `${u.id}_atk` : null));
  const useSheet = !!atkKey;
  c.save();
  c.translate(cx + ax, base + bob + ay);
  if (rot) c.rotate(rot * (useSheet ? 0.5 : 1));
  c.scale(sx * (u.face && useSheet ? u.face : 1), sy);
  if (useSheet) {
    const img = SPRITES[atkKey];
    const nf = sheetFrames(img), fw = img.naturalWidth / nf, fh = img.naturalHeight;
    const ap = isCasting ? 1 - u.castT / 0.55 : isAttacking ? 1 - u.atkT / u.atkAnim : 0;
    const fit = ATK_FIT[atkKey] || 1.25;
    const h = s * (1.02 + 0.08 * (u.tier - 1)) * fit, w = h * fw / Math.max(1, fh);
    const fi = Math.min(nf - 1, lp ? lp.f : Math.floor(ap * nf));
    if (u.sugar > 0) {   // 糖霜護盾：貓咪輪廓一圈粉白光
      const ga = c.globalAlpha, q = s * (0.05 + 0.012 * Math.sin(t * 4 + u.uid));
      for (const [col, m, al] of [['#ff9fcb', 1.5, 0.34], ['#fff4fa', 0.8, 0.75]]) { const sil = tintSheet(img, nf, fi, col); c.globalAlpha = ga * al; for (let k = 0; k < 8; k++) c.drawImage(sil, -w / 2 + Math.cos(k * 0.785) * q * m, -h + s * 0.08 + Math.sin(k * 0.785) * q * m, w, h); }
      c.globalAlpha = ga;
    }
    if (u._glow) {   // 可合體：貓咪輪廓外圍發光
      const a = 0.5 + 0.5 * Math.sin(t * 6), ga = c.globalAlpha;
      for (const [col, rad, al] of [['#ffb01f', s * (0.085 + 0.03 * a), 0.3], ['#fff3a6', s * 0.045, 0.8]]) {
        const sil = tintSheet(img, nf, fi, col); c.globalAlpha = ga * al;
        for (let k = 0; k < 12; k++) c.drawImage(sil, -w / 2 + Math.cos(k * Math.PI / 6) * rad, -h + s * 0.08 + Math.sin(k * Math.PI / 6) * rad, w, h);
      }
      c.globalAlpha = ga;
    }
    drawSheet(c, img, nf, lp ? (fi + 0.5) / nf : ap, -w / 2, -h + s * 0.08, w, h);
    if (u.flash > 0) { const ga = c.globalAlpha; c.globalAlpha = ga * Math.min(0.5, u.flash); c.drawImage(tintSheet(img, nf, fi, '#fffbe0'), -w / 2, -h + s * 0.08, w, h); c.globalAlpha = ga; }
    if (u.iceT > 0 || u.sporeT > 0 || u.weakT > 0) { const ga = c.globalAlpha; c.globalAlpha = ga * (u.iceT > 0 ? 0.34 : 0.24); c.drawImage(tintSheet(img, nf, fi, u.iceT > 0 ? '#79cdfb' : u.sporeT > 0 ? '#a06be0' : '#ff6a3c'), -w / 2, -h + s * 0.08, w, h); c.globalAlpha = ga; }
  } else if (spriteOk(skey)) {
    const img = SPRITES[skey];
    const h = s * (1.02 + 0.08 * (u.tier - 1)), w = h * img.naturalWidth / img.naturalHeight;
    c.drawImage(img, -w / 2, -h + s * 0.08, w, h);
  } else {
    c.font = `${Math.round(s * (0.48 + 0.05 * (u.tier - 1)))}px ${EMOJI_FONT}`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(d.emoji, 0, -s * 0.3);
  }
  c.restore();
  // 合體階級金屬緞帶獎牌 PNG（銅牌Ⅰ / 銀牌Ⅱ / 金牌Ⅲ，已移除遮臉皇冠與草莓疊圖）
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const bkey = 'badge_tier' + u.tier;
  if (lp) { /* 跳出去時不留下獎牌 */ }
  else if (spriteOk(bkey)) {
    const bs = Math.max(18, s * (isBig(u) ? 0.25 : 0.4));
    const bo = u.id === 'tower' ? [0.2, 0.02] : u.id === 'duo' ? [0, 0.34] : u.id === 'fatcat' ? [0.06, 0.08] : [0, 0];
    c.drawImage(SPRITES[bkey], x - bs * 0.08 + s * bo[0], y - bs * 0.06 + s * bo[1], bs, bs);
  } else {
    const br = Math.max(7.5, s * 0.165), bx = x + br * 0.92, by = y + br * 0.92;
    c.beginPath(); c.arc(bx, by, br, 0, Math.PI * 2);
    c.fillStyle = TIER_COLOR[u.tier]; c.fill(); c.strokeStyle = '#4a311e'; c.lineWidth = 1.3; c.stroke();
    c.fillStyle = '#4a2a0a'; c.font = `900 ${Math.round(br * 1.05)}px system-ui, sans-serif`;
    c.fillText(TIER_ROMAN[u.tier], bx, by + 0.5);
  }
  // 強化數值標籤（腳下一排，不遮臉）：紅＝攻擊、綠＝攻速
  { const tags = []; if (u.enA && !lp) tags.push(['+' + fmt(u.enA), '#d9481c']); if (u.enS && !lp) tags.push(['+' + Math.round(u.enS * 100) + '%', '#14816f']);
    if (tags.length) { c.save(); c.font = `900 ${Math.max(8, s * 0.145)}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const h = Math.max(10, s * 0.18), ws = tags.map(q => c.measureText(q[0]).width + 5); let tx = cx - (ws.reduce((a, b) => a + b, 0) + (tags.length - 1) * 1.5) / 2;
      tags.forEach(([txt, col], i) => { roundRect(c, tx, y + s * 0.87, ws[i], h, h / 2); c.fillStyle = col; c.fill(); c.strokeStyle = '#fff3cf'; c.lineWidth = 1.1; c.stroke(); c.fillStyle = '#fff'; c.fillText(txt, tx + ws[i] / 2, y + s * 0.87 + h / 2 + 0.5); tx += ws[i] + 1.5; });
      c.restore(); } }
  // 狀態：香料霧（緩慢）→ 冰封 → 糖霜泡泡罩 → 暈眩星星
  if (u.sporeT > 0 && spriteOk('fx_spore')) {
    const w = s * 1.12, k = 1 + 0.05 * Math.sin(t * 3 + u.uid); c.drawImage(SPRITES.fx_spore, cx - w * k / 2, base - s * 0.2, w * k, w * 0.4375);
  }
  if (u.chillT > 0 && !(u.iceT > 0)) drawFrostSlow(c, cx, base + s * 0.06, s * 1.05, u.uid);
  if (u.weakT > 0 && spriteOk('vfx_fire')) {
    for (let i = 0; i < 3; i++) { const p = (t * 0.9 + i / 3) % 1, z = s * 0.26 * (1 - 0.5 * p); c.save(); c.globalAlpha *= Math.sin(p * Math.PI) * 0.95; c.drawImage(SPRITES.vfx_fire, cx + (i - 1) * s * 0.26 - z / 2, base - s * (0.08 + 0.62 * p) - z / 2, z, z); c.restore(); }
  }
  if (u.iceT > 0) drawIceBlock(c, cx, base + s * 0.13, s * 1.28, u.iceT, u.uid);
  if (u.sugar > 0) {
    const z = s * 0.42, bx = x + s * 0.86, by = y + s * 0.74;
    if (spriteOk('spell_sugarshield')) c.drawImage(SPRITES.spell_sugarshield, bx - z / 2, by - z / 2, z, z);
    c.font = `900 ${Math.round(s * 0.25)}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.strokeStyle = '#8e2456'; c.lineWidth = 3; c.strokeText(u.sugar, bx, by + 1); c.fillStyle = '#fff'; c.fillText(u.sugar, bx, by + 1);
  }
  if (u.stunT > 0 && spriteOk('fx_star')) {
    const oy = y - s * 0.02; 
    for (let i = 0; i < 4; i++) { const a = t * 3.6 + i * Math.PI / 2, dz = Math.sin(a), z = s * (0.2 + 0.05 * dz); c.drawImage(SPRITES.fx_star, cx + Math.cos(a) * s * 0.34 - z / 2, oy + dz * s * 0.1 - z / 2, z, z); }
  }
  // 異常狀態小字標籤（顯示於貓咪頭上，戰鬥時一眼看懂）
  {
    const dbs = [];
    if (u.stunT > 0) dbs.push(['暈眩', '#d97706']);
    else if (u.iceT > 0) dbs.push(['冰凍', '#2563eb']);
    if (u.chillT > 0 || u.sporeT > 0) dbs.push(['緩速', '#0d9488']);
    if (u.weakT > 0) dbs.push(['虛弱', '#dc2626']);
    if (dbs.length && S.phase === 'wave') {
      c.save();
      c.font = `900 ${Math.max(9.5, Math.round(s * 0.17))}px system-ui, "Microsoft JhengHei", sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      const ph = Math.max(13, s * 0.22);
      const ws = dbs.map(([txt]) => c.measureText(txt).width + 8);
      let dx = cx - (ws.reduce((a, b) => a + b, 0) + (dbs.length - 1) * 2) / 2;
      const dy = y - s * 0.24;
      dbs.forEach(([txt, bg], i) => {
        roundRect(c, dx, dy - ph / 2, ws[i], ph, ph / 2);
        c.fillStyle = bg; c.fill();
        c.strokeStyle = '#fff8e1'; c.lineWidth = 1.2; c.stroke();
        c.fillStyle = '#fff'; c.fillText(txt, dx + ws[i] / 2, dy + 0.5);
        dx += ws[i] + 2;
      });
      c.restore();
    }
  }
  if (rt.goldenT > 0) {
    c.save(); c.globalAlpha = 0.6 + 0.35 * Math.sin(t * 8 + u.uid);
    const spY = y + s * 0.38 + Math.sin(t * 3 + u.uid) * s * 0.09;
    if (spriteOk('ico_sparkle')) c.drawImage(SPRITES.ico_sparkle, x + s * 0.7, spY, s * 0.26, s * 0.26);
    else { c.font = `${Math.round(s * 0.18)}px ${EMOJI_FONT}`; c.fillText('✨', x + s * 0.85, spY); }
    c.restore();
  }
  c.restore();
}

function drawEnemySprite(c, e, px, py, s) {
  const r = e.size * s * 0.5;
  // 走路彈跳：依實際移動距離彈起、落地壓扁；被擋住或冰凍時停下
  const still = e.blocked || e.frozenT > 0 || e.lunge > 0 || e.trait === 'roll' || e.trait === 'slide';
  const hop = Math.abs(Math.sin(e.d * 4.2 + e.wob));
  const sq = e.flying ? 1 : still ? 1 + 0.03 * Math.sin(rt.time * 5 + e.wob) : 1.1 - 0.17 * hop;
  const floatY = e.flying ? (-s * 0.24 + Math.sin(rt.time * 7 + e.wob) * 3) : still ? 0 : -hop * r * (e.boss ? 0.12 : 0.3);
  c.save();
  // 地面陰影（飛行怪陰影較小且在下方）
  ellipse(c, px, py + r * 0.75, r * (e.flying ? 0.65 : 0.9), r * 0.26);
  c.fillStyle = e.flying ? 'rgba(40,25,60,.28)' : 'rgba(74,49,30,.25)'; c.fill();
  const dy = py + floatY;
  if (e.mis) { const a = 0.5 + 0.5 * Math.sin(rt.time * 6 + e.wob); const g = glowImg(e.look.color), w = r * (3 + 0.35 * a); c.globalAlpha = 0.55 + 0.35 * a; c.drawImage(g, px - w / 2, py + r * 0.7 - w * 0.22, w, w * 0.44); c.globalAlpha = 1; }
  // 飛行怪拍動小翅膀
  if (e.flying && !WALKERS.has(e.look.sprite)) {
    const fl = Math.sin(rt.time * 18 + e.wob) * 0.35;
    c.fillStyle = 'rgba(255,245,255,.9)'; c.strokeStyle = '#6c4d8f'; c.lineWidth = 1.2;
    for (const side of [-1, 1]) {
      c.save(); c.translate(px + side * r * 0.65, dy - r * 0.1); c.rotate(side * (fl - 0.3));
      ellipse(c, side * r * 0.42, 0, r * 0.48, r * 0.22); c.fill(); c.stroke();
      c.restore();
    }
  }
  const look = e.look;
  const walking = !(e.lunge > 0) && spriteOk(`${look.sprite}_walk`);
  const eAtkKey = walking ? `${look.sprite}_walk` : `${look.sprite}_atk`;
  if (spriteOk(eAtkKey)) {
    const img = SPRITES[eAtkKey];
    const nf = sheetFrames(img), fw = img.naturalWidth / nf, fh = img.naturalHeight;
    const ap = e.lunge > 0 ? 1 - e.lunge / (e.lungeT || 0.32) : 0;
    const fit = ATK_FIT[eAtkKey] || 1.3;
    const h = r * 2.1 * fit / (e.lunge > 0 ? 1 : sq), w = h * fw / Math.max(1, fh) * (e.lunge > 0 ? 1 : sq);
    c.save();
    c.translate(px, dy + r * 0.85);
    if (e.phaseOn) c.globalAlpha = 0.28;
    if (e.trait === 'roll' && !(e.lunge > 0)) { const mid = h * (0.5 / fit + 0.04); c.translate(0, -mid); c.rotate(e.d * 1.9 * (e.face || 1)); c.translate(0, mid); }
    c.scale(e.lunge > 0 ? ((e.tx || 0) < 0 ? -1 : 1) : (e.face || 1), 1);
    if (walking) { const f = Math.floor(e.flying ? rt.time * 13 + e.wob : e.blocked || e.frozenT > 0 ? 0 : e.d * 5.5 + e.wob) % nf; c.drawImage(img, f * fw, 0, fw, fh, -w / 2, -h, w, h); }
    else drawSheet(c, img, nf, ap, -w / 2, -h, w, h);
    if (e.hitT > 0) { const fi = walking ? Math.floor(e.flying ? rt.time * 13 + e.wob : e.blocked || e.frozenT > 0 ? 0 : e.d * 5.5 + e.wob) % nf : Math.min(nf - 1, Math.floor(ap * nf)), ga = c.globalAlpha; c.globalAlpha = ga * 0.5; c.drawImage(tintSheet(img, nf, fi, '#ffffff'), -w / 2, -h, w, h); c.globalAlpha = ga; }   // 被打到：輪廓閃白
    if (e.frozenT > 0 || e.slowT > 0) {   // 整隻染上冰藍色
      const fi = walking ? Math.floor(e.flying ? rt.time * 13 + e.wob : e.blocked || e.frozenT > 0 ? 0 : e.d * 5.5 + e.wob) % nf : Math.min(nf - 1, Math.floor(ap * nf));
      c.globalAlpha *= e.frozenT > 0 ? 0.32 : 0.2; c.drawImage(tintSheet(img, nf, fi, '#79cdfb'), -w / 2, -h, w, h);
    }
    c.restore();
  } else if (spriteOk(look.sprite)) {
    const img = SPRITES[look.sprite];
    const h = r * 2.1 / sq, w = h * img.naturalWidth / img.naturalHeight * sq;
    c.drawImage(img, px - w / 2, dy + r * 0.85 - h, w, h);
  } else {
    const rx = r * 1.02 * sq, ry = r * 0.88 / sq, cy = dy + r * 0.85 - ry;
    c.beginPath();
    c.moveTo(px - rx, dy + r * 0.8);
    c.bezierCurveTo(px - rx, cy - ry * 0.9, px + rx, cy - ry * 0.9, px + rx, dy + r * 0.8);
    c.closePath();
    c.fillStyle = look.color; c.fill();
    c.strokeStyle = 'rgba(74,49,30,.7)'; c.lineWidth = 1.5; c.stroke();
  }
  // 特色怪物光環標記
  if (e.enraged) { const w = r * 2.9; c.globalAlpha = 0.55; c.drawImage(glowImg('#ff4b2d'), px - w / 2, dy - w / 2, w, w); c.globalAlpha = 1; }
  if (e.healer) {
    if (spriteOk('ico_heal')) c.drawImage(SPRITES.ico_heal, px + r * 0.38, dy - r * 0.92, r * 0.54, r * 0.54);
    else { c.font = `${Math.round(r * 0.48)}px ${EMOJI_FONT}`; c.textAlign = 'center'; c.fillText('💚', px + r * 0.65, dy - r * 0.65); }
  }
  if (e.split > 0) {
    if (spriteOk('ico_split')) c.drawImage(SPRITES.ico_split, px - r * 0.92, dy - r * 0.88, r * 0.52, r * 0.52);
    else { c.font = `${Math.round(r * 0.45)}px ${EMOJI_FONT}`; c.textAlign = 'center'; c.fillText('✂️', px - r * 0.65, dy - r * 0.6); }
  }
  // 進階異常狀態特效：冰凍菱柱 / 減速 / 火燒舌焰 / 中毒氣泡 / 感電火花
  if (e.frozenT > 0) drawIceBlock(c, px, dy + r * 1.08, r * 2.95, e.frozenT, e.wob);
  else if (e.slowT > 0) drawFrostSlow(c, px, dy + r * 0.82, r * 2.5, e.wob);
  if (e.burnT > 0) {
    const flk = Math.sin(rt.time * 20 + e.wob) * 2.5;
    c.fillStyle = 'rgba(255,105,30,.75)';
    c.beginPath(); c.arc(px + r * 0.45, dy - r * 0.35 + flk * 0.4, r * 0.25, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,230,90,.9)';
    c.beginPath(); c.arc(px + r * 0.45, dy - r * 0.32 + flk * 0.4, r * 0.13, 0, Math.PI * 2); c.fill();
  }
  if (e.poisonT > 0) {
    const by = ((rt.time * 18 + e.wob * 5) % 14);
    c.fillStyle = 'rgba(165,95,230,.85)';
    c.beginPath(); c.arc(px - r * 0.42, dy + r * 0.2 - by, r * 0.14, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(115,235,110,.85)';
    c.beginPath(); c.arc(px + r * 0.18, dy + r * 0.1 - ((by + 6) % 14), r * 0.11, 0, Math.PI * 2); c.fill();
  }
  if (e.shockT > 0) {
    c.strokeStyle = '#8ef0ff'; c.lineWidth = 1.6;
    const sx = px + Math.cos(rt.time * 24 + e.wob) * r * 0.7, sy = dy + Math.sin(rt.time * 24) * r * 0.5;
    c.beginPath(); c.moveTo(sx - 4, sy - 3); c.lineTo(sx, sy); c.lineTo(sx + 4, sy - 2); c.stroke();
  }
  if (e.belly) {
    const im = SPRITES[`${e.belly.id}_1`], z = r * 1.15, by = dy - r * 1.75 + Math.sin(rt.time * 5) * 2;
        if (im && im.naturalWidth) c.drawImage(im, px - z / 2, by - z / 2, z, z);
  }
  // 護盾條＋血條
  const w = Math.max(s * 0.62, r * 2), h = e.boss ? 6 : 4, yy = dy - r - 7;
  if (e.eShield > 0 && e.maxEShield > 0) {
    roundRect(c, px - w / 2 - 1, yy - 5, w + 2, 4, 2); c.fillStyle = '#254257'; c.fill();
    roundRect(c, px - w / 2, yy - 4, Math.max(2, w * clamp(e.eShield / e.maxEShield, 0, 1)), 2.5, 2); c.fillStyle = '#7ce2ff'; c.fill();
  }
  roundRect(c, px - w / 2 - 1, yy - 1, w + 2, h + 2, 3); c.fillStyle = '#4a311e'; c.fill();
  roundRect(c, px - w / 2, yy, Math.max(2, w * clamp(e.hp / e.maxHp, 0, 1)), h, 2);
  c.fillStyle = e.boss ? '#e63946' : e.elite ? '#f59e0b' : (e.flying ? '#b882f5' : '#7bc96f'); c.fill();
  c.restore();
}

function drawAllySprite(c, a, px, py, s) {
  const r = s * 0.32;
  c.save();
  if (a.hitT > 0) { px += Math.sin(a.hitT * 90) * 2; }
  if (a.lunge > 0) { py -= Math.sin((a.lunge / (a.lungeT || 0.32)) * Math.PI) * s * 0.12; }
  if (a.tier === 3) {
    ellipse(c, px, py + r * 0.8, r * 1.15, r * 0.36);
    c.strokeStyle = 'rgba(255,218,80,.9)'; c.lineWidth = 2.4; c.stroke();
  }
  ellipse(c, px, py + r * 0.8, r * 0.8, r * 0.25); c.fillStyle = 'rgba(74,49,30,.25)'; c.fill();
  const aAtkKey = `${a.sprite}_atk`;
  if (spriteOk(aAtkKey)) {
    const img = SPRITES[aAtkKey];
    const nf = sheetFrames(img), fw = img.naturalWidth / nf, fh = img.naturalHeight;
    const ap = a.dashT > 0 ? 0.55 : a.lunge > 0 ? 1 - a.lunge / (a.lungeT || 0.32) : 0;
    const fit = ATK_FIT[aAtkKey] || 1.2;
    const h = r * (a.cat ? 2.75 + 0.2 * (a.tier - 1) : 2.2) * fit, w = h * fw / Math.max(1, fh);
    c.save();
    c.translate(px, py + r * 0.9);
    c.scale((a.face || 1) < 0 ? -1 : 1, 1);
    drawSheet(c, img, nf, ap, -w / 2, -h, w, h);
    c.restore();
  } else if (spriteOk(a.sprite)) {
    const img = SPRITES[a.sprite], h = r * 2.2, w = h * img.naturalWidth / img.naturalHeight;
    c.drawImage(img, px - w / 2, py + r * 0.9 - h, w, h);
  } else {
    c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255,246,214,.9)'; c.fill();
    c.strokeStyle = '#7bc96f'; c.lineWidth = 2; c.stroke();
    c.font = `${Math.round(r * 1.3)}px ${EMOJI_FONT}`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(a.emoji, px, py + 1);
  }
  if (a.hitT > 0) { ellipse(c, px, py, r * 1.05, r * 1.1); c.fillStyle = `rgba(230,57,70,${a.hitT * 2.2})`; c.fill(); }
  const w = s * 0.55, hy = py - r * 1.5 - 6;
  c.fillStyle = '#4a311e'; c.fillRect(px - w / 2, hy, w, 4);
  c.fillStyle = '#7bc96f'; c.fillRect(px - w / 2, hy, w * clamp(a.hp / a.maxHp, 0, 1), 4);
  c.restore();
}

// =====================================================================
// DOM UI
// =====================================================================
// 法術分兩種：enhance = 拖到貓咪身上的強化卡；field = 對戰場施放的法術卡
const spellKind = d => d.fam !== 'spell' ? '' : ['wallShield', 'frostTrap', 'whiskReset', 'caramelTape', 'roulette'].includes(d.spell) ? 'field' : 'enhance';
const DIA = '<img class="dia" src="./assets/ui/ico_diamond.webp" alt="鑽石">';
const STAR = '<svg class="stz" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4l6 13 14 1.600-10.500 9.600 3 14.200L24 35.200 11.500 42.400l3-14.200L4 18.600 18 17z" fill="#ffd021" stroke="#5a2d06" stroke-width="5.500" stroke-linejoin="round" paint-order="stroke"/><path d="M24 10l4 9 9 1-13 3z" fill="#fff3a8"/></svg>';
const FAM_CH = { neutral: '中', fire: '火', frost: '冰', elem: '元', mech: '機', summon: '召', aura: '光', wild: '全' };
// 場上實際用的待機圖（攻擊表第 0 格），所有圖示都用這張，才不會拿起來長得不一樣
// 預先裁好的圖檔（tools 產生），不在執行時讀像素：雙擊 index.html 開啟（file://）時瀏覽器禁止讀像素
const FACES = new Set('tiramisu_1 tiramisu_2 tiramisu_3 cheese_1 cheese_2 cheese_3 pinball_1 pinball_2 pinball_3 carpet_1 carpet_2 carpet_3 mirror_1 mirror_2 mirror_3 mortar_1 mortar_2 mortar_3 vacuum_1 vacuum_2 vacuum_3 mushy_1 mushy_2 mushy_3 pepper_1 pepper_2 pepper_3 hypno_1 hypno_2 hypno_3 maestro_1 maestro_2 maestro_3 dash_1 dash_2 dash_3 eagle_1 eagle_2 eagle_3 angel_2 angel_3 angel_1 angler_2 angler_3 angler_1 archer_2 archer_3 archer_1 assassin_2 assassin_3 assassin_1 banner_2 banner_3 banner_1 clock_2 clock_3 clock_1 dragon_2 dragon_3 dragon_1 drummer_2 drummer_3 drummer_1 duo_2 duo_3 duo_1 elemking_2 elemking_3 elemking_1 fatcat_2 fatcat_3 fatcat_1 frostbow_2 frostbow_3 frostbow_1 gear_2 gear_3 gear_1 heart_2 heart_3 heart_1 horn_2 horn_3 horn_1 imp_2 imp_3 imp_1 knight_2 knight_3 knight_1 lava_2 lava_3 lava_1 lucky_2 lucky_3 lucky_1 magbot_2 magbot_3 magbot_1 magcore_2 magcore_3 magcore_1 ninja_2 ninja_3 ninja_1 pyro_2 pyro_3 pyro_1 queen_2 queen_3 queen_1 rock_2 rock_3 rock_1 smith_2 smith_3 smith_1 spark_2 spark_3 spark_1 storm_2 storm_3 storm_1 titan_2 titan_3 titan_1 tower_2 tower_3 tower_1 treant_2 treant_3 treant_1 unicorn_2 unicorn_3 unicorn_1 water_2 water_3 water_1 wolf_2 wolf_3 wolf_1 yeti_2 yeti_3 yeti_1'.split(' '));
const faceURL = (id, t) => FACES.has(`${id}_${t || 1}`) ? `./assets/faces/${id}_${t || 1}.webp` : null;
let iceT = -1e9;   // 剛按下凍結的時間，用來播結冰動畫
// 解凍：每張卡碎冰四散
// 要在重畫商店之前呼叫（看目前畫面上哪些卡是冰的）
function iceShatter(q) {
  document.querySelectorAll('#track .card.frozen' + (q || '')).forEach((el, k) => {
    const r = el.getBoundingClientRect(), box = document.createElement('div'); box.className = 'ice-burst'; box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    document.body.appendChild(box); const ice = document.createElement('i'); ice.className = 'frz'; box.appendChild(ice);
    ice.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 1, transform: 'translateX(2px)', offset: .15 }, { opacity: 1, transform: 'translateX(-2px)', offset: .3 }, { opacity: 0, transform: 'scale(1.12)', offset: .45 }, { opacity: 0 }], { duration: 760, delay: k * 35, fill: 'both' });
    for (let i = 0; i < 9; i++) {
      const b = document.createElement('b'), a = i / 9 * 6.283 + Math.random() * 0.6, d = r.width * (0.5 + Math.random() * 0.5), z = 7 + Math.random() * 9;
      b.style.cssText = `width:${z}px;height:${z * 1.3}px`; box.appendChild(b);
      b.animate([{ opacity: 0, transform: `translate(${Math.cos(a) * 8}px,${Math.sin(a) * 8}px) rotate(${i * 50}deg)` }, { opacity: 1, offset: .04, transform: `translate(${Math.cos(a) * 12}px,${Math.sin(a) * 12}px) rotate(${i * 50}deg)` }, { opacity: 0, transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 26}px) rotate(${i * 50 + 220}deg)` }], { duration: 560, delay: k * 35 + 220, easing: 'cubic-bezier(.2,.7,.5,1)', fill: 'both' });
    }
    setTimeout(() => box.remove(), 1250);
  });
}
function cardHTML(id, o) {
  const d = CARD[id];
  const cost = cardCost(id, o.free, o.src === 'shop' ? o.i : -1);
  const isSpell = d.fam === 'spell';
  const cls = ['card', 'fam-' + d.fam, 'lv-' + d.lv];
  if (isSpell) cls.push('spellcard', spellKind(d));
  if (o.free) cls.push('free');
  if (o.frozen) cls.push('frozen');
  if (o.src !== 'disc' && cost > S.gold) cls.push('poor');
  if (o.src !== 'disc') { if (battleLocked(id)) cls.push(d.foe ? 'foelock' : 'blocked'); else if (d.foe) cls.push('castable'); }
  // 檢查是否能與場上貓咪合體（三階覺醒更閃亮！）或剛好差 1 隻湊滿 2/4/6 羈絆
  let mergeTag = '';
  let synTag = '';
  if (d.foe && S.phase !== 'wave' && o.src !== 'disc') mergeTag = '<span class="cast-tag lock">開戰後用</span>';
  else if (S.phase === 'wave' && o.src !== 'disc') { if (d.foe) mergeTag = '<span class="cast-tag">可施放</span>'; }
  else if (!isSpell && o.src !== 'disc') {
    const hasT2 = S.units.some(u => u.id === id && u.tier === 2);
    const hasT1 = S.units.some(u => u.id === id && u.tier === 1);
    if (hasT2) { cls.push('can-merge-t3'); mergeTag = `<span class="merge-tag">★合3階</span>`; }
    else if (hasT1) { cls.push('can-merge'); mergeTag = `<span class="merge-tag">可合體</span>`; }
  }
  let art;
  if (!isSpell && faceURL(id, 1)) {
    art = `<img class="art cat-art" src="${faceURL(id, 1)}" alt="">`;
  } else if (!isSpell && spriteOk(id + '_atk')) {
    art = `<div class="art-frame0"><img class="art-strip" style="width:${sheetFrames(SPRITES[id + '_atk']) * 100}%;transform:scale(${id === 'duo' ? 1.2 : id === 'tower' ? 1 : Math.min(1.02, (ATK_FIT[id + '_atk'] || 1.25) * 0.8).toFixed(3)});transform-origin:${50 / sheetFrames(SPRITES[id + '_atk'])}% 94%" src="${SPRITES[id + '_atk'].src}" alt=""></div>`;
  } else {
    const ak = d.sprite && spriteOk(d.sprite) ? d.sprite : (spriteOk(id + '_1') ? id + '_1' : id);
    art = spriteOk(ak) ? `<img class="art" src="${SPRITES[ak].src}" alt="">` : `<div class="emo">${d.emoji}</div>`;
  }
  const atkHTML = isSpell
    ? `<span class="atk sp">${d.badge || '法術'}</span>`
    : (d.noAttack ? '' : `<span class="atk">${Math.round(d.dmg)}</span>`);
  const famLbl = isSpell ? (spellKind(d) === 'field' ? '法術' : '強化') : d.wildFam ? '全族' : FAMILY[d.fam].name;
  return `<div class="${cls.join(' ')}" data-src="${o.src}" data-i="${o.i}" title="${d.name}">
    <span class="lv"><i>${'★'.repeat(d.lv)}</i></span><span class="fam" title="${famLbl}">${isSpell ? famLbl : FAM_CH[d.wildFam ? 'wild' : d.fam]}</span>${d.size ? `<span class="szb">${d.size[0] * d.size[1]}格</span>` : ''}${mergeTag}${synTag}
    ${art}${o.frozen ? `<i class="frz${performance.now() - iceT < 600 ? ' in' : ''}" style="--fd:${Math.round(iceT - performance.now())}ms"></i>` : ''}
    <span class="cname${d.name.length > 5 ? ' long' : ''}">${d.name}</span><span class="cdesc">${d.desc}</span>
    <span class="cost">${cost}</span>${atkHTML}</div>`;
}
let tavernDirty = false;
function renderTavern() {
  if (drag || pending) { tavernDirty = true; return; }
  tavernDirty = false;
  const parts = [];
  S.free.forEach((id, i) => parts.push(cardHTML(id, { free: true, src: 'free', i })));
  S.shop.forEach((id, i) => parts.push(id ? cardHTML(id, { src: 'shop', i, frozen: S.frozen && !(S.phase === 'wave' && CARD[id].foe) }) : `<div class="card empty">已購買</div>`));
  // 固定兩排：還沒解鎖的位置顯示幾級開放；免費卡多時自動增加欄數
  const lockAt = n => SHOP_SLOTS.findIndex(k => k > n);
  for (let k = shopSlots(S.tavernLv); k < 10 && parts.length < 10; k++) parts.push(`<div class="card locked"><i>🔒</i>廚房 Lv.${lockAt(k)}</div>`);
  const tk = $('#track'), cols = clamp(Math.ceil(parts.length / 2), 5, 9);
  tk.style.setProperty('--cols', cols); tk.style.setProperty('--vis', Math.min(cols, 6));
  const gift = giftFirst(); if (gift) { parts.push(`<div class="gift-box"><b>免費卡：先放好這張</b>${cardHTML(S.gift[0], { free: true, src: 'gift', i: 0 })}${S.gift.length > 1 ? `<em>還有 ${S.gift.length - 1} 張</em>` : ''}</div>`); tk.scrollLeft = 0; }
  tk.classList.toggle('has-gift', gift); tk.innerHTML = parts.join('');
  if (picked) setPicked(picked);
  renderButtons();
}
const BTN_ICO = {
  roll: '<svg class="bi" viewBox="0 0 48 48"><g fill="none" stroke="#5a2d06" stroke-width="10.5" stroke-linecap="round"><path d="M38 20A15 15 0 0 0 11 17"/><path d="M10 28A15 15 0 0 0 37 31"/></g><path d="M4 9l3 15 13-7z M44 39l-3-15-13 7z" fill="#5a2d06" stroke="#5a2d06" stroke-width="5" stroke-linejoin="round"/><g fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round"><path d="M38 20A15 15 0 0 0 11 17"/><path d="M10 28A15 15 0 0 0 37 31"/></g><path d="M4 9l3 15 13-7z M44 39l-3-15-13 7z" fill="#fff"/></svg>',
  star: '<svg class="bi" viewBox="0 0 48 48"><path d="M24.0 5.0L31.4 14.8L43.0 18.8L36.0 28.9L35.8 41.2L24.0 37.6L12.2 41.2L12.0 28.9L5.0 18.8L16.6 14.8z" fill="#ffe25a" stroke="#5a2d06" stroke-width="7" stroke-linejoin="round"/><path d="M24.0 5.0L31.4 14.8L43.0 18.8L36.0 28.9L35.8 41.2L24.0 37.6L12.2 41.2L12.0 28.9L5.0 18.8L16.6 14.8z" fill="#ffd93b" stroke="#ffef9e" stroke-width="2" stroke-linejoin="round"/></svg>',
  ice: '<svg class="bi" viewBox="0 0 48 48">' + ['#154a72" stroke-width="9.500', '#ffffff" stroke-width="4.500'].map(c => `<g stroke="${c}" stroke-linecap="round" fill="none">${[0, 60, 120, 180, 240, 300].map(a => `<path transform="rotate(${a} 24 24)" d="M24 24V6M24 13l-5-4M24 13l5-4"/>`).join('')}</g>`).join('') + '</svg>',
  go: '<svg class="bi" viewBox="0 0 48 48"><path d="M13 8l25 16-25 16z" fill="#fff" stroke="#6b1d0c" stroke-width="5" stroke-linejoin="round"/></svg>',
  war: '<svg class="bi" viewBox="0 0 48 48"><g stroke-linecap="round" fill="none"><path d="M9 9l26 26M39 9L13 35M30 38l8-8M10 30l8 8" stroke="#3b332c" stroke-width="10"/><path d="M9 9l26 26M39 9L13 35" stroke="#fff" stroke-width="5"/><path d="M30 38l8-8M10 30l8 8" stroke="#ffd35e" stroke-width="5"/></g></svg>',
};
const coinPill = (n, extra) => `<span class="bc"><img src="./assets/ui/ico_coin.webp" alt="金幣">${n}${extra || ''}</span>`;
function setBtn(el, html, dis, cls) {
  if (el._h !== html) { el._h = html; el.innerHTML = html; }
  el.disabled = !!dis; for (const k in cls) el.classList.toggle(k, !!cls[k]);
}
function renderButtons() {
  const prep = S.phase === 'prep', max = S.tavernLv >= 6, rc = rerollCost(), fr = freeRolls();
  setBtn($('#btnReroll'), `${BTN_ICO.roll}${fr > 1 ? `<i class="cnt">${fr}</i>` : ''}<span class="bx"><span class="bt">重刷</span>${rc ? coinPill(rc) : '<span class="bc free">免費</span>'}</span>`, !prep, { poor: prep && rc > S.gold });
  setBtn($('#btnUpgrade'), `<span class="bs">${BTN_ICO.star}<em>${max ? 6 : S.tavernLv + 1}</em></span><span class="bx"><span class="bt">${max ? '滿級' : '升等'}</span>${max ? '<span class="bc max">MAX</span>' : coinPill(S.tavernCost)}</span>`, !prep || max, { poor: prep && !max && S.tavernCost > S.gold, ready: prep && !max && S.tavernCost <= S.gold });
  setBtn($('#btnFreeze'), `${BTN_ICO.ice}<span class="bx"><span class="bt">${S.frozen ? '解凍' : '凍結'}</span></span>`, S.phase === 'clear' || S.phase === 'over', { on: S.frozen });
  setBtn($('#btnStart'), prep ? `${BTN_ICO.go}<span class="bt">開戰</span>` : `${BTN_ICO.war}<span class="bt">戰鬥中</span>`, !prep, {});
}
const RECIPES = [
  { id: 'r_hotice',   a: 'pepper',   b: 'wolf',    name: '冰火淬鍊', desc: '辣椒引爆＋冰沙豹暴擊壓制' },
  { id: 'r_vacmush',  a: 'vacuum',   b: 'mushy',   name: '毒霧漩渦', desc: '吸塵聚怪後踩滿毒菇' },
  { id: 'r_fatban',   a: 'fatcat',   b: 'banner',  name: '王室重壓', desc: '胖橘貓吃滿光環與護盾' },
  { id: 'r_chespin',  a: 'cheese',   b: 'pinball', name: '牽制彈幕', desc: '起司減速接彈珠連續彈射' },
  { id: 'r_tirmort',  a: 'tiramisu', b: 'mortar',  name: '重砲協奏', desc: '提拉米蘇加速酥皮迫擊砲' },
  { id: 'r_mirmae',   a: 'mirror',   b: 'maestro', name: '鏡光安可', desc: '指揮家讓冰晶鏡光連續觸發' },
];

function renderSynergies() {
  const box = $('#synergies');
  if (!box) return;
  const items = Object.entries(rt.syns || {}).filter(([, n]) => n >= 1).sort((a, b) => b[1] - a[1]);
  const ids = new Set(S.units.map(u => u.id));
  const activeRecipes = typeof RECIPES !== 'undefined' ? RECIPES.filter(rc => ids.has(rc.a) && ids.has(rc.b)) : [];
  const activeBoons = BOONS.filter(b => S.boons && S.boons[b.id]);

  // 1. 種族羈絆（兩欄整齊排列，顯示色點、目前層數與已啟動／下一階段效果）
  let html = `<div class="syn-sec-h">種族羈絆 <small>點擊看詳細</small></div>`;
  html += `<div class="syn-grid">` + (items.length ? items.map(([fam, n]) => {
    const info = SYN_INFO[fam]; if (!info) return '';
    const lv = n >= 6 ? 6 : n >= 4 ? 4 : n >= 2 ? 2 : 0;
    const goal = n >= 6 ? '已滿' : n >= 4 ? `${n}/6` : n >= 2 ? `${n}/4` : `${n}/2`;
    const col = FAMILY[fam] ? FAMILY[fam].color : '#8a6035';
    return `<button class="syn-card ${lv ? 'on' : ''} ${lv === 6 ? 'max' : ''}" data-fam="${fam}">
      <span class="sc-dot" style="background:${col}"></span>
      <span class="sc-n">${info.name}</span>
      <b class="sc-c">${goal}</b>
    </button>`;
  }).join('') : `<div class="syn-empty">場上還沒有貓咪</div>`) + `</div>`;

  // 2. 已拿特餐（橫向同一排顯示，清楚列出名稱）
  if (activeBoons.length) {
    html += `<div class="syn-sec-h">已拿特餐（點擊看效果）</div>`;
    html += `<div class="boon-row">` + activeBoons.map(b => {
      const cnt = S.boons[b.id];
      return `<button class="boon-tile" data-boon="${b.id}"><img src="./assets/${b.art}.webp" alt="${b.name}">${cnt > 1 ? `<em>×${cnt}</em>` : ''}<small>${b.name.slice(0, 4)}</small></button>`;
    }).join('') + `</div>`;
  }

  // 3. 聯名配方（兩隻貓咪頭像放同一排＋中文說明，一眼看懂！）
  if (activeRecipes.length) {
    html += `<div class="syn-sec-h">聯名配方（雙貓搭配加成）</div>`;
    html += `<div class="rc-list">` + activeRecipes.map(rc => {
      const fa = faceURL(rc.a, 1) || `./assets/units/${rc.a}_1.webp`;
      const fb = faceURL(rc.b, 1) || `./assets/units/${rc.b}_1.webp`;
      if (!S.seenRecipes.includes(rc.id)) {
        S.seenRecipes.push(rc.id);
        say('recipe_hit');
        toast(`✨ 觸發配方「${rc.name}」：${rc.desc}`);
      }
      return `<div class="rc-card">
        <div class="rc-pair"><img src="${fa}" alt="${CARD[rc.a].name}"><span>+</span><img src="${fb}" alt="${CARD[rc.b].name}"></div>
        <div class="rc-txt"><b>${rc.name}</b><small>${rc.desc}</small></div>
      </div>`;
    }).join('') + `</div>`;
  }

  box.innerHTML = html;
  const sb = $('#synBadge'); if (sb) sb.textContent = String(items.filter(([, n]) => n >= 2).length);
  box.querySelectorAll('.boon-tile').forEach(el => el.addEventListener('click', ev => {
    ev.stopPropagation();
    const b = BOONS.find(x => x.id === el.dataset.boon);
    if (b) toast(`${b.name}：${b.desc}`);
  }));
  box.querySelectorAll('.syn-card[data-fam]').forEach(el => el.addEventListener('click', ev => {
    ev.stopPropagation();
    sfx('place'); showDeck(el.dataset.fam);
  }));
}
function updateAfford() {
  document.querySelectorAll('#track .card[data-src]').forEach(el => {
    const src = el.dataset.src, i = +el.dataset.i;
    const id = cardList(src)[i];
    if (!id) return;
    const c = cardCost(id, src === 'free', src === 'shop' ? i : -1);
    el.classList.toggle('poor', c > S.gold);
    el.querySelector('.cost') && (el.querySelector('.cost').textContent = c);
    const lk = battleLocked(id), foe = !!CARD[id].foe; el.classList.toggle('blocked', lk && !foe); el.classList.toggle('foelock', lk && foe); el.classList.toggle('castable', !lk && foe);
  });
}
let lastHud = '';
function renderHUD() {
  const h = `${S.mode}|${S.stage}|${S.wave}|${S.hp}|${S.shield}|${S.gold}|${S.tavernLv}|${S.speed}|${S.phase}`;
  if (h === lastHud) return;
  lastHud = h;
  $('#hStage').innerHTML = `<small>${S.mode ? modeName() : `第${stLabel(S.stage)}關`}</small>${S.mode === 'endless' ? `${S.wave} 波` : `${S.wave}/${WAVES_PER_STAGE}`}`;
  $('#hHpTxt').textContent = `${Math.ceil(S.hp)}/${S.maxHp}` + (S.shield > 0 ? ` +${S.shield}盾` : '');
  $('#hHpBar').style.width = clamp(S.hp / S.maxHp, 0, 1) * 100 + '%';
  const gTxt = $('#hGoldTxt');
  if (gTxt) gTxt.textContent = S.gold;
  const lvEl = $('#hLv');
  if (lvEl && lvEl._v !== S.tavernLv) { if (lvEl._v && S.tavernLv > lvEl._v) { lvEl.classList.remove('up'); void lvEl.offsetWidth; lvEl.classList.add('up'); } lvEl._v = S.tavernLv; lvEl.textContent = `LV.${S.tavernLv}`; }
  $('#btnSpeed').textContent = `${S.speed}x`;
  renderButtons();
  updateAfford();
  if (typeof renderWavePreview === 'function') renderWavePreview();
  if (typeof renderSpellPocket === 'function') renderSpellPocket();
  if (typeof updateGateBtn === 'function') updateGateBtn();
  if (typeof updateSlotBtn === 'function') updateSlotBtn();
  if (typeof renderDpsDrawer === 'function') renderDpsDrawer();
}
function renderSkills(force) {
  const box = $('#skills');
  const kk = keeper(), ck = kk && kk.cast ? kk.id : '';
  const pkKey = Array.isArray(S.pocket) ? S.pocket.join(',') : '';
  if (!box.children.length || force || box.dataset.k !== ck || box.dataset.pk !== pkKey) {
    box.dataset.k = ck;
    box.dataset.pk = pkKey;
    const pkHtml = (Array.isArray(S.pocket) ? S.pocket : []).map((id, i) => {
      const d = CARD[id]; if (!d) return '';
      const src = d.sprite ? `./assets/ui/${d.sprite}.webp` : '';
      return `<button class="skill pocket-skill" data-pk="${i}" title="${d.name}：${d.desc}">${src ? `<img class="sico" src="${src}" alt="">` : d.emoji}<small>${d.name.slice(0, 4)}</small><span class="cd hidden"></span></button>`;
    }).join('');
    box.innerHTML = (ck ? `<button class="skill" data-fam="keeper" title="${kk.skill}"><img class="sico" src="${kFace(kk)}" alt=""><small>${kk.skill}</small><span class="cd hidden"></span></button>` : '') + SKILLS.map(s => {
      const ico = s.sprite && spriteOk(s.sprite) ? `<img class="sico" src="${SPRITES[s.sprite].src}" alt="">` : s.emoji;
      return `<button class="skill" data-fam="${s.fam}" title="${s.full}">${ico}<small>${s.name}</small><span class="cd hidden"></span></button>`;
    }).join('') + pkHtml;
    box.querySelectorAll('.skill[data-fam]').forEach(b => b.addEventListener('click', () => clickSkill(b.dataset.fam)));
    box.querySelectorAll('.skill[data-pk]').forEach(b => b.addEventListener('click', () => castPocketSpell(+b.dataset.pk)));
  }
  const rdy = !!ck && S.phase === 'wave' && !(S.skillCd.keeper > 0); $('#kAvatar').classList.toggle('ready', rdy);
  for (const b of box.children) {
    if (b.dataset.pk != null) { b.classList.remove('hidden', 'idle'); continue; }
    const fam = b.dataset.fam; if (fam === 'keeper') b.classList.toggle('ready', rdy);
    const has = fam === 'keeper' || famPresent(fam);
    b.classList.toggle('hidden', !has);
    if (!has) continue;
    const cd = S.skillCd[fam] || 0;
    const cdEl = b.querySelector('.cd');
    cdEl.classList.toggle('hidden', cd <= 0);
    if (cd > 0) cdEl.textContent = Math.ceil(cd);
    b.classList.toggle('idle', S.phase !== 'wave');
  }
}
function renderAll() { renderHUD(); renderTavern(); renderSkills(); renderOven(true); renderSynergies(); }
function afterChange() {
  computeAuras();
  if (S.phase === 'prep') save();
  renderAll();
  if (selected) showUnitInfo(selected);
}

// ---- 領主頭像 + 烤箱預熱條 ----
let lastOven = '';
function renderOven(force) {
  const k = keeper();
  const key = `${S.keeper}|${Math.floor(S.heat || 0)}|${rt.goldenT > 0 ? Math.ceil(rt.goldenT) : 0}|${map && map.name}`;
  if (!force && key === lastOven) return;
  lastOven = key;
  const av = $('#kAvatar');
  av.innerHTML = k ? `<img src="${kFace(k)}" alt="">` : '❔';
  av.title = k ? `${k.name}【${k.skill}】` : '';
  $('#ovenIco').innerHTML = spriteOk('oven') ? `<img src="${SPRITES.oven.src}" alt="">` : '🔥';
  const golden = rt.goldenT > 0;
  $('#heatFill').style.width = (golden ? 100 * rt.goldenT / GOLDEN_TIME : (S.heat || 0)) + '%';
  $('#heatTxt').textContent = golden ? `✨黃金出爐 ${Math.ceil(rt.goldenT)}s` : `烤箱預熱 ${Math.floor(S.heat || 0)}%`;
  $('#ovenBar').classList.toggle('golden', golden);
  $('#mapName').textContent = map ? map.name : '';
  $('#mapName').style.pointerEvents = 'auto';
  $('#mapName').onclick = ev => {
    ev.stopPropagation();
    if (!map || !map.terrain) return;
    const t = map.terrain, dr = $('#mapDrop');
    if (!dr) return;
    const willOpen = dr.classList.contains('hidden');
    closeTopDrops();
    if (willOpen) {
      dr.innerHTML = `<b>${map.name}・${t.label}</b><br>優勢種族：<b>${t.fams.map(f => FAMILY[f].name).join('・')}</b><br>加成：攻 +${Math.round(t.dmg * 100)}%・速 +${Math.round(t.spd * 100)}%`;
      dr.classList.remove('hidden');
    }
  };
}
function keeperCard(k, i) {
  const art = spriteOk(k.sprite) ? `<img src="${SPRITES[k.sprite].src}" alt="">` : `<span class="kemo">${k.emoji}</span>`;
  return `<button class="keeper" data-i="${i}"><div class="kart">${art}</div><div class="ktxt">
    <div class="kname">${k.name}<small>${k.type}</small></div>
    <div class="kskill">【${k.skill}】${k.desc}</div>
    <div class="kfit">適合：${k.fit}</div></div></button>`;
}
function showKeeperPicker(onDone) {
  if (S.mode === 'daily') { toast('每日挑戰的領主是固定的'); if (onDone) onDone(); return; }
  let idx = Math.max(0, KEEPERS.findIndex(k => k.id === S.keeper));
  const m = $('#modal');
  const draw = () => {
    const k = KEEPERS[idx];
    const unlocked = isKeeperUnlocked(k);
    const spriteSrc = spriteOk(k.sprite) ? SPRITES[k.sprite].src : (k.sprite.startsWith('keeper_') ? `./assets/keepers/${k.sprite}.png` : `./assets/units/${k.sprite}.webp`);
    const art = `<img class="bar-keeper-img" src="${spriteSrc}" alt="" style="${unlocked ? '' : 'filter:grayscale(.75) brightness(.7)'}">`;
    const tabs = KEEPERS.map((it, i) => {
      const ok = isKeeperUnlocked(it);
      return `<button class="bar-tab ${i === idx ? 'active' : ''} ${ok ? '' : 'locked'}" data-i="${i}"><img src="${kFace(it)}" alt=""><small>${it.name.slice(0, 2)}</small>${ok ? '' : `<span class="lock-tag">${DIA}${it.costDia}</span>`}</button>`;
    }).join('');
    showModal(`
      <div class="bar-header">
        <div class="bar-top-row"><h2>🐾 選擇你的領主</h2><span class="wallet in">${walletHTML()}</span></div>
        <p>每關結束都能回來更換領主｜星星換鑽石，再聘請新領主</p>
      </div>
      <div class="bar-stage">
        ${art}
        <div class="bar-bubble">
          <div class="bk-top"><span class="bk-name">${k.name}</span><span class="bk-type">${k.type}</span>${unlocked ? '' : `<span class="bk-type" style="background:#b57b15">🔒 ${DIA}${k.costDia} 解鎖</span>`}</div>
          <div class="bk-skill">【${k.skill}】${k.desc}</div>
          <div class="bk-fit">適合：${k.fit}</div>${k.cast ? `<div class="bk-cast">開戰後自己按：右側或左上角發光的頭像，每 ${k.cast.cd} 秒可用一次</div>` : ''}
        </div>
      </div>
      <div class="bar-footer">
        <div class="bar-tabs">${tabs}</div>
        <button class="bar-confirm ${unlocked ? '' : 'locked'}" id="btnPickKeeper">${unlocked ? `🐾 聘任「${k.name}」` : `<img class="store-i" src="./assets/ui/ico_store.webp" alt=""> 前往商城聘請 ${DIA}${k.costDia}`}</button>
      </div>`, panel => {
      panel.querySelectorAll('.bar-tab').forEach(b => b.addEventListener('click', () => {
        ensureAudio(); sfx('place');
        idx = +b.dataset.i; draw(); say('k_' + KEEPERS[idx].id);
      }));
      panel.querySelector('#btnPickKeeper').addEventListener('click', () => {
        ensureAudio();
        const chosen = KEEPERS[idx];
        if (!isKeeperUnlocked(chosen)) { { const back = () => showKeeperPicker(onDone); $('#modal').classList.remove('bar-mode'); shopTab = 'lord'; showShopItem('lord', chosen.id, back); } return; }
        setKeeper(chosen.id); S.freeReroll = true; if (S.wave === 1 && S.phase === 'prep' && !S.units.length) keeperReset();
        S.saleSlot = isKeeper('auctioneer');
        m.classList.remove('bar-mode');
        hideModal(); sfx('win');
        toast(`${chosen.emoji} ${chosen.name} 上任！【${chosen.skill}】`);
        save(); renderAll();
        if (onDone) onDone();
      });
    }, true);
    modalBack = () => { hideModal(); if (!S.keeper) setKeeper('boss'); renderAll(); if (onDone) onDone(); };
  };
  draw(); say('k_' + KEEPERS[idx].id);
}
function showKeeperInfo() {
  const k = keeper(); if (!k) return;
  const el = $('#info');
  el.innerHTML = `<b>${k.name}</b>・${k.type}<br>【${k.skill}】${k.desc}${k.cast ? '（開戰後點這個頭像，或右側的頭像按鈕施放）' : ''}<br><span class="sub">烤箱預熱：擊殺與施放技能累積熱度，滿 100% 觸發 8 秒「黃金出爐時間」（攻擊、攻速 +35%）</span>`;
  el.classList.remove('hidden');
  clearTimeout(infoTimer); infoTimer = setTimeout(() => { if (!selected) hideInfo(); }, 4500);
}

// ---- 背景音樂 (assets/audio/bgm.mp3) ----
const BGM_KEY = 'tavernDefense.bgm.v1';
const Music = { on: lsGet(BGM_KEY) !== '0', els: {}, cur: null, armed: false, duck: 0, jingle: 0 };
const TRACKS = { town: ['bgm', 0.32], lobby: ['bgm_lobby', 0.62], wind: ['bgm_wind', 0.42], night: ['bgm_night', 0.5], boss: ['bgm_boss', 0.48] };
// 大廳與地圖＝華爾滋；一二章＝甜點小鎮；三章＝疾風吉格；四五章＝月光八音盒；魔王戰＝bgm_boss
function musicScene() {
  const open = id => { const e = $(id); return e && !e.classList.contains('hidden') && !e.classList.contains('hide'); };
  if (!S || open('#splash') || open('#lobby') || open('#stageMap') || S.phase === 'clear' || S.phase === 'over' || $('#modal').classList.contains('bar-mode')) return 'lobby';
  if (S.phase === 'wave' && (waveIn() === WAVES_PER_STAGE || rt.enemies.some(e => !e.dead && e.boss))) return 'boss';
  const c = chapNow(); return c <= 2 ? 'town' : c === 3 ? 'wind' : 'night';
}
function trackEl(k) {
  if (!Music.els[k]) { const a = new Audio(`./assets/audio/${TRACKS[k][0]}.mp3`); a.loop = true; a.volume = 0; a.preload = 'auto'; Music.els[k] = a; }
  return Music.els[k];
}
function musicTick() {   // 每 0.1 秒：淡入目前場景的曲子、淡出其他
  if (!Music.armed) return;
  const now = performance.now(), quiet = !Music.on || Music.intro || document.hidden, k = musicScene(); jingleTick(quiet);
  if (k !== Music.cur && !quiet) { Music.cur = k; const a = trackEl(k); if (k !== 'town') try { a.currentTime = 0; } catch (e) { } }
  for (const n in Music.els) {
    const a = Music.els[n], want = !quiet && n === Music.cur && now > Music.jingle ? TRACKS[n][1] * Vol.m * (now < Music.duck ? 0.35 : 1) : 0;
    if (want > 0 && a.paused) a.play().catch(() => {});
    const d = want - a.volume, st = want > a.volume ? 0.045 : 0.07;
    try { a.volume = clamp(Math.abs(d) <= st ? want : a.volume + Math.sign(d) * st, 0, 1); } catch (e) { }
    if (!want && (quiet || a.volume <= 0.001 || a.volume === 1) && !a.paused) a.pause();   // iOS 不能調音量，直接停
  }
}
setInterval(musicTick, 100);
function startMusic() { Music.armed = true; if (Music.on && !document.hidden) { const k = musicScene(), a = trackEl(k); if (a.paused && performance.now() > Music.jingle) { Music.cur = k; a.play().catch(() => {}); } } }
function setMusic(on) { Music.on = on; lsSet(BGM_KEY, on ? '1' : '0'); if (on) startMusic(); musicTick(); }
function playJingle(n, ms) {
  if (!Music.on || !Music.armed) return;
  Music.jingle = performance.now() + ms; const a = new Audio(`./assets/audio/jingle_${n}.mp3`); a.volume = (n === 'win' ? 0.62 : 0.6) * Vol.m; a.play().catch(() => {}); Music.jEl = a; Music.jWin = n === 'win';
}
// 過關曲：進下一關或關掉音樂時淡出
function jingleTick(quiet) {
  const a = Music.jEl; if (!a) return;
  if (a.ended) { Music.jEl = null; Music.jingle = 0; return; }
  if (!quiet && !(Music.jWin && S && S.phase !== 'clear')) return;
  Music.jingle = 0; const v = a.volume - 0.09; if (v <= 0.02 || quiet) { a.pause(); Music.jEl = null; } else a.volume = v;
}

function showUnitInfo(u) {
  const d = CARD[u.id], st = unitStats(u);
  const extra = [];
  if (u._auraDmg) extra.push(`光環攻擊 +${Math.round(u._auraDmg * 100)}%`);
  if (u._echo) extra.push(`安可 +${Math.round(u._echo * 100) / 100} 擊`);
  if (u._auraSpd) extra.push(`光環攻速 +${Math.round(u._auraSpd * 100)}%`);
  { const c = tribeV(d, 'crit'), m = tribeV(d, 'cdmg'), a = tribeV(d, 'dmg'), s = tribeV(d, 'spd'); if (a) extra.push(`種族攻擊 +${Math.round(a * 100)}%`); if (s) extra.push(`種族攻速 +${Math.round(s * 100)}%`); if (c) extra.push(`種族暴擊率 +${Math.round(c * 100)}%`); if (m) extra.push(`種族暴傷 +${Math.round(m * 100)}%`); }
  if (u.bonusDmg) extra.push(`成長 +${fmt(u.bonusDmg)} 攻`);
  if (u.bless) extra.push(`祝福 +${Math.round(u.bless * 100)}%`);
  if (u.mags) extra.push(`🧲×${u.mags}`);
  if (u.sugar) extra.push(`🛡️糖霜盾×${u.sugar}`);
  if (u.iceT > 0) extra.push(`❄️凍結 ${u.iceT.toFixed(1)}s`);
  if (u.chillT > 0) extra.push(`🧊緩速 ${u.chillT.toFixed(1)}s`);
  if (u.weakT > 0) extra.push(`🌶️攻擊-45% ${u.weakT.toFixed(1)}s`);
  if (u.sporeT > 0) extra.push(`🌫️緩慢 ${u.sporeT.toFixed(1)}s`);
  if (u.stunT > 0) extra.push(`💫暈眩 ${u.stunT.toFixed(1)}s`);
  const skey = spriteOk(`${u.id}_${u.tier}`) ? `${u.id}_${u.tier}` : u.id;
  const thumb = faceURL(u.id, u.tier) ? `<img class="iart" src="${faceURL(u.id, u.tier)}" alt="">` : `<span class="em">${d.emoji}</span>`;
  const el = $('#info');
  const sv = sellValue(u);
  const atkTag = d.noAttack ? '✨純召喚(不普攻)' : d.leap ? '跳躍重壓' : d.charge ? '衝鋒近戰' : d.grab ? '空中抓取' : (d.attackType === 'melee' ? '⚔️近戰(1格)' : '🏹遠程(對空)');
  const terTag = hasTerrainBonus(u) ? `<br><span style="color:#2d8540"><b>🌿 地形優勢生效中！</b>（${map.terrain.label} 攻+${Math.round(map.terrain.dmg * 100)}% 速+${Math.round(map.terrain.spd * 100)}%）</span>` : '';
  const statLine = d.noAttack ? `${atkTag}・每 ${(d.summon.cd).toFixed(1)}s 召喚${d.summon.name}` : `${atkTag}・攻擊 <b>${fmt(st.dmg)}</b>・攻速 ${st.rate.toFixed(2)}/s・射程 ${st.range.toFixed(1)}`;
  el.classList.remove('low');
  el.innerHTML = `<div class="ihead">${thumb}<div><b>${d.name}</b> ${d.wildFam ? '・全族' : ''}・<span style="color:${TIER_COLOR[u.tier]}">${TIER_FRAME[u.tier]}</span><br>
    ${statLine}</div></div>
    <span class="sub">${FAMILY[d.fam].name}｜${d.desc}</span>${terTag}${extra.length ? '<br>' + extra.join('・') : ''}<br>
    <div class="info-actions"><span class="sub">擊殺 ${u.kills}${u.tier < 3 ? '・合成' + TIER_ROMAN[u.tier + 1] + '階戰力 ×' + tierGain(u.tier, u.tier + 1).toFixed(1) : ''}</span><button class="sell-btn" id="btnInfoSell">🪙 出售 +${sv}G</button></div>`;
  const sb = el.querySelector('#btnInfoSell');
  if (sb) sb.onclick = e => { e.stopPropagation(); sellUnit(u); afterChange(); };
  el.classList.remove('hidden');
}
let infoTimer = 0;
function showCardInfo(id, free) {
  const d = CARD[id];
  const el = $('#info');
  const ak = d.sprite && spriteOk(d.sprite) ? d.sprite : (spriteOk(id + '_1') ? id + '_1' : id);
  const thumb = spriteOk(ak) ? `<img class="iart" src="${SPRITES[ak].src}" alt="">` : `<span class="em">${d.emoji}</span>`;
  const atkTag = d.fam === 'spell' ? '法術卡' : (d.noAttack ? '✨純召喚(不普攻)' : d.leap ? '跳躍重壓' : d.charge ? '衝鋒近戰' : d.grab ? '空中抓取' : (d.attackType === 'melee' ? '⚔️近戰(1格)' : '🏹遠程(對空)'));
  const cost = cardCost(id, free);
  const stats = d.fam === 'spell' ? `${atkTag}・花費 ${cost}G` : (d.noAttack ? `${atkTag}・每 ${d.summon.cd}s 召喚・${cost}G` : `${atkTag}・攻擊 ${d.dmg}・攻速 ${d.rate}/s・射程 ${d.range}・${cost}G`);
  if (!Array.isArray(S.pocket)) S.pocket = [];
  const isField = d.fam === 'spell' && spellKind(d) === 'field';
  const shopIdx = isField ? (free ? S.free.indexOf(id) : S.shop.indexOf(id)) : -1;
  const pkTip = isField && shopIdx >= 0 && S.phase === 'prep' ? '<br><span class="sub">💡 拖到戰場中央「法術口袋」即可留到戰鬥中點擊右側施放！</span>' : '';
  el.classList.add('low');
  el.innerHTML = `<div class="ihead">${thumb}<div><b>${d.name}</b> ★${d.lv}<br>${stats}</div></div>
    <span class="sub">${FAMILY[d.fam].name}｜${d.desc}</span><br><span class="sub">${d.fam === 'spell' ? (isField ? '拖到戰場施放或拖進口袋' : '拖到貓咪身上') : '拖到戰場'}，或直接點目標位置${d.foe ? '（佈置時可拖進口袋留用）' : '（限佈置階段）'}</span>${pkTip}`;
  el.classList.remove('hidden');
  clearTimeout(infoTimer);
  infoTimer = setTimeout(() => { if (!selected && !tut) hideInfo(); }, 4800);
}
function hideInfo() { $('#info').classList.add('hidden'); }

function restartStage() {
  if (S.mode) { enterMode(S.mode); return; }
  const st = S.stage || 1;
  const kp = S.keeper || 'boss';
  S = newState();
  S.stage = st;
  setKeeper(kp);
  keeperReset();
  S.tavernCost = upgradeBase(1);
  S.gold = roundGold();
  resetField();
  buildMap(st - 1);
  rollShop();
  computeAuras();
  save(); renderAll(); renderSkills(true);
  toast(`🔄 已重新開始第 ${stLabel(st)} 關`);
}
function showMenu() {
  showModal(`<h2>🍺 領主喵喵：烤箱保衛戰</h2>
    <div class="help"><ul>
      <li><b>每輪 10 金幣</b>，沒用完會存入烤箱加快預熱。</li>
      <li><b>拖曳卡片</b>放貓；同名疊三隻合成三階金牌貓。</li>
      <li><b>開戰後</b>只能用發亮的對怪物法術和右側技能。</li>
      <li>不要的貓拖到底部櫃台出售。第 5 波菁英、第 10 波魔王。</li>
    </ul></div>
    ${keeper() ? `<p>本局領主：<b>${keeper().name}</b>【${keeper().skill}】<br><span style="font-size:14px">${keeper().desc}</span></p>` : ''}
    ${S.mode === 'daily' ? `<p>今日規則 <b>${dailyDef(S.modeKey).rule.n}</b>：${dailyDef(S.modeKey).rule.d}</p>` : ''}<p>最佳紀錄：<b>${S.mode === 'endless' ? `${META.endBest || 0} 波` : bestText()}</b></p>
    <div class="set-tools">
      <button class="set-tool" id="mLobby"><img src="./assets/ui/ico_home.webp" alt=""><span>返回大廳</span></button>
      <button class="set-tool" id="mSet"><img src="./assets/ui/skill_mech.webp" alt=""><span>設定</span></button>
      <button class="set-tool" id="mReset"><img src="./assets/ui/ico_reset.webp" alt=""><span>重打本關</span></button>
      <button class="set-tool primary" id="mClose"><img src="./assets/ui/ico_play.webp" alt=""><span>繼續遊戲</span></button>
    </div>
    ${S.mode ? '<div class="row" style="margin-top:6px"><button class="hbtn" id="mQuit">結束，回到主線</button></div>' : ''}`, panel => {
    panel.querySelector('#mQuit')?.addEventListener('click', () => { hideModal(); leaveMode(); showLobby(); toast('已接回主線進度'); });
    const ml = panel.querySelector('#mLobby');
    if (ml) ml.addEventListener('click', () => { hideModal(); showLobby(); });
    panel.querySelector('#mSet').addEventListener('click', () => showSettings(showMenu));
    let armed = false;
    panel.querySelector('#mReset').addEventListener('click', e => {
      const btn = e.currentTarget, sp = btn.querySelector('span');
      if (!armed) { armed = true; if (sp) sp.textContent = '再按一次確認'; return; }
      hideModal(); restartStage();
    });
    panel.querySelector('#mClose').addEventListener('click', () => { hideModal(); if (!S.keeper) showKeeperPicker(); else if (S.phase === 'clear') showStageClear(); });
  });
}

// =====================================================================
// 輸入：卡牌拖曳 / 橫向滑動 / 場上單位拖曳
// =====================================================================
const track = $('#track');
const ghost = $('#ghost');
const sellZone = $('#sellZone');

function cellAt(x, y) {
  const rect = canvas.getBoundingClientRect();
  if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return null;
  const c = Math.floor((x - rect.left - ox) / cs), r = Math.floor((y - rect.top - oy) / cs);
  return inGrid(c, r) ? { c, r } : null;
}
function inSellZone(x, y) {
  const r = sellZone.getBoundingClientRect();
  return r.width > 0 && x >= r.left - 6 && x <= r.right + 6 && y >= r.top - 30 && y <= r.bottom + 6;
}

// 合體與強化的判定放大：手指在目標附近就會自動吸過去
function snapTarget(dr, x, y) {
  const rect = canvas.getBoundingClientRect(), fx = (x - rect.left - ox) / cs, fy = (y - rect.top - oy) / cs;
  if (fx < -0.6 || fy < -0.6 || fx > COLS + 0.6 || fy > ROWS + 0.6) return null;
  const d = dr.kind === 'unit' ? null : CARD[dr.cardId], sp = d && d.fam === 'spell';
  if (sp && (spellKind(d) === 'field')) return null;
  const list = sp ? S.units.filter(u => d.spell !== 'wild' || u.tier < 3) : mergeMates(dr); let best = null, bd = 1e9;
  for (const u of list) {
    const z = sizeOf(u), dx = Math.max(0, Math.abs(fx - UX(u)) - z[0] / 2), dy = Math.max(0, Math.abs(fy - UY(u)) - z[1] / 2), q = Math.hypot(dx, dy) + Math.hypot(fx - UX(u), fy - UY(u)) * 0.01;
    if (q < bd) { bd = q; best = u; }
  }
  if (!best) return null;
  const cell = cellAt(x, y), here = cell && unitAt(cell.c, cell.r), free = cell && !here && !isPath(cell.c, cell.r) && !isBlocked(cell.c, cell.r);
  if (here && here === (dr.unit || null)) return null;
  // 強化卡吸得最遠；要放在旁邊空格時只吸一點點，才不會放不了
  const lim = sp ? 1.05 : here && here !== best ? 0.12 : free ? 0.24 : 0.7;
  return bd <= lim ? { action: sp ? 'spellUnit' : 'merge', c: best.c, r: best.r, target: best } : null;
}
const pocketZone = $('#pocketZone');
function inPocketZone(x, y) {
  if (!pocketZone || !pocketZone.classList.contains('show')) return false;
  const r = pocketZone.getBoundingClientRect();
  return x >= r.left - 12 && x <= r.right + 12 && y >= r.top - 12 && y <= r.bottom + 12;
}
function evalDrop(dr, x, y) {
  if (dr.kind === 'card' && S.phase === 'prep' && spellKind(CARD[dr.cardId]) === 'field' && inPocketZone(x, y)) return { action: 'pocket' };
  if (!(dr.kind === 'unit' && inSellZone(x, y))) { const sn = snapTarget(dr, x, y); if (sn) return sn; }
  if (dr.kind === 'unit' && inSellZone(x, y)) return { action: 'sell' };
  const cell = cellAt(x, y);
  if (!cell) return { action: 'none' };
  const { c, r } = cell;
  const t = unitAt(c, r), onPath = isPath(c, r), blk = isBlocked(c, r);
  if (dr.kind === 'unit') {
    const u = dr.unit;
    if (isBig(u) || (t && isBig(t))) {
      if (t && t !== u && t.id === u.id && t.tier + u.tier <= 3) return { action: 'merge', c, r, target: t };
      if (t && t !== u && sizeOf(t)[0] === sizeOf(u)[0] && sizeOf(t)[1] === sizeOf(u)[1]) return { action: 'swap', c, r, target: t };
      const p = (!t || t === u) && isBig(u) ? anchorFor(u.id, c, r, u) : null;
      if (p && p.c === u.c && p.r === u.r) return { action: 'none', c, r };
      return p ? { action: 'move', c: p.c, r: p.r } : { action: 'bad', c, r, reason: 'space' };
    }
    if (t === u) return { action: 'none', c, r };
    if (t) return (t.id === u.id && t.tier + u.tier <= 3) ? { action: 'merge', c, r, target: t } : { action: 'swap', c, r, target: t };
    if (onPath) return { action: 'bad', c, r, reason: 'path' };
    if (blk) return { action: 'bad', c, r, reason: blk };
    return { action: 'move', c, r };
  }
  const d = CARD[dr.cardId];
  if (d.fam === 'spell') {
    if (d.spell === 'wild') return (t && t.tier < 3) ? { action: 'spellUnit', c, r, target: t } : { action: 'bad', c, r };
    if (d.spell === 'buffUnit' || d.spell === 'sugarShield' || d.spell === 'haste' || d.spell === 'moveBag' || d.spell === 'doubleFerment') return t ? { action: 'spellUnit', c, r, target: t } : { action: 'bad', c, r };
    return { action: 'spellBoard', c, r };
  }
  if (t) {
    if (t.id === d.id && t.tier + 1 <= 3) return { action: 'merge', c, r, target: t };
    return { action: 'bad', c, r };
  }
  if (isBig(d)) { const p = anchorFor(d.id, c, r); return p ? { action: 'place', c: p.c, r: p.r } : { action: 'bad', c, r, reason: 'space' }; }
  if (onPath) return { action: 'bad', c, r, reason: 'path' };
  if (blk) return { action: 'bad', c, r, reason: blk };
  return { action: 'place', c, r };
}
const ACTION_TIP = {
  place: '放置', move: '移動', merge: '✨ 合體', swap: '交換位置',
  spellUnit: '✨ 強化這隻', spellBoard: '施放', pocket: '收進口袋', bad: '無法放置', sell: '出售',
};

let picked = null;     // 點選中的卡牌（點卡 → 點格子）
function setPicked(p) {
  picked = p;
  document.querySelectorAll('#track .card.picked').forEach(el => el.classList.remove('picked'));
  if (p) document.querySelector(`#track .card[data-src="${p.src}"][data-i="${p.index}"]`)?.classList.add('picked');
}
function startDrag(p, x, y) {
  setPicked(null);
  drag = p;
  pending = null;
  const d = p.kind === 'unit' ? CARD[p.unit.id] : CARD[p.cardId];
  const emoji = d.emoji;
  const gt = p.kind === 'unit' ? p.unit.tier : 1, isCat = p.kind === 'unit' || d.fam !== 'spell', z = sizeOf(d);
  const src = isCat ? faceURL(d.id, gt) : d.sprite && spriteOk(d.sprite) ? SPRITES[d.sprite].src : spriteOk(d.id) ? SPRITES[d.id].src : null;
  ghost.classList.toggle('gcat', isCat && !!src);
  // 拿在手上的大小＝放到場上的大小
  ghost.querySelector('.gEmo').innerHTML = src ? `<img src="${src}" alt=""${isCat ? ` style="height:${Math.round(cs * (z[0] * z[1] === 4 ? 2 : z[1] === 2 ? 1.75 : 1.02) * (1 + 0.08 * (gt - 1)))}px"` : ''}>` : emoji;
  ghost.classList.remove('hidden');
  if (p.el) p.el.classList.add('dragging');
  ghost.classList.toggle('gspell', p.kind === 'card' && d.fam === 'spell');
  ghost.classList.toggle('gfield', p.kind === 'card' && spellKind(d) === 'field');
  if (p.kind === 'card' && S.phase === 'prep' && spellKind(d) === 'field' && pocketZone) {
    pocketZone.classList.add('show');
    const sub = $('#pkZoneSub'); if (sub) sub.textContent = `目前 ${Array.isArray(S.pocket) ? S.pocket.length : 0}/2 格・戰鬥中點右側施放`;
  }
  if (p.kind === 'unit') { sellZone.classList.add('show'); sellZone.classList.toggle('mid', p.unit.r <= 1); $('#sellPrice').textContent = '+' + sellValue(p.unit); $('#sellName').textContent = d.name + ' ' + TIER_ROMAN[p.unit.tier]; }
  selected = null; hideInfo();
  moveDrag(x, y);
}
function moveDrag(x, y) {
  ghost.style.left = x + 'px'; ghost.style.top = y + 'px';
  const res = evalDrop(drag, x, y);
  drag.hover = res;
  let tip = ACTION_TIP[res.action] || '';
  if (res.action === 'bad') tip = res.reason === 'water' ? '💧 水面不能放置' : res.reason === 'mountain' ? '⛰️ 山地不能放置' : res.reason === 'path' ? '路線不能放置' : res.reason === 'space' ? '空位不夠大' : '無法放置';
  if (res.action === 'merge') { const from = res.target.tier, to = from + (drag.kind === 'unit' ? drag.unit.tier : 1); tip = `✨ 合成${TIER_ROMAN[to]}階 戰力×${tierGain(from, to).toFixed(1)}`; }
  if (res.action === 'sell') tip = '';   // 櫃台上已顯示價格
  if (drag.kind === 'card' && res.action && !['none', 'bad'].includes(res.action)) {
    const cost = cardCost(drag.cardId, drag.free, drag.src === 'shop' ? drag.index : -1);
    if (cost > S.gold) tip = `金幣不足（${cost}G）`;
  }
  ghost.querySelector('.gTip').textContent = tip; ghost.querySelector('.gTip').style.visibility = tip ? '' : 'hidden';
  sellZone.classList.toggle('hot', res.action === 'sell'); $('#sellHint').textContent = res.action === 'sell' ? '放開就成交！' : '拖到櫃台賣掉';
  if (pocketZone) pocketZone.classList.toggle('hot', res.action === 'pocket');
}
function endDrag(x, y, cancel) {
  const dr = drag;
  drag = null;
  ghost.classList.add('hidden');
  if (dr.el) dr.el.classList.remove('dragging');
  if (!cancel) performDrop(dr, x, y);
  sellZone.classList.remove('show', 'hot', 'mid');   // 先判斷放在哪裡再收起櫃台，不然量不到櫃台位置、賣不掉
  if (pocketZone) pocketZone.classList.remove('show', 'hot');
  if (tavernDirty || !cancel) renderTavern();
}
function consumeCard(dr) {
  if (dr.src === 'free' || dr.src === 'gift') cardList(dr.src).splice(dr.index, 1);
  else if (dr.src === 'shop') S.shop[dr.index] = null;
}
// 戰鬥中不能放貓、不能用強化卡，只有對怪物施放的法術可以用
const battleLocked = id => S.phase === 'wave' ? !CARD[id].foe : (!!CARD[id].foe && spellKind(CARD[id]) !== 'field');
const lockToast = () => { sfx('err'); toast(S.phase === 'wave' ? '戰鬥中只能用對怪物施放的法術' : '這張法術要等開戰後才能用，記得留金幣'); };
function takeKept(dr, u) { const k = dr.free && S.kept && S.kept[u.id]; if (k && k.length) Object.assign(u, k.shift()); }
function performDrop(dr, x, y) {
  const res = evalDrop(dr, x, y);
  if (!tutDropOk(res)) { sfx('err'); toast('放到亮起來的地方喔！'); return; }
  applyDrop(dr, res);
}
function applyDrop(dr, res) {
  if (dr.kind === 'card' && res.action === 'pocket') {
    const d = CARD[dr.cardId];
    if (!Array.isArray(S.pocket)) S.pocket = [];
    if (S.pocket.length >= 2) { sfx('err'); toast('口袋已滿（最多 2 張）'); return; }
    const cost = cardCost(dr.cardId, dr.free, dr.src === 'shop' ? dr.index : -1);
    if (S.gold < cost) { sfx('err'); toast('金幣不足'); return; }
    S.gold -= cost;
    if (dr.src === 'shop' && dr.index === 0 && S.saleSlot) S.saleSlot = false;
    consumeCard(dr);
    S.pocket.push(dr.cardId);
    sfx('coin');
    toast(`已收進法術口袋：「${d.name}」（點右側直接施放）`);
    save(); renderAll(); renderSkills(true);
    return;
  }
  if (dr.kind === 'card' && CARD[dr.cardId].foe && S.phase !== 'wave') { lockToast(); return; }
  if (dr.kind === 'card' && battleLocked(dr.cardId)) { lockToast(); return; }
  if (dr.kind === 'unit') {
    const u = dr.unit;
    if (S.phase === 'wave') { toast('戰鬥中不能移動貓咪，下一輪佈置階段再調整'); return; }   // 拖到一半開戰也不行
    if (res.action === 'sell') sellUnit(u);
    else if (res.action === 'move') { u.c = res.c; u.r = res.r; sfx('place'); }
    else if (res.action === 'swap') { const t = res.target; [t.c, u.c] = [u.c, t.c]; [t.r, u.r] = [u.r, t.r]; sfx('place'); }
    else if (res.action === 'merge') mergeUnits(res.target, u);
    else if (res.action === 'bad') { sfx('err'); toast(res.reason === 'water' ? '💧 水面不能放置貓咪' : res.reason === 'mountain' ? '⛰️ 山地不能放置貓咪' : res.reason === 'space' ? '🐾 大貓咪需要更大的空位' : '路線上不能放置單位'); }
    afterChange();
    return;
  }
  if (!res.action || res.action === 'none') return;
  if (res.action === 'bad') {
    sfx('err');
    toast(res.reason === 'water' ? '💧 水面不能放置貓咪' : res.reason === 'mountain' ? '⛰️ 山地不能放置貓咪' : res.reason === 'space' ? '🐾 大貓咪需要更大的空位' : dr.cardId === 'golddough' ? '請拖到「小」或「中」的貓咪身上' : CARD[dr.cardId].fam === 'spell' ? '請拖到場上單位上' : '這格不能放置');
    return;
  }
  const d = CARD[dr.cardId];
  const cost = cardCost(dr.cardId, dr.free, dr.src === 'shop' ? dr.index : -1);
  if (S.gold < cost) { toast('金幣不足'); sfx('err'); return; }
  S.gold -= cost;
  if (dr.src === 'shop' && dr.index === 0 && S.saleSlot) S.saleSlot = false;
  consumeCard(dr); trk(d.fam === 'spell' ? 'spell' : 'buy');
  if (cost > 0) sfx('buy');
  if (isKeeper('boss')) {
    S.bossBuyCnt = (S.bossBuyCnt || 0) + 1;
    if (S.bossBuyCnt >= 3) { S.bossBuyCnt = 0; gainGold(1); toast('😺 批發優惠：購滿 3 張返還 +1G！'); }
  }
  // 異瞳伯爵：購買 >=5G 高費卡時隨機貓咪永久 +2 攻
  if (isKeeper('auctioneer') && cost >= 5 && S.units.length) {
    const pickU = pick(S.units); pickU.bonusDmg += 2;
    addFloat(UX(pickU), pickU.r + 0.15, '👑拍賣+2攻', '#ffe07a', 12);
  }
  const back = dr.free && S.kept && S.kept[d.id] && S.kept[d.id].length > 0;   // 被怪物退回的貓，重放不再觸發登場效果
  switch (res.action) {
    case 'place': {
      const u = makeUnit(d.id, res.c, res.r); u.flash = 0.4; u.paid = cost; takeKept(dr, u);
      S.units.push(u); sfx('card'); speak(u);
      if (isKeeper('twins') && !S.twinUsed) { S.twinUsed = true; addFreeCard(d.id); toast(`👯 買一送一：再送一張「${d.name}」！`); }
      rt.fx.push({ type: 'ring', x: UX(res), y: UY(res), r: 0.2, max: 0.8, t: 0.35, T: 0.35, color: '#ffffff' });
      if (d.battlecry) {
        let hit = 0;
        for (const b of S.units) if (b !== u && nearU(b, u)) { b.bonusDmg += d.battlecry; addFloat(UX(b), b.r + 0.2, `戰吼+${d.battlecry}攻`, '#ffe48a', 12); hit++; }
        if (hit) toast(`🐾 戰吼：強化 ${hit} 隻鄰格貓咪 +${d.battlecry} 攻`);
      }
      if (d.fam === 'elem' || d.wildFam) elemGrow();
      if (!back) starCry(u);
      break;
    }
    case 'merge': {
      const nu = makeUnit(d.id, -1, -1); nu.paid = cost; takeKept(dr, nu);
      mergeUnits(res.target, nu);
      if (d.fam === 'elem' || d.wildFam) elemGrow();
      if (!back) starCry(res.target);
      break;
    }
    case 'spellUnit': castSpellOnUnit(d, res.target); break;
    case 'spellBoard': castSpellBoard(d, res.c, res.r); break;
  }
  afterChange();
}

// 卡牌軌道：智慧觸控判斷
track.addEventListener('pointerdown', e => {
  ensureAudio();
  const el = e.target.closest('.card');
  if (!el || drag) return;
  if (giftFirst() && el.dataset.src !== 'gift') { sfx('err'); toast(`先把免費的「${CARD[S.gift[0]].name}」放到場上`); const q = track.querySelector('.gift-box'); if (q) { q.classList.remove('nudge'); void q.offsetWidth; q.classList.add('nudge'); } return; }
  if (el.classList.contains('locked')) { toast('🔒 升級廚房就能多一張卡'); return; }
  if (el.classList.contains('empty')) return;
  const src = el.dataset.src, index = +el.dataset.i;
  const cardId = cardList(src)[index];
  if (!cardId) return;
  if (battleLocked(cardId)) { showCardInfo(cardId, src !== 'shop'); lockToast(); return; }
  pending = { kind: 'card', el, src, index, cardId, free: src !== 'shop', x0: e.clientX, y0: e.clientY, mouse: e.pointerType === 'mouse', scroll0: track.scrollLeft, moved: false, id: e.pointerId };
  if (pending.mouse) e.preventDefault();
  try { track.setPointerCapture(e.pointerId); } catch (err) { }
});
canvas.addEventListener('pointerdown', e => {
  ensureAudio();
  if (drag) return;
  const cell = cellAt(e.clientX, e.clientY);
  if (picked) {
    const pk = picked; setPicked(null); hideInfo();
    const id = cardList(pk.src)[pk.index];
    if (cell && id === pk.cardId) { performDrop(pk, e.clientX, e.clientY); return; }
  }
  const u = cell && unitAt(cell.c, cell.r);
  if (u) {
    pending = { kind: 'unit', unit: u, x0: e.clientX, y0: e.clientY, moved: false, id: e.pointerId };
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { }
  } else { selected = null; hideInfo(); }
});
window.addEventListener('pointermove', e => {
  if (drag) { e.preventDefault(); moveDrag(e.clientX, e.clientY); return; }
  if (!pending || e.pointerId !== pending.id) return;
  const dx = e.clientX - pending.x0, dy = e.clientY - pending.y0;
  if (pending.kind === 'card') {
    if (pending.scrolling) { track.scrollLeft = pending.scroll0 - dx; return; }
    const canScroll = track.scrollWidth > track.clientWidth + 6;
    // 往戰場方向移動就拿起卡牌；只有卡牌超出畫面時，橫移才是捲動
    if (canScroll ? (dy < -9 && Math.abs(dy) > Math.abs(dx) * 0.6) : Math.hypot(dx, dy) > 9) {
      startDrag({ kind: 'card', el: pending.el, src: pending.src, index: pending.index, cardId: pending.cardId, free: pending.free }, e.clientX, e.clientY);
    } else if (canScroll && Math.abs(dx) > 9) { pending.moved = true; pending.scrolling = true; }
  } else if (pending.kind === 'unit') {
    if (Math.hypot(dx, dy) > 8) {
      if (S.phase === 'wave') { pending = null; sfx('err'); toast('戰鬥中不能移動貓咪，下一輪佈置階段再調整'); if (tavernDirty) renderTavern(); }
      else startDrag({ kind: 'unit', unit: pending.unit }, e.clientX, e.clientY);
    }
  }
}, { passive: false });
window.addEventListener('pointerup', e => {
  if (drag) { endDrag(e.clientX, e.clientY, false); return; }
  if (!pending || e.pointerId !== pending.id) return;
  const p = pending; pending = null;
  if (p.kind === 'unit') { selected = p.unit; showUnitInfo(p.unit); sfx('place'); }
  else if (p.kind === 'card' && !p.moved && !p.scrolling) {
    // 點選模式：再點一次取消
    const same = picked && picked.src === p.src && picked.index === p.index;
    setPicked(same ? null : { kind: 'card', src: p.src, index: p.index, cardId: p.cardId, free: p.free });
    if (same) hideInfo(); else showCardInfo(p.cardId, p.free);
  }
  if (tavernDirty) renderTavern();
});
window.addEventListener('pointercancel', () => {
  if (drag) endDrag(0, 0, true);
  pending = null;
  if (tavernDirty) renderTavern();
});
track.addEventListener('wheel', e => {
  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { track.scrollLeft += e.deltaY; e.preventDefault(); }
}, { passive: false });
document.addEventListener('contextmenu', e => e.preventDefault());

$('#btnStart').addEventListener('click', startWave);
$('#btnSpeed').addEventListener('click', () => { S.speed = S.speed >= 3 ? 1 : S.speed + 1; renderHUD(); save(); });
$('#btnMenu').addEventListener('click', () => { ensureAudio(); showMenu(); });
$('#btnReroll').addEventListener('click', () => { ensureAudio(); reroll(); });
$('#btnUpgrade').addEventListener('click', () => { ensureAudio(); upgradeTavern(); });
$('#btnFreeze').addEventListener('click', () => { ensureAudio(); toggleFreeze(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    save();
    if (S && S.phase === 'wave' && !paused) { paused = true; const b = $('#btnMenu'); if (b) b.dataset.autopaused = '1'; }
  } else if (S && paused && $('#modal').classList.contains('hidden') && $('#btnMenu')?.dataset.autopaused === '1') {
    paused = false; delete $('#btnMenu').dataset.autopaused; toast('▶️ 已恢復戰鬥');
  }
  musicTick();
});
$('#kAvatar').addEventListener('click', () => { ensureAudio(); const k = keeper(); if (k && k.cast && S.phase === 'wave') { const cd = S.skillCd.keeper || 0; if (cd > 0) toast(`${k.skill}：還要 ${Math.ceil(cd)} 秒`); else clickSkill('keeper'); } else showKeeperInfo(); });

// =====================================================================
// 存檔／讀檔：自動存檔之外，另有 3 個手動欄位，也能匯出成檔案搬到別台裝置
// =====================================================================
const SLOT_KEY = n => `tavernDefense.slot${n}.v1`;
const packSave = () => { save(); return { app: 'tavern-defense', v: 1, t: Date.now(), meta: META, best: lsGet(BEST_KEY), state: JSON.parse(lsGet(S.mode ? CAMP_KEY : SAVE_KEY) || 'null') }; };
const readSlot = n => { try { const d = JSON.parse(lsGet(SLOT_KEY(n)) || 'null'); return d && d.meta ? d : null; } catch (e) { return null; } };
const saveOK = d => d && d.app === 'tavern-defense' && d.meta && Array.isArray(d.meta.unlocked);
function applySave(d) {
  if (!saveOK(d)) { sfx('err'); toast('這不是本遊戲的存檔'); return false; }
  lsSet(META_KEY, JSON.stringify(d.meta)); META = loadMeta(); META.tut = 1; saveMeta();
  if (d.best) lsSet(BEST_KEY, String(d.best));
  lsDel(CAMP_KEY); if (d.state) lsSet(SAVE_KEY, JSON.stringify(d.state)); else lsDel(SAVE_KEY);
  loadIntoGame();
  return true;
}
function loadIntoGame() {
  S = load() || newState();
  if (!S.keeper) setKeeper('boss');
  if (!S.shop.some(Boolean) && !S.free.length) rollShop();
  Object.assign(rt, { enemies: [], allies: [], projs: [], fx: [], floats: [], later: [], parts: [], queue: [], overT: 0, rallyT: 0, goldenT: 0, feast: null });
  buildMap(S.stage - 1); relocateUnits(); mapCh = 0; selected = null; hideInfo(); setPicked(null);
  computeAuras(); resize(); renderAll(); renderSkills(true); updateSplashStars();
}
function showSaves(onBack) {
  const cur = (META && META.activeSlot >= 1 && META.activeSlot <= 3) ? META.activeSlot : 1;
  if (META.activeSlot !== cur) { META.activeSlot = cur; saveMeta(); }
  // 確保目前使用中的存檔格有最新自動存檔
  save();
  const info = d => {
    const st = d.state, tm = new Date(d.t), z = n => String(n).padStart(2, '0');
    return `<b>${st ? `第 ${stLabel(st.stage)} 關・第 ${st.wave} 波` : '尚未開局'}</b><small>${STAR}${d.meta.stars}・${DIA}${d.meta.dia || 0}・領主 ${d.meta.unlocked.length} 位・${tm.getMonth() + 1}/${tm.getDate()} ${z(tm.getHours())}:${z(tm.getMinutes())}</small>`;
  };
  showModal(`<h2>存檔（3 格自動存檔）</h2><p>目前使用的欄位會自動存檔，切換欄位即可遊玩不同進度。</p>
    <div class="slots">${[1, 2, 3].map(n => {
      const d = readSlot(n), isCur = n === cur;
      return `<div class="slot ${isCur ? 'active' : ''}"><i>${n}</i><div class="sl-t">${d ? info(d) : '<b>空的存檔格</b><small>切換後會從頭開始</small>'}</div><span class="sl-b">${isCur ? '<span class="sl-cur">使用中</span>' : `<button class="hbtn start" data-use="${n}">${d ? '切換' : '開新檔'}</button>`}</span></div>`;
    }).join('')}</div>
    <div class="row"><button class="hbtn" id="svOut">匯出檔案</button><button class="hbtn" id="svIn">匯入檔案</button></div>
    <p class="sl-n">換手機、清除瀏覽器資料之前，記得先匯出檔案。</p>
    <input type="file" id="svFile" accept=".json,application/json" hidden>
    <button class="big start hbtn" id="svBack">返回</button>`, panel => {
    const back = () => { hideModal(); if (onBack) onBack(); }; modalBack = back;
    const done = msg => { hideModal(); $('#stageMap').classList.add('hidden'); showLobby(); sfx('levelup'); toast(msg); };
    panel.querySelectorAll('[data-use]').forEach(b => b.addEventListener('click', () => {
      const n = +b.dataset.use;
      // 先自動存回原本欄位
      lsSet(SLOT_KEY(cur), JSON.stringify(packSave()));
      const d = readSlot(n);
      if (d && saveOK(d)) {
        d.meta.activeSlot = n;
        applySave(d);
        done(`已切換到存檔格 ${n}！`);
      } else {
        lsDel(SAVE_KEY); lsDel(CAMP_KEY); lsDel(BEST_KEY);
        META = Object.assign(loadMeta(), { stars: 0, dia: 0, totalEarned: 0, stageBest: {}, stageScores: {}, maxUnlockedStage: 1, unlocked: ['boss', 'pastry', 'cashier'], seenEnemies: [], activeSlot: n, tut: 1, diffAsked: 1 });
        saveMeta();
        S = newState(); setKeeper('boss'); keeperReset(); resetField(); rollShop(); buildMap(0); computeAuras(); save();
        done(`已在存檔格 ${n} 開啟新進度！`);
      }
    }));
    panel.querySelector('#svOut').addEventListener('click', () => {
      const a = document.createElement('a'), d = new Date(); a.href = URL.createObjectURL(new Blob([JSON.stringify(packSave())], { type: 'application/json' }));
      a.download = `領主喵喵存檔_${d.getMonth() + 1}月${d.getDate()}日.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('存檔檔案已匯出');
    });
    const f = panel.querySelector('#svFile');
    panel.querySelector('#svIn').addEventListener('click', () => f.click());
    f.addEventListener('change', () => { const r = new FileReader(); r.onload = () => { let d = null; try { d = JSON.parse(r.result); } catch (e) { } if (applySave(d)) done('存檔已匯入！'); }; if (f.files[0]) r.readAsText(f.files[0]); });
    panel.querySelector('#svBack').addEventListener('click', back);
  });
}

// =====================================================================
// 返回鍵：回到上一步，不離開遊戲（網頁與安裝版共用）
// 每次點畫面時補滿瀏覽紀錄，按返回就用掉一格，再由遊戲決定要關哪一層
// =====================================================================
const BACK_N = 12;
let backSkip = false;
function fillBack(e) {
  // 只在玩家真的碰到畫面時補紀錄。程式自己點按鈕時補的話，瀏覽器會把整段紀錄當成垃圾跳過，下次按返回就直接關頁
  if (e && (!e.isTrusted || (navigator.userActivation && !navigator.userActivation.isActive))) return;
  try { let n = (history.state && history.state.td) || 0; if (!history.state || history.state.td == null) history.replaceState({ td: 0 }, ''); while (n < BACK_N) history.pushState({ td: ++n }, ''); } catch (e) { }
}
function initBack() {
  try { if (!history.state || history.state.td == null) history.replaceState({ td: 0 }, ''); } catch (e) { return; }
  window.addEventListener('click', fillBack, true);
  window.addEventListener('pointerup', fillBack, true);
  window.addEventListener('popstate', e => {
    if (backSkip) { backSkip = false; return; }
    if (goBack()) return;
    askLeave();   // 已在封面，沒有上一步了：問要不要離開，不直接關頁
  });
}
function askLeave() {
  showModal('<h2>要離開遊戲嗎？</h2><p>進度已經自動存好了。</p><div class="row"><button class="hbtn" id="lvGo">離開</button><button class="hbtn start" id="lvStay">繼續玩</button></div>', panel => {
    modalBack = hideModal;
    panel.querySelector('#lvStay').onclick = hideModal;
    panel.querySelector('#lvGo').onclick = () => {
      hideModal(); save(); const n = (history.state && history.state.td) || 0; history.go(-n - 1);   // 回到進遊戲之前的那一頁
      setTimeout(() => { if (document.hidden) return; if (n > 0) { backSkip = true; history.go(-n); } toast('再按一次返回鍵就會離開'); }, 500);
    };
  });
}
function goBack() {
  if (gateNow) return true;   // 載入中
  const iv = $('#intro'); if (iv && !iv.classList.contains('hidden')) { iv.click(); return true; }
  if (tut) { toast('教學進行中，可以按右上角「跳過教學」'); return true; }
  if (drag) { endDrag(0, 0, true); return true; }
  const m = $('#modal');
  if (!m.classList.contains('hidden')) {
    if (modalBack) { modalBack(); return true; }
    const b = m.querySelector('#btnBackCodex, #btnShopBack, #btnDeckClose, #btnCloseDetail, #btnCodexClose, #btnShareClose, #siX, #mClose, #slotClose, #wheelClose, #setX, #svBack, #fsSkip');
    if (b) b.click();
    else if (S.phase === 'clear') { hideModal(); showLobby(); }
    else toast('請先選一個');
    return true;
  }
  const dropOpen = ['#ovenDrop', '#mapDrop', '#synergies', '#pocketDrop', '#dpsDrawer'].some(sel => {
    const el = $(sel); return el && !el.classList.contains('hidden');
  });
  if (dropOpen) { closeTopDrops(); return true; }
  const open = q => { const e = $(q); return e && !e.classList.contains('hidden') && !e.classList.contains('hide'); };
  if (open('#stageMap')) { hideStageMap(); return true; }
  if (open('#splash')) return false;
  if (open('#lobby')) { hideLobby(); $('#splash').classList.remove('hide'); updateSplashStars(); return true; }
  if (picked || selected || !$('#info').classList.contains('hidden')) { setPicked(null); selected = null; hideInfo(); return true; }
  save(); showLobby(); return true;
}

// =====================================================================
// 全螢幕與安裝到桌面
// =====================================================================
const ICO_FULL = '<svg class="svi" viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>', ICO_INST = '<svg class="svi" viewBox="0 0 24 24"><path d="M12 3v11M7 10l5 5 5-5M4 17v4h16v-4"/></svg>';
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), isPhone = isIOS || /Android/i.test(navigator.userAgent);
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
const fsOK = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled) && !standalone();
function toggleFull() {
  const d = document, r = d.documentElement;
  if (fsEl()) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
  if (!fsOK()) { showInstall(); return; }
  try { const p = (r.requestFullscreen || r.webkitRequestFullscreen).call(r, { navigationUI: 'hide' }); if (p && p.then) p.then(() => { try { const l = screen.orientation && screen.orientation.lock && screen.orientation.lock('portrait'); l && l.catch(() => {}); } catch (e) { } }).catch(() => toast('這個瀏覽器不能開全螢幕，請改用「安裝到桌面」')); } catch (e) { toast('這個瀏覽器不能開全螢幕，請改用「安裝到桌面」'); }
}
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; screenBtns(); });
window.addEventListener('appinstalled', () => { installEvt = null; toast('安裝完成！之後從桌面圖示就能玩'); screenBtns(); });
function doInstall() { if (!installEvt) { showInstall(); return; } const e = installEvt; installEvt = null; e.prompt(); e.userChoice.finally(screenBtns); }
// 判斷手機系統與瀏覽器，給對應的安裝步驟
const UA = navigator.userAgent;
const inApp = /\bLine\//i.test(UA) ? 'LINE' : /FBAN|FBAV|FB_IAB/.test(UA) ? 'Facebook' : /Instagram/.test(UA) ? 'Instagram' : /MicroMessenger/.test(UA) ? '微信' : '';
const osKey = isIOS ? 'ios' : isPhone ? 'android' : 'pc';
const browserName = inApp ? inApp + ' 內建瀏覽器' : /CriOS|(?:Chrome\/)(?!.*(?:Edg|OPR|SamsungBrowser))/.test(UA) ? 'Chrome' : /SamsungBrowser/.test(UA) ? '三星瀏覽器' : /Edg/.test(UA) ? 'Edge' : /FxiOS|Firefox/.test(UA) ? 'Firefox' : /Safari/.test(UA) ? 'Safari' : '瀏覽器';
const INS_IC = {
  share: '<svg viewBox="0 0 24 24"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>', add: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><path d="M12 5v.01M12 12v.01M12 19v.01" stroke-width="4.5"/></svg>', dotsH: '<svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4.5"/></svg>', globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/></svg>',
  down: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 7v6M9 10.500l3 3 3-3M8 21h8"/></svg>', ok: '<svg viewBox="0 0 24 24"><path d="M4 13l5 5L20 6"/></svg>', app: '<img src="./icons/icon-192.png" alt="">' };
const INSTALL = {
  ios: [['globe', '用 <b>Safari</b> 打開遊戲網址。用 Chrome 也可以，步驟一樣'], ['share', '點<b>分享</b>按鈕：Safari 在畫面最下方中間；找不到就先點右下角「⋯」。Chrome 在網址列右邊'], ['add', '選單往下滑，點「<b>加入主畫面</b>」'], ['ok', '點右上角「<b>加入</b>」（或「新增」）'], ['app', '回到桌面，點「<b>領主喵喵</b>」圖示就能玩']],
  android: [['globe', '用 <b>Chrome</b> 打開遊戲網址'], ['dots', '點右上角的「<b>⋮</b>」（三個點）'], ['add', '點「<b>安裝應用程式</b>」；有些手機寫「<b>加到主畫面</b>」'], ['ok', '跳出視窗後點「<b>安裝</b>」，等幾秒'], ['app', '回到桌面，點「<b>領主喵喵</b>」圖示就能玩；桌面沒看到就找應用程式清單']],
  pc: [['globe', '用 <b>Chrome</b> 或 <b>Edge</b> 打開遊戲網址'], ['down', '點網址列最右邊的<b>安裝</b>圖示（螢幕加箭頭）'], ['ok', '點「<b>安裝</b>」'], ['app', '桌面會出現「<b>領主喵喵</b>」圖示，點兩下就能玩']],
};
const GAME_URL = 'https://cardgame.pcman5566.workers.dev/', gameUrl = () => /^https/.test(location.protocol) ? location.origin + '/' : GAME_URL;
const shareLink = () => gameUrl() + '?openExternalBrowser=1';   // LINE 看到這個參數會直接用手機瀏覽器打開
const EXT_NAME = isIOS ? 'Safari' : 'Chrome';
const canExt = isPhone && !standalone() && (!!inApp || (osKey === 'android' && browserName !== 'Chrome'));
function openOutside() {
  const u = gameUrl(), h = u.replace(/^https:\/\//, '');
  setTimeout(() => { if (!document.hidden) { copyUrl(); toast(`沒有自動打開嗎？網址已複製，到 ${EXT_NAME} 貼上就能玩`); } }, 2200);
  if (inApp === 'LINE') location.href = u + '?openExternalBrowser=1&t=' + Date.now();
  else if (isIOS) location.href = 'x-safari-https://' + h;
  else location.href = `intent://${h}#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u)};end`;
}
// 從 LINE、FB、IG 點進來：先問要不要換到手機瀏覽器（LINE 會自動跳一次）
function outsideGate() {
  if (/openExternalBrowser/.test(location.search) && !inApp) { try { history.replaceState(null, '', location.pathname); } catch (e) { } }
  if (!inApp || !isPhone) return false;
  const g = document.createElement('div'); g.id = 'extGate';
  g.innerHTML = `<div><img src="./icons/icon-192.png" alt=""><h2>用 ${EXT_NAME} 玩更順</h2><p>現在是在 ${inApp} 裡面打開的，畫面比較小，也不能安裝到桌面。</p><button class="hbtn start" id="egGo">用 ${EXT_NAME} 打開</button><button class="hbtn" id="egStay">先在這裡玩</button></div>`;
  $('#app').appendChild(g);
  g.querySelector('#egGo').onclick = () => { ensureAudio(); sfx('place'); openOutside(); };
  g.querySelector('#egStay').onclick = () => { ensureAudio(); g.remove(); bootLoad(); };
  if (inApp === 'LINE' && !/openExternalBrowser/.test(location.search)) location.replace(shareLink());
  return true;
}
async function copyUrl() {
  const u = gameUrl();
  try { await navigator.clipboard.writeText(u); toast('網址已複製，貼到瀏覽器打開'); } catch (e) { const t = document.createElement('textarea'); t.value = u; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); toast('網址已複製，貼到瀏覽器打開'); } catch (x) { toast(u); } t.remove(); }
}
function showInstall(tab) {
  const wasLobby = !$('#lobby').classList.contains('hidden'), k = typeof tab === 'string' ? tab : osKey, main = isIOS ? 'Safari' : 'Chrome';
  showModal(`<h2>安裝到桌面</h2><p class="in-det">你的裝置：<b>${{ ios: 'iPhone／iPad', android: 'Android 手機', pc: '電腦' }[osKey]}・${browserName}</b></p>
    <div class="in-tabs">${[['ios', 'iPhone'], ['android', 'Android'], ['pc', '電腦']].map(([a, n]) => `<button data-k="${a}" class="${a === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    ${inApp && k === osKey ? `<p class="in-warn">現在是在 ${inApp} 裡面打開的，這裡不能安裝。按「用 ${main} 打開」就會直接換過去。</p>` : ''}${SFX_LOCAL ? '<p class="in-warn">現在是電腦裡的檔案版本，要從遊戲網址打開才能安裝。</p>' : ''}
    <ol class="ins2">${INSTALL[k].map(([i, t]) => `<li><i class="ic">${INS_IC[i]}</i><span>${t}</span></li>`).join('')}</ol>
    <p class="sl-n">裝好後沒有網址列、畫面更大，沒網路也能玩。進度會留在原本的瀏覽器，換過去前可以先用「存檔」匯出。</p>
    <div class="in-act"><button class="hbtn" id="inCopy">複製網址</button>${(canExt || SFX_LOCAL) && k === osKey ? `<button class="hbtn start" id="inOut">${SFX_LOCAL ? '打開網路版' : `用 ${main} 打開`}</button>` : ''}${installEvt && k === osKey ? '<button class="hbtn start" id="inNow">直接安裝</button>' : ''}<button class="hbtn start" id="inBack">知道了</button></div>`, panel => {
    const back = () => { hideModal(); if (wasLobby) paused = true; }; modalBack = back;
    panel.querySelector('#inBack').addEventListener('click', back); panel.querySelector('#inCopy').addEventListener('click', copyUrl);
    panel.querySelector('#inOut')?.addEventListener('click', () => SFX_LOCAL ? window.open(GAME_URL, '_blank') : openOutside());
    panel.querySelector('#inNow')?.addEventListener('click', () => { back(); doInstall(); });
    panel.querySelectorAll('.in-tabs button').forEach(b => b.addEventListener('click', () => showInstall(b.dataset.k)));
  });
}
function screenBtns() {
  const f = $('#btnSplashFull'), i = $('#btnSplashInstall'); if (!f) return;
  f.classList.toggle('hidden', !fsOK()); f.querySelector('b').textContent = fsEl() ? '離開全螢幕' : '全螢幕玩'; i.classList.toggle('hidden', standalone());
}
['fullscreenchange', 'webkitfullscreenchange'].forEach(t => document.addEventListener(t, () => { screenBtns(); setTimeout(resize, 120); }));

// =====================================================================
// 新手教學：一步一步，只能點亮起來的地方，隨時可跳過
// =====================================================================
let tut = null;
const PREP = '佈置階段', WAR = '戰鬥階段', LOB = '大廳';
const tutCard = (id, q) => () => { const i = S.shop.indexOf(id), el = i >= 0 && document.querySelector(`#track .card[data-src="shop"][data-i="${i}"]`); return el && q ? el.querySelector(q) : el; };
const tutKi = () => { const b = document.querySelector('.bar-tab.active'); return b ? +b.dataset.i : -1; };
const TUT_STEPS = [
  { say: '我是三花大領主。世界上最後一座烤箱就在我們城裡，餓瘋的怪物要來偷吃。跟我一起守住它！', next: '好，開始！' },
  { skip: () => standalone() || !fsOK(), say: '想要畫面更大，可以打開全螢幕，不用安裝。封面和選單裡也找得到這個按鈕。', x: { full: () => fsEl() ? '離開全螢幕' : '打開全螢幕' }, next: '下一步' },
  { skip: standalone, say: () => `也可以安裝到桌面，像 App 一樣玩。你用的是 <b>${{ ios: 'iPhone', android: 'Android', pc: '電腦' }[osKey]}</b>，之後在封面點「安裝到桌面」，會一步一步教你。`, x: { inst: () => installEvt ? '現在安裝' : '' }, next: '下一步' },
  { ph: LOB, say: '先選一位<b>領主</b>。<b>每位領主的能力都不一樣</b>，選對了會輕鬆很多。點我看看有誰。', at: '#btnLobbyKeeper', done: () => $('#modal').classList.contains('bar-mode') },
  { on: () => { tut.seen = new Set(); tut.order = [0, 1, 2]; tut.stepK = 0; tut.kNow = -1; },
    tick: () => {
      const i = tutKi();
      if (i >= 0 && i !== tut.kNow) {
        tut.kNow = i;
        if (i === tut.order[tut.stepK]) { tut.seen.add(i); tut.stepK++; tutDraw(); }
        if (tut.seen.size >= 3) { setTimeout(() => { if (tut && tut.s && tut.s.orderDone) tutNext(); }, 700); }
      }
    },
    orderDone: true, top: true, ph: LOB,
    say: () => {
      if (tut.seen.size >= 3) return '三位領主都看完了！接下來選一位出發。';
      const target = tut.order[tut.stepK] ?? 0, k = KEEPERS[target];
      return `先認識 <b>3 位免費領主</b>（${tut.seen.size}/3）！請依序點擊 <b>${k.name}</b> 的頭像。`;
    },
    at: () => { const target = tut.order[Math.min(tut.stepK, 2)]; return document.querySelector(`.bar-tab[data-i="${target}"]`); },
    click: false,
    nextIf: () => tut.seen.size >= 3 ? '下一步' : '' },
  { ph: LOB, say: '有鑽石數字的領主還沒解鎖。<b>過關拿星星，10 顆星換 1 顆鑽石</b>，就能聘請他們。這次先選我，點我的頭像。', at: '.bar-tab[data-i="0"]', click: true },
  { ph: LOB, say: '我的能力是<b>省錢</b>：升級廚房便宜 1 金幣，每買 3 張卡再送 1 金幣。很適合新手，按下面聘任我！', at: '#btnPickKeeper', done: () => $('#modal').classList.contains('hidden') },
  { ph: LOB, say: '接著選關卡，點「關卡地圖」。', at: '#btnLobbyStage', done: () => !$('#stageMap').classList.contains('hidden') },
  { ph: LOB, say: '從第一關開始。過關就會打開下一關。', at: () => document.querySelector('.snode[data-st="1"]'), done: () => !!$('#siGo') },
  { ph: LOB, say: '準備好就出發！', at: '#siGo', done: () => $('#stageMap').classList.contains('hidden') && $('#modal').classList.contains('hidden') },
  { on: () => { S.gold = 10; S.shop = ['archer', 'archer', 'archer', 'potion', 'imp']; S.free = []; S.gift = []; S.units = []; S.frozen = false; S.speed = 1; afterChange(); renderHUD(); },
    say: '怪物會沿著路走向城堡。這條是<b>城堡血量</b>，歸零就輸了。撐過 10 波就過關！', at: '#hHp', next: '知道了' },
  { say: '每一波分成兩個階段：<br><b>1. 佈置階段</b>：買貓、放貓、合體，慢慢來沒有時間限制。<br><b>2. 戰鬥階段</b>：貓咪自動打怪，你可以放法術。', next: '了解' },
  { ph: PREP, say: '這是金幣。<b>每一波都會給你 10 枚</b>。沒用完的金幣會<b>自動存入烤箱加快預熱</b>，每剩 1G 加 10% 預熱！', at: '#hGold', next: '知道了' },
  { ph: PREP, say: '下面是商店。卡片<b>左上角金色數字</b>是價格，這隻要 2 枚金幣。', at: tutCard('archer', '.cost'), next: '下一步' },
  { ph: PREP, say: '<b>紅色數字</b>是攻擊力，越大越痛。', at: tutCard('archer', '.atk'), next: '下一步' },
  { ph: PREP, say: '上面的<b>星星</b>是等級。星星越多，貓咪越厲害。', at: tutCard('archer', '.lv'), next: '下一步' },
  { ph: PREP, say: '想知道貓咪會什麼？<b>點一下卡片</b>看看。', at: tutCard('archer'), done: () => !$('#info').classList.contains('hidden') },
  { ph: PREP, say: '這裡會寫技能、射程和攻擊速度。場上的貓也可以點。', at: '#info', next: '看懂了' },
  { on: () => { hideInfo(); setPicked(null); }, ph: PREP, say: '現在<b>把貓咪拖到亮起來的格子</b>。也可以先點卡片，再點格子。', card: 'archer', cell: () => tut.spot, done: () => S.units.length > 0 },
  { ph: PREP, say: '拖<b>同一隻貓</b>疊上去就會合體，變成二階，更強！', card: 'archer', cell: () => S.units[0], done: () => S.units[0] && S.units[0].tier >= 2 },
  { ph: PREP, say: '再疊一隻就是<b>三合一</b>，變成最強的三階金牌貓！', card: 'archer', cell: () => S.units[0], done: () => S.units[0] && S.units[0].tier >= 3 },
  { wait: () => !!document.querySelector('#modal .disc-item'), ph: PREP, say: '三合一的獎勵：<b>免費送一張高一級的貓咪</b>，三選一！', at: '#modal .disc', done: () => $('#modal').classList.contains('hidden') },
  { skip: () => !S.gift.length, ph: PREP, say: '免費卡會<b>浮在牌堆中央</b>。要先把它放到場上，才能拿別的卡。', card: 'gift', cell: () => S.gift.length ? anyFit(S.gift[0], S.units[0]) : null, done: () => !S.gift.length },
  { ph: PREP, say: '紫色的是<b>強化卡</b>。拖到貓咪身上，攻擊力永久增加。不用很準，靠近就會吸過去。', card: 'potion', cell: () => S.units[0], done: () => !S.shop.includes('potion') },
  { on: () => { S.gold = Math.max(S.gold, S.tavernCost); afterChange(); }, ph: PREP, say: '<b>升等廚房</b>的好處：商店多一張卡，還會出現更多星的貓咪。按下去！', at: '#btnUpgrade', done: () => S.tavernLv >= 2 },
  { on: () => { S.gold = Math.max(S.gold, 3); afterChange(); tut.shop0 = S.shop.join(); }, ph: PREP, say: '沒有想要的貓？花 <b>1 枚金幣重刷</b>，整排商店換新的。', at: '#btnReroll', done: () => S.shop.join() !== tut.shop0 },
  { on: () => { S.shop[0] = 'frosttrap'; S.gold = Math.max(S.gold, 1); afterChange(); }, ph: PREP, say: '有想要的卡但錢不夠？按<b>凍結</b>，這排卡會結冰留到下一輪，開始選卡時自動解凍。', at: '#btnFreeze', done: () => S.frozen },
  { ph: PREP, say: '不要的貓可以賣掉換金幣。<b>按住場上的貓，拖到上面的櫃台</b>試試看！這次只是練習，不會真的賣掉。', sell: true, on: () => { hideInfo(); tutCounter(true); }, tick: () => tutCounter(true), done: () => tut.sold },
  { on: () => tutCounter(false), ph: PREP, say: '就是這樣！剛才是練習，<b>貓咪還在場上</b>。平常賣掉，貓咪就會真的離開，換成金幣。', at: () => null, cellAt: () => S.units[0], next: '知道了' },
  { on: () => { if (!S.shop.includes('frosttrap')) S.shop[0] = 'frosttrap'; S.gold = Math.max(S.gold, 1); afterChange(); }, ph: PREP, say: '這張是<b>範圍／戰鬥法術</b>。按住它<b>拖到戰場中央的「法術口袋」存起來</b>，戰鬥中就能隨時從右側施放！', at: tutCard('frosttrap'), card: 'frosttrap', pocketTut: true, done: () => Array.isArray(S.pocket) && S.pocket.includes('frosttrap') },
  { ph: PREP, say: '存進口袋了！<b>右邊已經出現「冰霜陷阱」小圖</b>，準備好就按「<b>開戰</b>」！', at: '#btnStart', done: () => S.phase === 'wave' },
  { ph: WAR, say: '貓咪會自動打怪。覺得太慢可以<b>加速</b>，按一下變 2 倍，再按 3 倍。', at: '#btnSpeed', done: () => S.speed > 1 },
  { wait: () => S.phase !== 'wave' || rt.enemies.filter(e => !e.dead && e.d > 3).length >= 2, free: true, hint: '等怪物走近一點…' },
  { on: () => { paused = true; }, skip: () => S.phase !== 'wave' || !(Array.isArray(S.pocket) && S.pocket.includes('frosttrap')), ph: WAR, say: '怪物來了！<b>直接點擊右側的「冰霜陷阱」小圖</b>，把牠們凍住！', at: () => document.querySelector('#skills .skill.pocket-skill') || document.querySelector('#skills'), click: true, done: () => !(Array.isArray(S.pocket) && S.pocket.includes('frosttrap')) },
  { on: () => { paused = false; }, wait: () => S.phase !== 'wave', free: true, hint: '打完這一波就回到佈置階段' },
  { ph: PREP, say: '守住了！又回到佈置階段，金幣也<b>重新變成 10 枚</b>。之後就是重複這兩個階段，撐過 10 波。', at: '#hGold', next: '了解' },
  { say: '小提醒：第 5 波有菁英，第 10 波有魔王。<b>星星可以到「商城」換鑽石、買造型</b>，每天還有任務和簽到可以拿獎勵。祝你守城順利！', next: '開始玩！' },
];
function startTutorial(replay) {
  if (S.mode) leaveMode();
  hideModal();
  tut = { i: -1, replay, keep: replay ? packSave() : null, spot: null };
  $('#stageMap').classList.add('hidden'); mapCh = 1;
  $('#splash').classList.add('hide'); showLobby();
  loadGate([...tutNeed(), ...stageNeed()], 250);
  $('#tut').className = ''; tutNext();
}
function tutEnd(skipped) {
  const t = tut; tut = null; $('#tut').className = 'hidden'; $('#tut').innerHTML = '';
  setPicked(null); hideInfo(); tutCounter(false);
  const first = !META.tut; META.tut = 1;
  if (t.replay && t.keep) {   // 重看教學：進度還原成教學前
    lsSet(SAVE_KEY, JSON.stringify(t.keep.state)); hideModal(); loadIntoGame(); showLobby(); saveMeta(); toast('教學結束，進度已還原'); return;
  }
  if (!skipped && first) { META.stars += 3; META.totalEarned += 3; sfx('levelup'); toast('完成教學，獲得 3 顆星！'); }
  saveMeta(); updateSplashStars(); renderLobby();
  if ($('#lobby').classList.contains('hidden') && $('#modal').classList.contains('hidden')) paused = false;
}
function tutNext() {
  if (!tut) return;
  tut.i++; const s = TUT_STEPS[tut.i];
  if (!s) { tutEnd(false); return; }
  if (s.skip && s.skip()) { tutNext(); return; }
  tut.s = s; tut.ready = !s.wait; tut.t0 = performance.now(); tut.clicked = false;
  if (!tut.spot && s.cell) { const p = anyFit('archer', tutSpotNear()); tut.spot = p || { c: 2, r: 4 }; }
  if (s.on) s.on();
  tutDraw(); tutTick();
}
// 教學放貓的格子：挑最靠近路線中段的空格
function tutSpotNear() { const p = pathPoint(map.len * 0.45); return { c: clamp(Math.round(p.x), 0, COLS - 1), r: clamp(Math.round(p.y), 0, ROWS - 1) }; }
function tutDraw() {
  const s = tut.s, box = $('#tut'), vis = x => x.say && !(x.x && x.skip()), all = TUT_STEPS.filter(vis).length, k = TUT_STEPS.slice(0, tut.i + 1).filter(vis).length;
  box.className = s.free || !tut.ready ? 'free' : '';
  box.innerHTML = `<div class="tu-hole a"></div><div class="tu-hole b"></div><svg class="tu-dim"><defs><mask id="tuM"><rect width="100%" height="100%" fill="#fff"/><rect class="m1" rx="14" fill="#000"/><rect class="m2" rx="10" fill="#000"/></mask></defs><rect width="100%" height="100%" fill="rgba(20,10,4,.72)" mask="url(#tuM)"/></svg>
    ${s.free && s.hint ? `<div class="tu-hint">${s.hint}</div>` : ''}${s.say && tut.ready ? `<div class="tu-say"><img src="./assets/keepers/face/boss.webp" alt=""><div>${s.ph ? `<em class="tu-ph ${s.ph === '戰鬥階段' ? 'war' : ''}">${s.ph}</em>` : ''}<div class="tu-p">${typeof s.say === 'function' ? s.say() : s.say}</div><span>${k}/${all}</span>${s.next || (s.nextIf && s.nextIf()) ? `<button class="hbtn start" id="tuNext">${s.next || s.nextIf()}</button>` : ''}${s.x ? Object.keys(s.x).map(k => s.x[k]() ? `<button class="hbtn tu-x" data-x="${k}">${s.x[k]()}</button>` : '').join('') : ''}</div></div>` : ''}
    <button class="hbtn" id="tuSkip">跳過教學</button>
    <svg class="tu-hand" viewBox="0 0 48 48"><path d="M17 5c3-1 5 1 6 4l3 10 3-1c2-1 4 0 5 2l1 0c2-1 4 0 5 2 3 0 4 2 5 5l1 6c1 6-2 10-8 12l-5 1c-5 1-8 0-11-3l-9-9c-3-3-1-7 3-6l5 2-7-18c-1-3 0-6 3-7z" fill="#fff8e6" stroke="#5a2d06" stroke-width="3" stroke-linejoin="round"/></svg>`;
}
const rectOf = el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
// 櫃台平常拖曳時才出現，教學這一步讓它一直開著
function tutCounter(on) {
  const z = $('#sellZone'), u = S.units[0]; if (!on || !u) { z.classList.remove('show', 'hot'); return; }
  if (!drag && !z.classList.contains('show')) { z.classList.add('show'); $('#sellPrice').textContent = '+' + sellValue(u); $('#sellName').textContent = CARD[u.id].name + ' ' + TIER_ROMAN[u.tier]; $('#sellHint').textContent = '拖到櫃台賣掉'; }
}
function tutTargets() {
  const s = tut.s, out = [];
  if (s.at) { const el = typeof s.at === 'function' ? s.at() : $(s.at); if (el) out.push(Object.assign(rectOf(el), { el })); }
  if (s.at2) { const el = $(s.at2); if (el) out.push(Object.assign(rectOf(el), { el })); }
  const cellRect = q => { const b = canvas.getBoundingClientRect(); return { x: b.left + PX(q.c), y: b.top + PY(q.r), w: cs, h: cs, cell: true }; };
  if (s.cellAt && s.cellAt()) out.push(cellRect(s.cellAt()));
  if (s.sell && S.units[0]) {
    const sb = !drag && !$('#info').classList.contains('hidden') && $('#btnInfoSell');   // 先點貓咪再按出售也可以
    if (sb) out.push(Object.assign(rectOf(sb), { el: sb })); else out.push(cellRect(S.units[0]), rectOf($('#sellZone')));
  }
  if (s.card) {
    const gf = s.card === 'gift', i = gf ? S.gift.length - 1 : S.shop.indexOf(s.card), el = i >= 0 && document.querySelector(gf ? '#track .gift-box .card' : `#track .card[data-src="shop"][data-i="${i}"]`);
    if (el) out.push(Object.assign(rectOf(el), { el }));
    const q = s.cell(), b = canvas.getBoundingClientRect(), pad = s.loose ? cs * 0.9 : 0;
    tut.cell = q; if (q) out.push({ x: b.left + PX(q.c) - pad, y: b.top + PY(q.r) - pad, w: cs + pad * 2, h: cs + pad * 2, cell: true });
  }
  return out;
}
function tutTick() {
  if (!tut) return;
  const s = tut.s, box = $('#tut');
  if (!tut.ready) { if (s.wait()) { if (s.free) { tutNext(); return; } tut.ready = true; tutDraw(); } requestAnimationFrame(tutTick); return; }
  if (s.tick) s.tick();
  if ((s.done && s.done()) || tut.clicked) { sfx('coin'); tutNext(); return; }
  const o = box.getBoundingClientRect(), T = tutTargets(), P = 5; tut.rects = T;
  ['a', 'b'].forEach((k, i) => {
    const h = box.querySelector('.tu-hole.' + k), m = box.querySelector('.m' + (i + 1)), r = T[i];
    h.style.display = r ? '' : 'none';
    const q = r ? [r.x - o.left - P, r.y - o.top - P, r.w + P * 2, r.h + P * 2] : [0, 0, 0, 0];
    h.style.cssText += `;left:${q[0]}px;top:${q[1]}px;width:${q[2]}px;height:${q[3]}px`;
    m.setAttribute('x', q[0]); m.setAttribute('y', q[1]); m.setAttribute('width', q[2]); m.setAttribute('height', q[3]);
  });
  // 跳過按鈕不要蓋住要按的東西
  { const k = box.querySelector('#tuSkip'); if (k) k.classList.toggle('low', T.some(r => r.y - o.top < 52 && r.x - o.left + r.w > o.width - 112)); }
  // 說明框避開亮起來的地方
  const sayEl = box.querySelector('.tu-say');
  if (sayEl) {
    const H = o.height, h = sayEl.offsetHeight; let best = 60, bs = -1e9;
    for (let y = 56; y <= H - h - 14; y += 12) { let ov = 0; for (const r of T) ov += Math.max(0, Math.min(y + h + 12, r.y - o.top + r.h) - Math.max(y - 12, r.y - o.top)); const sc = -ov * 50 - Math.abs(y + h / 2 - H * 0.42); if (sc > bs) { bs = sc; best = y; } }
    sayEl.style.top = (s.top ? 56 : best) + 'px';
  }
  const hand = box.querySelector('.tu-hand');
  if (T.length && !s.next) {
    const mid = r => [r.x - o.left + r.w / 2, r.y - o.top + r.h / 2], a = mid(T[0]), t = (performance.now() - tut.t0) / 1000; let x = a[0], y = a[1], z = 1;
    if (T[1]) { const b = mid(T[1]), p = (t % 1.9) / 1.9, e = p < 0.18 ? 0 : p > 0.8 ? 1 : (q => q * q * (3 - 2 * q))((p - 0.18) / 0.62); x = a[0] + (b[0] - a[0]) * e; y = a[1] + (b[1] - a[1]) * e; z = p < 0.18 || p > 0.88 ? 1 : 0.86; hand.style.opacity = p > 0.94 ? 0 : 1; }
    else z = 1 - 0.13 * Math.max(0, Math.sin(t * 6));
    hand.style.display = drag ? 'none' : ''; hand.style.transform = `translate(${x - 12}px,${y - 4}px) scale(${z})`;
  } else hand.style.display = 'none';
  requestAnimationFrame(tutTick);
}
// 教學中擋掉亮區以外的所有操作
function tutGuard(e) {
  if (!tut) return;
  const el = e.target;
  if (el && el.closest && el.closest('#tuNext')) { if (e.type === 'click') { e.stopImmediatePropagation(); ensureAudio(); sfx('place'); tutNext(); } return; }
  if (el && el.closest && el.closest('.tu-x')) { if (e.type === 'click') { e.stopImmediatePropagation(); if (el.closest('.tu-x').dataset.x === 'full') toggleFull(); else doInstall(); setTimeout(() => tut && tut.s.x && tutDraw(), 700); } return; }
  if (el && el.closest && el.closest('#tuSkip')) { if (e.type === 'click') { e.stopImmediatePropagation(); tutEnd(true); } return; }
  if (e.type === 'pointerup' || tut.s.free || !tut.ready && tut.s.free) return;
  const s = tut.s, inside = tut.ready && !s.next && (tut.rects || []).some(r => e.clientX >= r.x - 4 && e.clientX <= r.x + r.w + 4 && e.clientY >= r.y - 4 && e.clientY <= r.y + r.h + 4);
  if (inside && !(e.type === 'pointerdown' && drag)) { if (e.type === 'click' && s.click) tut.clicked = true; return; }
  e.stopImmediatePropagation(); e.preventDefault();
}
['pointerdown', 'click', 'dblclick', 'touchstart', 'mousedown'].forEach(t => window.addEventListener(t, e => { if (t === 'pointerdown' || t === 'click') tutGuard(e); else if (tut && !(e.target.closest && e.target.closest('#tut'))) { if (t === 'dblclick') { e.stopImmediatePropagation(); e.preventDefault(); } } }, { capture: true, passive: false }));
window.addEventListener('keydown', e => { if (tut && !(e.target.closest && e.target.closest('#tut'))) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
// 教學中只能放到指定的格子
const tutDropOk = res => {
  if (tut && tut.s.sell) return res.action === 'sell';
  if (tut && tut.s.pocketTut) return res.action === 'pocket';
  if (!tut || !tut.s.card) return true;
  const q = tut.cell; if (!q || !res.action || res.action === 'none' || res.action === 'bad') return false;
  return tut.s.loose ? res.action === 'spellBoard' : res.c === q.c && res.r === q.r;
};

// =====================================================================
// 主迴圈
// =====================================================================
let last = performance.now(), uiTimer = 0;
function loop(now) {
  // 效能守門：手機跟不上時自動減少粒子
  Perf.ms += (Math.min(100, now - last) - Perf.ms) * 0.04; Perf.cap = Perf.ms > 27 ? 140 : Perf.ms > 21 ? 260 : 420;
  // 連續 3 秒低於約 35 格才降一級解析度（2.5 → 2 → 1.5）
  Perf.slow = Perf.ms > 28 && !paused && S.phase === 'wave' ? Perf.slow + (now - last) : 0;
  if (Perf.slow > 3000 && Math.min(devicePixelRatio || 1, Perf.dprCap) > 1.5) { Perf.dprCap = Math.min(devicePixelRatio, Perf.dprCap) > 2 ? 2 : 1.5; Perf.slow = 0; resize(); }
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!paused && S.phase === 'wave') {
    for (let i = 0; i < S.speed; i++) { update(dt); if (S.phase !== 'wave') break; }
  }
  if (!paused) updateVisual(dt * (S.phase === 'wave' ? S.speed : 1));
  render();
  uiTimer += dt;
  if (uiTimer > 0.15) {
    uiTimer = 0;
    renderHUD(); renderSkills(); renderOven(); if (metaDirty && ++metaDirty > 14) flushMeta();
    if (S.angelPick > 0 && !paused && !discoverQueue) openAngel();
    if (S.boonDue && !S.angelPick && onStage() && S.phase === 'prep' && !paused && !drag && !discoverQueue && $('#modal').classList.contains('hidden')) openBoon();
    if (selected && S.phase === 'wave') showUnitInfo(selected);
  }
  requestAnimationFrame(loop);
}

function showLobby() {
  if (!S.keeper) { setKeeper('boss'); renderAll(); }
  renderLobby();
  const lb = $('#lobby');
  if (lb) lb.classList.remove('hidden');
  renderLobby();
  paused = true;
  setTimeout(lobbyGreet, 450);
}
function hideLobby() {
  const lb = $('#lobby');
  if (lb) lb.classList.add('hidden');
  paused = false;
  stageGate();
}
function renderLobby() {
  const k = keeper() || KEEPERS[0];
  const st = $('#lobbyStars'); if (st) st.innerHTML = `${STAR} ${META.stars}`;
  const dj = $('#lobbyDia'); if (dj) dj.innerHTML = `${DIA} ${META.dia}`; lobbyDots();
  const bs = $('#lobbyBest'); if (bs) bs.textContent = `🏆 最高 ${bestText()}`;
  const sg = $('#lobbyStageTag'); if (sg) sg.textContent = '關卡地圖';
  const ki = $('#lobbyKeeperImg');
  if (ki) ki.src = spriteOk(k.sprite) ? SPRITES[k.sprite].src : (k.sprite.startsWith('keeper_') ? `./assets/keepers/${k.sprite}.png` : `./assets/units/${k.sprite}.webp`);
  const kn = $('#lobbyKeeperName'); if (kn) kn.textContent = k.name;
  const pl = $('#btnLobbyPlay .play-lbl');
  if (pl) pl.innerHTML = `${S.units.length || S.wave > 1 ? '繼續守塔' : '開始守塔'}<small>${S.mode ? modeName() : `第 ${stLabel(S.stage)} 關 ${MAPS[subOf(S.stage) - 1].name}`}・第 ${S.wave} 波</small>`;
  const ks = $('#lobbyKeeperSkill'); if (ks) ks.textContent = `${k.skill}｜${k.desc}`;
  fillMotes(document.querySelector('#lobby .motes'), 16);
  { const lb = $('#lobby'), b = lb.getBoundingClientRect(), W = b.width || innerWidth, H = b.height || innerHeight, q = coverPos({ x: 50, y: 66.6 }, W, H), el = $('#btnLobbyKeeper');
    el.style.top = q.y + 'px'; if (ki) ki.style.height = Math.min(H * 0.36, W * 0.72) + 'px'; }
}
function tierSummary(d, tier) {
  const tm = TIER_MUL[tier];
  const dmg = Math.round(d.dmg * tm * (d.tm ? d.tm[tier] : 1) * 10) / 10;
  const rate = Math.round(d.rate * (1 + 0.12 * (tier - 1)) * 100) / 100;
  const range = Math.round((d.range + 0.25 * (tier - 1)) * 100) / 100;
  const sp = [];
  if (d.summon) {
    const hp = Math.round(d.summon.hp * SUMMON_MUL[tier]);
    const dps = Math.round(d.summon.dps * SUMMON_MUL[tier]);
    const cd = Math.round(d.summon.cd * (tier === 3 ? 0.78 : 1) * 10) / 10;
    const sName = tier === 3 && d.summon.sprite === 'gingerbread' ? '黃金薑餅將軍'
      : tier === 3 && d.summon.sprite === 'ally_knight' ? '聖殿黃金騎士'
      : tier === 3 && d.summon.sprite === 'ally_angel' ? '熾天使守護靈' : d.summon.name;
    const extra = tier === 3 && d.summon.sprite === 'gingerbread' ? '・登場擊退'
      : tier === 3 && d.summon.sprite === 'ally_knight' ? '・主堡盾+2'
      : tier === 3 && d.summon.sprite === 'ally_angel' ? '・主堡盾+3' : '';
    return {
      stats: [`血 ${hp}`, `傷 ${dps}/s`, `同時 ${d.summon.max} 隻`, ...(d.summon.boom ? [`爆炸 ${Math.round(hp * d.summon.boom * [0, 1, 0.7, 0.35][tier])}`] : [])],
      special: `每 ${cd}s 召喚【${sName}】${extra}${d.purify ? `・每 ${d.purify}s 淨化鄰格` : ''}${d.lead ? Object.keys(d.lead).map(k => `・領隊：${LEAD_TXT[k]} +${Math.round(d.lead[k] * LEAD_MUL[tier] * 100)}%`).join('') : ''}`
    };
  }
  if (d.freeze) {
    const fm = tier === 3 ? d.freeze.m3 || 1.65 : (tier === 2 ? 1.25 : 1);
    const ft = Math.round(d.freeze.t * fm * 100) / 100;
    const fr = Math.round((d.freeze.r + (tier === 3 ? 0.65 : (tier === 2 ? 0.25 : 0))) * 100) / 100;
    sp.push(`冰凍 ${ft}s（範圍 ${fr}格）`);
  }
  if (d.slow) {
    const p = Math.round(Math.min(75, d.slow.p * 100 + (tier === 3 ? 12 : 0)));
    const t = Math.round(d.slow.t * (tier === 3 ? 1.6 : (tier === 2 ? 1.2 : 1)) * 10) / 10;
    sp.push(`減速 ${p}% ${t}s${tier === 3 ? '＋附帶冰凍 0.75s' : ''}`);
  }
  if (d.burn) sp.push(`灼燒 ${Math.round(d.burn * tm * (tier === 3 ? 1.45 : 1))}/s（${tier === 3 ? 4.5 : 2.8}s）`);
  if (d.poison) sp.push(`劇毒疊加（${tier === 3 ? 5.5 : 4.0}s${tier === 3 ? '・強化' : ''}）`);
  if (d.chain) sp.push(`連鎖電擊 ${d.chain + (tier === 3 ? 3 : tier - 1)} 目標`);
  if (d.emp) sp.push(`每 ${tier === 3 ? Math.max(2, d.emp - 1) : d.emp} 擊釋放 EMP 碎盾`);
  if (d.splash) sp.push(`範圍爆炸 ${Math.round((d.splash + (tier === 3 ? 0.55 : (tier === 2 ? 0.2 : 0))) * 100) / 100}格`);
  if (d.exec) sp.push(`斬殺 ≤${tier === 3 ? 25 : Math.round(d.exec * 100)}% 小怪`);
  if (d.kb) sp.push(`擊退 ${Math.round(d.kb * (tier === 3 ? 1.55 : 1) * 100) / 100}格`);
  if (d.stack) sp.push(`連打同一隻每下 +${Math.round(d.stack.p * 100)}% 傷（最多 +${Math.round(d.stack.p * d.stack.max * 100)}%）`);
  if (d.bolt) sp.push(`每 ${d.bolt.cd}s 落雷 ${d.bolt.n + tier - 1} 隻（全地圖）`);
  if (d.warp) sp.push(`每 ${tier === 3 ? d.warp.cd * 0.75 : d.warp.cd}s 全場減速 ${Math.round(d.warp.p * 100)}%`);
  if (d.crit) sp.push(`暴擊 ${Math.round((d.crit.p + (tier === 3 ? 0.15 : 0)) * 100)}% ×${d.crit.mul + (tier === 3 ? 0.5 : 0)}${d.crit.cold ? `（對緩速怪 ${Math.round((d.crit.cold + (tier === 3 ? 0.15 : 0)) * 100)}%）` : d.crit.toxic ? `（對中毒怪 ${Math.round((d.crit.toxic + (tier === 3 ? 0.15 : 0)) * 100)}%）` : ''}`);
  else if (tier === 3) sp.push(`金牌暴擊 22% ×1.75`);
  if (d.aura) {
    const af = AURA_MUL[tier];
    const parts = [];
    if (d.aura.dmg) parts.push(`攻+${Math.round(d.aura.dmg * af * 100)}%`);
    if (d.aura.encore) { const v = d.aura.encore * [0, 1, 1.7, 2.6][tier]; parts.push(v < 1 ? `${Math.round(v * 100)}% 機率再打一次` : `每擊再多打 ${Math.floor(v)}～${Math.ceil(v)} 次`); };
    if (d.aura.spd) parts.push(`速+${Math.round(d.aura.spd * af * 100)}%`);
    sp.push(`光環 ${parts.join(' ')}`);
  }
  if (d.grantShield) sp.push(`開戰鄰格獲 ${tier === 3 ? 2 : 1} 層糖霜盾`);
  if (d.antiAir) sp.push('對空 +30%');
  if (d.purify) sp.push(`淨化鄰格異常`);
  if (d.shred) sp.push(`破甲 ${tier === 3 ? 4.5 : 3.0}s`);
  if (d.pct) sp.push(`最大血量 +${Math.round(d.pct * PCT_MUL[tier] * 100)}%`);
  if (d.toxin) sp.push(`中毒 ${Math.round(d.toxin.dps * [0, 1, 1.9, 3.2][tier] * 10) / 10}＋血量 ${Math.round(d.toxin.pct * [0, 1, 1.5, 2.2][tier] * 1000) / 10}%/s（最多 5 層）`);
  if (d.plant) sp.push(`每 ${Math.round(d.plant.cd * (tier === 3 ? 0.7 : 1) * 10) / 10}s 種毒菇，最多 ${d.plant.max} 朵`);
  if (d.suck) sp.push(`每 ${d.suck.cd * (tier === 3 ? 0.75 : 1)}s 吸怪（${Math.round((d.suck.r + 0.35 * (tier - 1)) * 100) / 100}格）・易傷 ${2 + tier}s`);
  if (d.detonate) sp.push(`引爆灼燒 ×${Math.round(d.detonate * [0, 1, 1.15, 1.35][tier] * 100) / 100}`);
  if (d.charm) sp.push(`催眠 ${CHARM.n[tier]} 隻・小怪 ${CHARM.t[tier]}s${tier > 1 ? `・菁英 ${CHARM.elite[tier]}s` : ''}${tier > 2 ? `・魔王 ${CHARM.boss[tier]}s` : ''}`);
  if (d.lead) for (const k in d.lead) if (k !== 'venom') sp.push(`領隊：${['hp', 'sdmg', 'burn'].includes(k) ? '' : FAMILY[d.fam].name + '族'}${LEAD_TXT[k]} +${Math.round(d.lead[k] * LEAD_MUL[tier] * 100)}%`);
  if (d.battlecry) sp.push(`戰吼：鄰格永久 +${d.battlecry} 攻`);
  if (d.forge) sp.push(`每波結束鄰格永久 +${d.forge * tier} 攻，機械族全場 +${2 * tier}`);
  return { stats: [`⚔ ${dmg}`, `⚡ ${rate}/s`, `◎ ${range}格`], special: sp.join('・') || d.desc };
}

function showCatDetail(id) {
  const c = CARD[id];
  if (!c) return;
  const typeLbl = c.noAttack ? '✨純召喚' : c.leap ? '跳躍重壓' : c.charge ? '衝鋒近戰' : c.grab ? '空中抓取' : (c.attackType === 'melee' ? '⚔近戰' : '🏹遠程');
  const rows = [1, 2, 3].map(t => {
    const info = tierSummary(c, t);
    const src = faceURL(c.id, t) || `./assets/units/${c.id}_${t}.webp`;
    const badge = t === 1 ? '銅牌 1階' : (t === 2 ? '銀牌 2階' : '金牌 3階・覺醒');
    return `<div class="tier-row t${t}">
      <img src="${src}" alt="">
      <div class="tier-body">
        <div class="tier-head"><span class="tier-badge">${badge}</span>${t === 3 ? '<span>★ 大幅強化</span>' : ''}</div>
        <div class="tier-stats">${info.stats.map(s => `<span>${s}</span>`).join('')}</div>
        <div class="tier-special">${info.special}</div>
      </div>
    </div>`;
  }).join('');
  showModal(`
    <div class="codex-bar">
      <h2 style="margin-bottom:2px;font-size:18px">${c.name}</h2>
      <p style="font-size:13.5px;color:#7d5429">★${c.lv}・${c.cost}G・${c.wildFam ? '全族通用' : FAMILY[c.fam].name + '族'}・${typeLbl}</p>
    </div>
    ${c.cry ? `<div class="cry-box"><b>${c.cry}</b><span>${c.desc.split('｜')[0]}</span></div>` : ''}
    ${masteryHTML(id)}
    <div class="cat-detail">${rows}</div>
    <div class="codex-foot" style="display:flex;gap:8px;justify-content:center">
      <button class="big hbtn" id="btnBackCodex" style="width:46%">← 返回圖鑑</button>
      <button class="big start hbtn" id="btnCloseDetail" style="width:46%">關閉</button>
    </div>`, panel => {
    panel.scrollTop = 0;
    panel.querySelector('#msGet')?.addEventListener('click', () => { claimCat(id); showCatDetail(id); });
    panel.querySelector('#btnBackCodex').addEventListener('click', () => showCodex());
    panel.querySelector('#btnCloseDetail').addEventListener('click', closePanel);
  });
}

let codexTab = 'cats', codexSort = 'star', codexFam = 'all', codexLv = 0, codexTop = 0;
const LEAD_TXT = { dmg: '攻擊', spd: '攻速', crit: '暴擊率', cdmg: '暴擊傷害', burn: '灼燒傷害', hp: '召喚物血量', sdmg: '召喚物攻擊' };
const deckHTML = (f, n) => {
  const d = SYN_INFO[f], cat = id => `<button class="dk-cat" data-cat="${id}"><img src="${faceURL(id, 1) || `./assets/units/${id}_1.webp`}" alt=""><small>★${CARD[id].lv} ${CARD[id].name}</small>${CARD[id].lead ? '<em>領隊</em>' : ''}</button>`;
  const row = (k, t) => `<li class="${n != null && n >= k ? 'on' : ''}"><b>${k}</b><span>${t}</span></li>`;
  return `<section class="deck" style="--fc:${FAMILY[f].color}"><h3>${d.deck}<small>${d.name}族${n != null ? `・場上 ${n} 隻` : ''}</small></h3><p>${d.how}</p>
    <ul>${row(2, d.s2)}${row(4, d.s4)}${row(6, d.s6)}</ul><div class="dk-l">核心貓咪</div><div class="dk-row">${d.core.map(cat).join('')}</div><div class="dk-l">好搭檔</div><div class="dk-row">${d.pair.map(cat).join('')}</div></section>`;
};
function showDeck(f) {
  showModal(`${deckHTML(f, (rt.syns && rt.syns[f]) || 0)}<div class="codex-foot"><button class="big start hbtn" id="btnDeckClose" style="width:72%">關閉</button></div>`, panel => {
    panel.scrollTop = 0; panel.onscroll = null;
    panel.querySelectorAll('[data-cat]').forEach(el => el.addEventListener('click', () => { sfx('place'); showCatDetail(el.dataset.cat); }));
    panel.querySelector('#btnDeckClose').addEventListener('click', closePanel);
  });
}
function showCodex() {
  const fams = ['all', 'neutral', 'fire', 'frost', 'summon', 'mech', 'aura', 'elem'];
  const seen = Array.isArray(META.seenEnemies) ? META.seenEnemies : [];
  const seenMonsters = MONSTER_CODEX.filter(m => seen.includes(m.name));
  const tabBar = `<div class="codex-tabs">
    <button data-tab="cats" class="${codexTab === 'cats' ? 'active' : ''}">貓咪 (${CARDS.length})</button>
    <button data-tab="monsters" class="${codexTab === 'monsters' ? 'active' : ''}">怪物 (${seenMonsters.length}/${MONSTER_CODEX.length})</button>
    <button data-tab="decks" class="${codexTab === 'decks' ? 'active' : ''}">流派</button>
  </div>`;
  let barExtra = '', body = '', title = '';
  if (codexTab === 'cats') {
    const renderCard = c => {
      const src = faceURL(c.id, 1) || `./assets/units/${c.id}_1.webp`;
      const typeLbl = c.noAttack ? '✨純召喚' : c.leap ? '跳躍重壓' : c.charge ? '衝鋒近戰' : c.grab ? '空中抓取' : (c.attackType === 'melee' ? '⚔近戰' : '🏹遠程');
      return `<div class="codex-card" data-cat="${c.id}">${catMedal(c.id)}<img src="${src}" alt=""><b>${c.name}</b><small>★${c.lv} ${c.cost}G・${typeLbl}</small></div>`;
    };
    const list = CARDS.filter(c => codexSort === 'star' ? !codexLv || c.lv === codexLv : codexFam === 'all' || c.fam === codexFam || (c.wildFam && codexFam !== 'neutral'));
    title = `📖 貓咪圖鑑（點擊看徽章與故事）`;
    barExtra = `
      <div class="codex-sort">
        <button data-sort="star" class="${codexSort === 'star' ? 'active' : ''}">依星等分類</button>
        <button data-sort="fam" class="${codexSort === 'fam' ? 'active' : ''}">依種族分類</button>
      </div>
      <div class="codex-fams">${codexSort === 'star' ? [0, 1, 2, 3, 4, 5, 6].map(n => `<button data-lv="${n}" class="${codexLv === n ? 'active' : ''}">${n ? '★' + n : '全部'}</button>`).join('') : fams.map(f => `<button data-fam="${f}" class="${codexFam === f ? 'active' : ''}">${f === 'all' ? '全部' : FAMILY[f].name}</button>`).join('')}</div>`;
    if (codexSort === 'star') {
      for (let lv = 1; lv <= 6; lv++) {
        const grp = list.filter(c => c.lv === lv);
        if (!grp.length) continue;
        body += `<div class="codex-grp">★${lv} 星級（${grp.length} 隻）</div><div class="codex-grid">${grp.map(renderCard).join('')}</div>`;
      }
    } else {
      for (const f of fams.slice(1)) {
        if (codexFam !== 'all' && f !== codexFam) continue;
        const grp = codexFam === 'all' ? list.filter(c => c.fam === f) : list;
        if (!grp.length) continue;
        body += `<div class="codex-grp">${FAMILY[f].name}族（${grp.length} 隻）</div><div class="codex-grid">${grp.map(renderCard).join('')}</div>`;
      }
    }
    if (!body) body = '<p>此分類沒有貓咪</p>';
  } else if (codexTab === 'decks') {
    title = '七大流派';
    body = '<p class="dk-tip">同族湊到 2、4、6 隻會各多一層加成。米克斯萬用貓和餐鈴號角貓算每一族。</p>' + Object.keys(SYN_INFO).map(f => deckHTML(f)).join('');
  } else {
    title = `👾 怪物圖鑑（已遭遇 ${seenMonsters.length}/${MONSTER_CODEX.length}）`;
    if (seenMonsters.length) {
      body = `<div class="monster-grid">${seenMonsters.map(m => {
        const src = spriteOk(m.sprite) ? SPRITES[m.sprite].src : `./assets/enemies/${m.sprite}.webp`;
        return `<div class="monster-card"><img src="${src}" alt=""><div class="mc-body"><div class="mc-name">${m.name}</div><span class="mc-tag">${m.tag}</span><div class="mc-desc">${m.desc}</div></div></div>`;
      }).join('')}</div>`;
    } else {
      body = `<div class="codex-empty">尚未遭遇任何怪物！<br>進入關卡與怪物交戰後，就會自動收錄到此圖鑑。</div>`;
    }
  }
  showModal(`
    <div class="codex-bar">
      <h2 id="cdxTitle" style="margin-bottom:2px;font-size:18px">${title}</h2>
      ${tabBar}
      ${barExtra}
    </div>
    ${body}
    <div class="codex-foot"><button class="big start hbtn" id="btnCodexClose" style="width:72%">關閉圖鑑</button></div>`, panel => {
    panel.scrollTop = codexTop; panel.onscroll = () => { if (panel.querySelector('#btnCodexClose')) codexTop = panel.scrollTop; };   // 看完貓咪回來，停在原本的位置
    panel.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { codexTab = b.dataset.tab; codexTop = 0; showCodex(); }));
    panel.querySelectorAll('[data-sort]').forEach(b => b.addEventListener('click', () => { codexSort = b.dataset.sort; codexTop = 0; showCodex(); }));
    panel.querySelectorAll('[data-lv]').forEach(b => b.addEventListener('click', () => { codexLv = +b.dataset.lv; codexTop = 0; showCodex(); }));
    panel.querySelectorAll('[data-fam]').forEach(b => b.addEventListener('click', () => { codexFam = b.dataset.fam; codexTop = 0; showCodex(); }));
    panel.querySelectorAll('[data-cat]').forEach(card => card.addEventListener('click', () => { sfx('place'); showCatDetail(card.dataset.cat); }));
    panel.querySelector('#cdxTitle').addEventListener('click', secretTap);
    panel.querySelector('#btnCodexClose').addEventListener('click', closePanel);
  });
}

function updateSplashStars() {
  const el = $('#splashStars');
  if (el) el.innerHTML = `${STAR} ${META.stars}　${DIA} ${META.dia}`;
}
// 開場短片：只有第一次打開會播，點畫面或按跳過就進封面；封面的「看故事」可以重看
const INTRO_LINES = [[0.1, 1.5, '最後一座烤箱，就在貓咪領地'], [1.6, 3.6, '餓瘋的甜點怪物，聞香而來'], [3.7, 5.9, '貓領主下令：誰都不准偷吃！']];
function playIntro(force, onEnd) {
  const v0 = $('#intro'); if (!v0 || (!force && navigator.webdriver)) return false;
  v0.className = ''; v0.innerHTML = '<video playsinline webkit-playsinline preload="auto" poster="./assets/ui/cover.jpg" src="./assets/video/intro.mp4"></video><p></p><div class="in-gate hidden"><b>點一下開始</b></div><button class="in-skip hbtn">跳過</button>';
  const v = v0.querySelector('video'), p = v0.querySelector('p'), gate = v0.querySelector('.in-gate'); let over = false, waiting = false, t0 = 0;
  const end = () => { if (over) return; over = true; Music.intro = false; clearTimeout(guard); v0.classList.add('out'); setTimeout(() => { v0.className = 'hidden'; v0.innerHTML = ''; }, 420); if (!META.intro) { META.intro = 1; saveMeta(); } clearInterval(stall); if (onEnd) onEnd(); };
  let lastT = -1, stuck = 0; const stall = setInterval(() => { if (waiting || v.currentTime < 0.05) return; stuck = v.currentTime === lastT ? stuck + 1 : 0; lastT = v.currentTime; if (stuck >= 5) end(); }, 1000);   // 播到一半網路卡住 5 秒就直接進遊戲
  let guard = 0; const watch = () => { clearTimeout(guard); guard = setTimeout(() => { if (!waiting && v.currentTime < 0.05) end(); }, 6000); }; watch();   // 網路太慢或沒網路就直接進封面
  Music.intro = true;
  v.addEventListener('ended', end); v.addEventListener('error', end);
  v.addEventListener('timeupdate', () => { const l = INTRO_LINES.find(q => v.currentTime >= q[0] && v.currentTime < q[1]); const t = l ? l[2] : ''; if (p.textContent !== t) { p.textContent = t; p.className = ''; void p.offsetWidth; p.className = t ? 'on' : ''; } });
  // 瀏覽器規定：還沒碰過畫面不能出聲。先試有聲播放，被擋就等玩家點一下再有聲播放
  const ask = err => { if (over) return; if (err && err.name === 'NotAllowedError' && !waiting) { waiting = true; clearTimeout(guard); gate.classList.remove('hidden'); } else if (!err || err.name !== 'AbortError') end(); };
  v0.onclick = e => {
    if (e.target.closest('.in-skip')) return end();
    if (waiting) { waiting = false; t0 = performance.now(); gate.classList.add('hidden'); ensureAudio(); watch(); const g = v.play(); if (g) g.catch(() => end()); return; }
    if (performance.now() - t0 > 450) end();   // 點畫面任何地方都能跳過（剛按開始的連點不算）
  };
  v.volume = 0.8 * Math.max(Snd.on ? Vol.s : 0, Music.on ? Vol.m : 0); v.muted = !Snd.on && !Music.on;
  v.addEventListener('canplaythrough', () => { ASSET.max = 8; pumpAssets(); }, { once: true });
  const go = v.play(); if (go) go.catch(ask);
  return true;
}
// =====================================================================
// v42 黏著度系統：鑽石、每日任務、七天簽到、每日挑戰、無盡模式、圖鑑成就、造型、烘焙坊
// =====================================================================
const uiImg = (n, c) => `<img class="${c || 'px'}" src="./assets/ui/${n}.webp" alt="">`;
const pad2 = n => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const dayIndex = k => { const [y, m, d] = k.split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 864e5); };
const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const seedRng = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function withSeed(seed, fn) { const o = Math.random; Math.random = seedRng(seed); try { return fn(); } finally { Math.random = o; } }

function addStars(n) { META.stars += n; META.totalEarned = (META.totalEarned || 0) + n; saveMeta(); updateSplashStars(); }
let metaDirty = 0;
function flushMeta() { if (metaDirty) { metaDirty = 0; saveMeta(); } }
window.addEventListener('pagehide', flushMeta);
const walletHTML = () => `<span class="star-pill">${STAR} ${META.stars}</span><span class="star-pill dia-pill">${DIA} ${META.dia}</span>`;
const lobbyOpen = () => { const l = $('#lobby'); return !!l && !l.classList.contains('hidden'); };
function closePanel() { hideModal(); if (lobbyOpen()) { renderLobby(); paused = true; } }

// ---------- 網頁版更新 ----------
const GAME_VERSION = 'v74';
const gameWorker = /^https?:$/.test(location.protocol) && navigator.serviceWorker;
const localGame = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const updatesEnabled = !!gameWorker && (!localGame || new URLSearchParams(location.search).get('sw') === '1');
let updateRegistration;
let updateStatus = updatesEnabled ? '按下按鈕檢查新版。' : '請從支援離線功能的遊戲網址開啟。';
let checkingUpdate = false;
let applyingUpdate = false;
let updateActivated = false;

function paintGameUpdate() {
  const button = $('#setUpdate');
  if (!button) return;
  const ready = updateActivated || !!updateRegistration?.waiting;
  const downloading = !!updateRegistration?.installing;
  button.textContent = ready ? '立即更新' : '檢查更新';
  button.disabled = !updatesEnabled || checkingUpdate || applyingUpdate || (!ready && downloading);
  $('#setUpdateStatus').textContent = applyingUpdate ? '正在套用新版…'
    : ready ? '新版已下載，更新後會重新開啟遊戲。'
    : downloading ? '正在下載離線資源…'
    : updateStatus;
}

let updateRegistrationPromise;
function registerGameWorker() {
  if (!updateRegistrationPromise) {
    updateRegistrationPromise = gameWorker.register('./sw.js', { updateViaCache: 'none' })
      .then(registration => {
        updateRegistration = registration;
        const watchInstall = () => {
          const worker = registration.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'redundant' && !registration.waiting) {
              updateStatus = '下載失敗，請確認網路後再試。';
            } else if (worker.state === 'activated' && !updateActivated) {
              updateStatus = '離線資源已就緒。';
            }
            paintGameUpdate();
          });
          paintGameUpdate();
        };
        registration.addEventListener('updatefound', watchInstall);
        watchInstall();
        paintGameUpdate();
        return registration;
      })
      .catch(error => {
        updateRegistrationPromise = undefined;
        throw error;
      });
  }
  return updateRegistrationPromise;
}

if (updatesEnabled) {
  let hadController = !!gameWorker.controller;
  gameWorker.addEventListener('controllerchange', () => {
    if (applyingUpdate) {
      location.reload();
      return;
    }
    if (hadController) {
      updateActivated = true;
      toast('新版已就緒，請到設定套用更新。');
    }
    hadController = !!gameWorker.controller;
    paintGameUpdate();
  });
  const startWorker = () => registerGameWorker().catch(() => {});
  window.addEventListener(hadController ? 'load' : 'td:loaded', startWorker, { once: true });
}

async function handleGameUpdate() {
  if (!updatesEnabled || checkingUpdate || applyingUpdate) return;
  const waiting = updateRegistration?.waiting;
  if (updateActivated || waiting) {
    if (S.phase === 'wave') {
      toast('請完成這一波戰鬥後再更新。');
      return;
    }
    save();
    flushMeta();
    if (updateActivated) {
      location.reload();
      return;
    }
    applyingUpdate = true;
    paintGameUpdate();
    waiting.postMessage('SKIP_WAITING');
    return;
  }

  checkingUpdate = true;
  updateStatus = '正在檢查新版…';
  paintGameUpdate();
  try {
    if (!navigator.onLine) throw new Error('Offline');
    const registration = await registerGameWorker();
    if (!registration.installing && !registration.waiting) await registration.update();
    updateStatus = '目前已是最新版本。';
  } catch {
    updateStatus = '無法檢查更新，請確認網路後再試。';
  } finally {
    checkingUpdate = false;
    paintGameUpdate();
  }
}

// ---------- 設定：音量與重置進度 ----------
let wiped = false;
function showSettings(onBack) {
  const row = (k, ico, name, on, v) => `<div class="set-row ${on ? '' : 'mute'}" data-row="${k}"><img src="./assets/ui/${ico}.webp" alt=""><div class="set-b"><b>${name}<em>${on ? Math.round(v * 100) + '%' : '關閉'}</em></b><input type="range" min="0" max="100" step="5" value="${Math.round(v * 100)}" data-vol="${k}" aria-label="${name}大小"></div><button class="si-btn" data-mute="${k}">${on ? '關掉' : '打開'}</button></div>`;
  showModal(`<h2 class="shop-h">${uiImg('skill_mech')}設定</h2>
    ${row('m', 'ico_music', '音樂', Music.on, Vol.m)}${row('s', 'ico_sound', '音效與語音', Snd.on, Vol.s)}
    <div class="set-row"><img src="./assets/ui/ico_shield.webp" alt=""><div class="set-b"><b>遊戲難度<em>${isEasy() ? '入門' : '一般'}</em></b><small style="color:#6e4b28;font-size:12px;">入門：敵血×0.42（終關×0.68）・主堡+10・上限2星｜一般：分數×1.25・+1鑽</small></div><button class="si-btn" id="setDiff">${isEasy() ? '切回一般' : '切到入門'}</button></div>
    ${isIOS ? '<p class="sl-n">iPhone、iPad 的音樂大小，請用機身側邊的音量鍵調整。</p>' : ''}
    <div class="set-sep">常用功能</div>
    <div class="set-tools">
      ${fsOK() ? `<button class="set-tool" id="setFull"><img src="./assets/ui/ico_fullscreen.webp" alt=""><span>${fsEl() ? '離開全螢幕' : '全螢幕'}</span></button>` : ''}
      ${standalone() ? '' : `<button class="set-tool" id="setInst"><img src="./assets/ui/ico_install.webp" alt=""><span>安裝到桌面</span></button>`}
      <button class="set-tool" id="setSave"><img src="./assets/ui/ico_book.webp" alt=""><span>存檔</span></button>
      <button class="set-tool" id="setTut"><img src="./assets/ui/ico_pin.webp" alt=""><span>新手教學</span></button>
    </div>
    <div class="set-sep">版本與更新</div>
    <div class="set-reset"><div><b>目前版本 ${GAME_VERSION}</b><small id="setUpdateStatus" role="status"></small></div><button class="si-btn" id="setUpdate">檢查更新</button></div>
    <div class="set-sep">重置進度</div>
    <div class="set-reset"><div><b>重新開局</b><small>關卡從 1-1 重新開始，星星、鑽石、領主和造型都保留</small></div><button class="si-btn" id="setRun">重新開局</button></div>
    <div class="set-reset"><div><b>清除全部進度</b><small>星星、鑽石、領主、造型、圖鑑全部歸零</small></div><button class="si-btn danger" id="setAll">全部清除</button></div>
    <div class="row"><button class="big start hbtn" id="setX">返回</button></div>`, panel => {
    const back = () => { if (onBack) onBack(); else closePanel(); }; modalBack = back;
    panel.querySelector('#setX').addEventListener('click', back);
    panel.querySelector('#setUpdate').addEventListener('click', handleGameUpdate);
    paintGameUpdate();
    const paint = k => { const on = k === 'm' ? Music.on : Snd.on, r = panel.querySelector(`[data-row="${k}"]`); r.classList.toggle('mute', !on); r.querySelector('em').textContent = on ? Math.round(Vol[k] * 100) + '%' : '關閉'; r.querySelector('[data-mute]').textContent = on ? '關掉' : '打開'; };
    const turn = (k, on) => { if (k === 'm') setMusic(on); else { Snd.on = on; lsSet(SOUND_KEY, on ? '1' : '0'); if (on) ensureAudio(); else if (Snd.voice) Snd.voice.pause(); } };
    const keep = () => lsSet(VOL_KEY, JSON.stringify({ m: Vol.m, s: Vol.s }));
    panel.querySelectorAll('[data-vol]').forEach(i => {
      const k = i.dataset.vol;
      i.addEventListener('input', () => { Vol[k] = i.value / 100; const on = Vol[k] > 0; if (on !== (k === 'm' ? Music.on : Snd.on)) turn(k, on); keep(); paint(k); });
      i.addEventListener('change', () => { if (k === 's') { ensureAudio(); sfx('coin'); } });
    });
    panel.querySelectorAll('[data-mute]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.mute, on = !(k === 'm' ? Music.on : Snd.on);
      if (on && !Vol[k]) { Vol[k] = 0.5; panel.querySelector(`[data-vol="${k}"]`).value = 50; keep(); }
      turn(k, on); paint(k); if (k === 's' && on) sfx('coin');
    }));
    panel.querySelector('#setFull')?.addEventListener('click', () => { toggleFull(); showSettings(onBack); });
    panel.querySelector('#setInst')?.addEventListener('click', doInstall);
    panel.querySelector('#setSave')?.addEventListener('click', () => showSaves(() => showSettings(onBack)));
    panel.querySelector('#setTut')?.addEventListener('click', () => startTutorial(true));
    panel.querySelector('#setRun').addEventListener('click', () => askReset(false, onBack));
    panel.querySelector('#setAll').addEventListener('click', () => askReset(true, onBack));
    panel.querySelector('#setDiff')?.addEventListener('click', () => {
      META.diff = isEasy() ? 'normal' : 'easy';
      META.diffAsked = 1;
      saveMeta();
      toast(isEasy() ? '🌱 已切換為入門難度（新關卡／下一波生效）' : '⚔️ 已切換為一般難度');
      showSettings(onBack);
    });
  });
}
function askReset(all, onBack) {
  showModal(`<h2>${all ? '確定要清除全部進度嗎？' : '確定要重新開局嗎？'}</h2>
    <p>${all ? `會失去 <b>${META.stars} 顆星、${META.dia} 顆鑽石、${KEEPERS.filter(isKeeperUnlocked).length} 位領主</b>，還有造型、關卡和圖鑑紀錄。<br><b>清除後不能復原。</b>「存檔」裡另外存的 3 份進度不會被刪。` : `目前打到${S.mode ? modeName() : `第 ${stLabel(S.stage)} 關`}第 ${S.wave} 波的這一局會消失，關卡回到 1-1。已經解鎖的關卡、星星和領主都還在。`}</p>
    <div class="row"><button class="big start hbtn" id="rsNo">先不要</button><button class="big hbtn" id="rsYes">${all ? '全部清除' : '重新開局'}</button></div>`, panel => {
    const no = () => showSettings(onBack); modalBack = no;
    panel.querySelector('#rsNo').addEventListener('click', no);
    panel.querySelector('#rsYes').addEventListener('click', () => {
      const lord = all ? null : S.mode ? null : S.keeper;
      lsDel(SAVE_KEY); lsDel(CAMP_KEY);
      if (all) { lsDel(META_KEY); lsDel(BEST_KEY); metaDirty = 0; META = loadMeta(); saveMeta(); wiped = true; greeted = false; }
      S = newState(); setKeeper(lord || 'boss'); keeperReset(); resetField(); rollShop(); buildMap(0); computeAuras(); mapCh = 0;
      hideModal(); hideStageMap(); save(); renderAll(); renderSkills(true); updateSplashStars(); sfx('levelup');
      if (all) { hideLobby(); $('#splash').classList.remove('hide'); paused = true; toast('進度已全部清除'); } else { showLobby(); toast('已回到 1-1，重新開始！'); }
    });
  });
}

// ---------- 兌換鑽石 ----------
function exchangeDia(all) {
  const n = all ? Math.floor(META.stars / STAR_PER_DIA) : 1;
  if (n < 1 || META.stars < STAR_PER_DIA) { sfx('err'); toast(`還差 ${STAR_PER_DIA - META.stars} 顆星才能換 1 顆鑽石`); return false; }
  META.stars -= n * STAR_PER_DIA; META.dia += n; saveMeta(); updateSplashStars(); sfx('levelup'); toast(`換到 ${n} 顆鑽石！`);
  return true;
}

// ---------- 每日任務 ----------
const TASKS = [
  ['merge2', 4, '合出 4 隻二階貓'], ['merge3', 2, '合出 2 隻三階貓'], ['kill', 120, '打倒 120 隻怪物'], ['elite', 2, '打倒 2 隻菁英'],
  ['wave', 10, '守住 10 波'], ['roll', 10, '重刷商店 10 次'], ['skill', 6, '施放 6 次技能'], ['golden', 2, '觸發 2 次黃金出爐'],
  ['up', 4, '升等廚房 4 次'], ['spell', 4, '使用 4 張法術卡'], ['buy', 20, '拿 20 隻貓咪上場'], ['boss', 1, '打倒 1 隻魔王'], ['sell', 3, '賣掉 3 隻貓咪'],
];
const SIGN = [1, 1, 2, 2, 3, 3, 0];   // 第 7 天改送鑽石（SIGN_DIA）
const ALL_BONUS = 4, SIGN_DIA = 3, CHAL_WIN = 5;
function ensureDay() {
  const k = dayKey();
  if (META.day && k <= META.day.k) return META.day;   // 時鐘往回調不會重新發任務
  const ids = withSeed(hashStr(k + 'task'), () => shuffle(TASKS.map((t, i) => i)).slice(0, 3));
  META.day = { k, t: ids.map(i => ({ e: TASKS[i][0], n: 0, c: 0 })), all: 0 }; saveMeta();
  return META.day;
}
const taskDef = e => TASKS.find(t => t[0] === e);
function trk(ev, n = 1) {
  if (tut) return;
  for (const t of ensureDay().t) if (t.e === ev) {
    const need = taskDef(ev)[1]; if (t.n >= need) continue;
    t.n = Math.min(need, t.n + n); metaDirty = 1;
    if (t.n >= need) { flushMeta(); toast(`每日任務完成：${taskDef(ev)[2]}`); sfx('levelup'); }
  }
}
const taskReady = () => { const d = ensureDay(); return d.t.some(t => !t.c && t.n >= taskDef(t.e)[1]) || (!d.all && d.t.every(t => t.c)); };
const canSign = () => !META.sign || dayKey() > META.sign.last;
let dailyTab = 'task';
function showDaily(tab, onClose) {
  dailyTab = tab || dailyTab;
  const d = ensureDay(), sg = META.sign || { n: 0, last: '' }, can = canSign(), pos = sg.n % 7;
  const doneN = can ? pos : (pos === 0 && sg.n ? 7 : pos);
  const taskHTML = d.t.map((t, i) => {
    const [, need, txt] = taskDef(t.e), ok = t.n >= need;
    return `<div class="dl-task ${t.c ? 'done' : ok ? 'ok' : ''}"><div class="dl-b"><b>${txt}</b><span class="dl-bar"><i style="width:${t.n / need * 100}%"></i><em>${t.n}/${need}</em></span></div><button class="si-btn" data-t="${i}" ${ok && !t.c ? '' : 'disabled'}>${t.c ? '已領取' : `${STAR} 1`}</button></div>`;
  }).join('') + `<div class="dl-task ${d.all ? 'done' : d.t.every(t => t.c) ? 'ok' : ''}"><div class="dl-b"><b>三個任務全部領完</b><small>今天的加碼獎勵</small></div><button class="si-btn" id="dlAll" ${!d.all && d.t.every(t => t.c) ? '' : 'disabled'}>${d.all ? '已領取' : `${STAR} ${ALL_BONUS}`}</button></div>`;
  const signHTML = `<div class="dl-sign">${SIGN.map((n, i) => `<div class="${i < doneN ? 'got' : i === doneN && can ? 'now' : ''} ${i === 6 ? 'big7' : ''}"><small>第 ${i + 1} 天</small>${i === 6 ? uiImg('ico_diamond') : uiImg('ico_starpile')}<b>${i === 6 ? `鑽石 ${SIGN_DIA} 顆` : `星星 ${n} 顆`}</b></div>`).join('')}</div>
    <p class="sl-n">漏掉一天也不會從頭來，下次接著簽。</p><button class="big start hbtn" id="dlSign" ${can ? '' : 'disabled'}>${can ? '簽到領獎' : '今天簽過了，明天再來'}</button>`;
  showModal(`<h2 class="shop-h">${uiImg(dailyTab === 'task' ? 'ico_quest' : 'ico_calendar')}${dailyTab === 'task' ? '每日任務' : '七天簽到'}</h2><div class="wallet">${walletHTML()}</div>
    <div class="codex-tabs"><button data-dt="task" class="${dailyTab === 'task' ? 'active' : ''}">每日任務</button><button data-dt="sign" class="${dailyTab === 'sign' ? 'active' : ''}">七天簽到</button></div>
    ${dailyTab === 'task' ? taskHTML + '<p class="sl-n">每天半夜 12 點換新任務。</p>' : signHTML}
    <div class="row"><button class="big hbtn" id="dlClose">返回</button></div>`, panel => {
    const back = () => { closePanel(); if (onClose) onClose(); }; modalBack = back;
    panel.querySelectorAll('[data-dt]').forEach(b => b.addEventListener('click', () => showDaily(b.dataset.dt, onClose)));
    panel.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => { const t = d.t[+b.dataset.t]; if (t.c || t.n < taskDef(t.e)[1]) return; t.c = 1; addStars(1); sfx('coin'); showDaily('task', onClose); }));
    panel.querySelector('#dlAll')?.addEventListener('click', () => { if (d.all || !d.t.every(t => t.c)) return; d.all = 1; addStars(ALL_BONUS); sfx('levelup'); showDaily('task', onClose); });
    panel.querySelector('#dlSign')?.addEventListener('click', () => {
      if (!canSign()) return;
      META.sign = { n: sg.n + 1, last: dayKey() };
      if (pos === 6) { META.dia += SIGN_DIA; saveMeta(); updateSplashStars(); toast(`簽滿七天，獲得 ${SIGN_DIA} 顆鑽石！`); } else { addStars(SIGN[pos]); toast(`簽到成功，獲得 ${SIGN[pos]} 顆星！`); }
      sfx('levelup'); showDaily('sign', onClose);
    });
    panel.querySelector('#dlClose').addEventListener('click', back);
  });
}

// ---------- 烘焙坊離線收益 ----------
const BREAD_HR = 5, BREAD_CAP = 40, BREAD_STAR = 20;
const breadNow = () => { const now = Date.now(); if (!META.bakeT || META.bakeT > now) { META.bakeT = now; saveMeta(); } return Math.min(BREAD_CAP, Math.floor((now - META.bakeT) / 36e5 * BREAD_HR)); };
function showBakery(onClose) {
  const n = breadNow(), have = META.bread || 0, full = n >= BREAD_CAP;
  showModal(`<h2 class="shop-h">${uiImg('ico_bread')}貓咪烘焙坊</h2>
    <div class="bk-box">${uiImg('ico_bread', 'bk-img')}<b>${n ? `貓咪烤好了 ${n} 個麵包！` : '麵包還在爐子裡'}</b>
    <span class="dl-bar"><i style="width:${n / BREAD_CAP * 100}%"></i><em>${n}/${BREAD_CAP}</em></span>
    <small>你不在的時候，貓咪每小時烤 ${BREAD_HR} 個，籃子最多放 ${BREAD_CAP} 個${full ? '。籃子滿了，快收走！' : '。'}</small></div>
    <p>每 ${BREAD_STAR} 個麵包換 1 顆星。目前存了 <b>${have} 個</b>。</p>
    <div class="row"><button class="big hbtn" id="bkX">返回</button><button class="big start hbtn" id="bkGet" ${n ? '' : 'disabled'}>收麵包</button></div>`, panel => {
    const back = () => { closePanel(); if (onClose) onClose(); }; modalBack = back;
    panel.querySelector('#bkX').addEventListener('click', back);
    panel.querySelector('#bkGet').addEventListener('click', () => {
      const g = breadNow(); if (!g) return;
      META.bakeT = g >= BREAD_CAP ? Date.now() : META.bakeT + g / BREAD_HR * 36e5;
      const sum = (META.bread || 0) + g, st = Math.floor(sum / BREAD_STAR); META.bread = sum % BREAD_STAR;
      if (st) addStars(st); else saveMeta();
      sfx('coin'); toast(st ? `收下 ${g} 個麵包，換到 ${st} 顆星！` : `收下 ${g} 個麵包，還差 ${BREAD_STAR - META.bread} 個就有 1 顆星`); showBakery(onClose);
    });
  });
}
// 進大廳：先簽到，再收麵包（一次開遊戲只跳一次）
let greeted = false;
function lobbyGreet() {
  if (greeted || tut || !lobbyOpen() || !$('#modal').classList.contains('hidden') || !$('#stageMap').classList.contains('hidden')) return;
  greeted = true;
  const bread = () => { if (breadNow() >= 10) showBakery(); };
  if (canSign()) showDaily('sign', bread); else bread();
}

// ---------- 貓咪圖鑑成就 ----------
const CAT_LV = [100, 500, 1500], CAT_STAR = [1, 1, 2], CAT_MEDAL = ['medal_lock', 'medal_bronze', 'medal_silver', 'medal_gold'], CAT_LVN = ['尚未解鎖', '銅徽章', '銀徽章', '金徽章'];
const catRec = id => (META.cats && META.cats[id]) || { k: 0, m: 0, c: 0 };
const catPts = id => { const r = catRec(id); return r.k + r.m * 20; };
const catLvl = id => CAT_LV.filter(v => catPts(id) >= v).length;
const catDot = id => catLvl(id) > catRec(id).c;
function catAdd(id, key) {
  if (tut || !CARD[id] || CARD[id].fam === 'spell') return;
  if (!META.cats) META.cats = {};
  const before = catLvl(id), r = META.cats[id] || (META.cats[id] = { k: 0, m: 0, c: 0 }); r[key]++; metaDirty = 1;
  const now = catLvl(id); if (now > before) { flushMeta(); toast(`${CARD[id].name} 拿到${CAT_LVN[now]}！到圖鑑領獎`); sfx('levelup'); }
}
const CAT_STORY = {
  vacuum: ['本來是清潔工，有一天把整條街的麵包屑和一隻怪物一起吸進去。', '集塵袋從來不倒，他說裡面住著三隻已經變成朋友的果凍。'],
  mushy: ['帽子不是戴上去的，是有一天早上自己長出來的。', '她記得每一朵毒菇的名字，踩到的怪物都要先道歉。'],
  pepper: ['第一次下廚就把鍋子炸到隔壁村，從此沒人敢叫他洗碗。', '最怕吃辣，所以才急著把辣椒全部丟出去。'],
  hypno: ['只要看著他的棒棒糖三秒，就會想幫他洗碗。', '他偷偷催眠過自己一次，結果連睡了兩天。'],
  maestro: ['用打蛋器指揮過整個廚房，連水滾的聲音都在拍子上。', '鬍子是用鮮奶油定型的，下雨天絕對不出門。'],
  archer: ['原本是送貨員，因為把瑪芬從屋頂丟進客人手裡而出名。', '他說準頭的秘密是先聞一聞，瑪芬會告訴你風往哪吹。'],
  imp: ['出生在烤爐旁邊，第一句話不是喵，是「好燙」。', '他的尾巴其實沒有著火，只是每天都靠爐子太近。'],
  water: ['每天清晨第一個起床擠牛奶，再偷喝第一口。', '泡沫鬍子是故意不擦的，他覺得這樣比較有威嚴。'],
  drummer: ['用打蛋器敲鍋子，敲著敲著全隊都跟著加速。', '她的夢想是開一場演唱會，觀眾入場要自備鮮奶油。'],
  ninja: ['沒有人看過他進門，但抹茶粉總是少一匙。', '手裏劍是餅乾做的，任務結束後會自己吃掉證據。'],
  dash: ['切麵包的速度全城第一，連麵包都沒發現自己被切了。', '紅領巾是媽媽縫的，衝鋒前一定要摸一下。'],
  frostbow: ['怕熱，所以把工作台搬進了冰櫃。', '糖霜箭射偏時，路邊的樹會變成聖誕樹。'],
  banner: ['頭上的可頌是頭盔，也是午餐。', '他發誓守護吐司盾牌，到現在一口都沒咬過，只舔過。'],
  pyro: ['魔法學院中輟生，因為法杖被同學吃掉了。', '後來他改用法棍，硬到連老師都咬不動。'],
  rock: ['話很少，一開口就是「再烤五分鐘」。', '布朗尼是他奶奶的配方，敲人很痛，吃起來很軟。'],
  magbot: ['不知道爸爸是哪一族，所以跟每一族都很好。', '磁鐵原本是拿來找湯匙的，結果吸來一整隊朋友。'],
  spark: ['第一次吃跳跳糖就打了噴嚏，把路燈全點亮了。', '摸他之前請先摸一下門把。'],
  yeti: ['在雪山迷路三天，靠一支甜筒活了下來。', '頭上那球冰淇淋從來沒融過，他自己也不知道為什麼。'],
  gear: ['把壞掉的鬆餅機改成了大砲，現在鬆餅可以外送三條街。', '護目鏡是擋糖漿用的，不是為了帥，他說。'],
  duo: ['一個怕冷一個怕熱，卻堅持睡同一張床。', '吵架時整條街忽冷忽熱，和好時剛好是春天。'],
  treant: ['他烤的薑餅人會動，因為他每天跟它們說晚安。', '黑斗篷口袋裡，永遠留著第一個烤焦的薑餅人。'],
  angler: ['釣了十年只釣到太妃糖，於是決定改行釣怪物。', '黃帽子是用來裝糖的，下雨時才戴在頭上。'],
  eagle: ['從小相信自己是一隻老鷹，後來真的長出了翅膀。', '他抓怪物只是想載牠兜風，但手常常滑。'],
  tower: ['下面那隻其實是哥哥，因為猜拳輸了三百次。', '哥哥說從下面看不到怪物，但看得到弟弟在笑。'],
  wolf: ['冰原上的獨行俠，毛帽是山下的小孩送的。', '那個小孩現在是麵包店老闆，每年都多織一頂。'],
  magcore: ['沒有毛，所以全城最懂保暖，也最懂電費。', '他的電磁爐心每跳一下，家裡的燈就跟著眨眼。'],
  storm: ['住在雲裡，下樓買菜時不小心帶了一朵下來。', '那朵雲現在是棉花糖，打雷時會有草莓味。'],
  lava: ['煮巧克力時看書看到忘記關火，熔岩就這樣誕生了。', '那本書她到現在還沒看完，結局被巧克力黏住了。'],
  smith: ['全城的鍋子都是她打的，每一把都有名字。', '最重的那把叫「晚餐」，因為敲下去大家就會來吃。'],
  lucky: ['天生右手停不下來，揮著揮著客人就進門了。', '其實他只是想叫人幫他抓背。'],
  assassin: ['白天切水果，晚上也切水果，只是比較安靜。', '他最怕的對手是榴槤。'],
  fatcat: ['小時候只有巴掌大，一天吃一口，沒說是多大口。', '他跳起來的時候，全城的盤子都會先抱緊彼此。'],
  horn: ['她一搖鈴，三條街外的貓都會坐到餐桌前。', '那顆鈴鐺是從最老的麵包店門口接下來的，鈴聲還是一樣。'],
  queen: ['她的城堡夏天會融化，所以每年都要重新蓋一次。', '馬卡龍權杖有七種口味，她只告訴別人六種。'],
  knight: ['泡芙騎士團團長，團規第一條是不准捏團員。', '他的騎士都是泡芙，所以他打仗從不讓他們淋雨。'],
  clock: ['他把懷錶調慢五分鐘，只為了多喝一口咖啡。', '後來整個戰場都慢了五分鐘，沒有人發現。'],
  heart: ['他把最喜歡的夏天凍在刨冰裡，想念時就挖一口。', '那碗刨冰最底下，藏著一朵還沒謝的向日葵。'],
  elemking: ['一隻眼睛看得到火，一隻眼睛看得到水。', '他從不用皇冠，因為戴廚師帽時大家比較敢跟他說話。'],
  dragon: ['祖先是龍，傳到他這代只剩下很會烤東西。', '頭上的小角每年長一公分，生日蠟燭就掛在上面。'],
  angel: ['舒芙蕾塌掉的那一刻，總會聽到她輕輕說「沒關係」。', '她的翅膀是蓬鬆的，因為每天都有好好吃飯。'],
  unicorn: ['她吃了一整個彩虹蛋糕，從此打嗝都有七種顏色。', '別人問角是不是真的，她只會請他吃一塊蛋糕。'],
  titan: ['他開的攪拌機原本是垃圾場撿的，修了整整一個冬天。', '駕駛艙裡貼著全隊的合照，最下面寫著「都要回家」。'],
};
// 隱藏功能：圖鑑標題連點 10 下，領主、造型、關卡全部解鎖；再連點 10 下還原。圖鑑擊殺、徽章紀錄不受影響
let tapN = 0, tapT = 0;
function secretTap() {
  const now = performance.now(); tapN = now - tapT < 900 ? tapN + 1 : 1; tapT = now;
  if (tapN < 10) return;
  tapN = 0;
  if (META.allBak) {
    const b = META.allBak; delete META.allBak;
    Object.assign(META, { unlocked: b.unlocked, looks: b.looks, maxUnlockedStage: Math.max(b.max, ...Object.keys(META.stageBest).map(n => +n + 1)) });
    for (const k in META.wear || {}) if (!ownsLook(META.wear[k])) delete META.wear[k];
    if (META.castle && !ownsLook(META.castle)) META.castle = 'castle';
    const k = keeper(); if (k && !isKeeperUnlocked(k) && S.mode !== 'daily') { setKeeper('boss'); save(); }
    toast('已還原成原本的進度');
  } else {
    META.allBak = { unlocked: META.unlocked.slice(), looks: (META.looks || []).slice(), max: META.maxUnlockedStage || 1 };
    META.unlocked = KEEPERS.map(k => k.id); META.looks = [...SKINS, ...CASTLES].map(s => s.id); META.maxUnlockedStage = LAST_STAGE + 1;
    toast('全部解鎖！領主、造型、關卡都開了');
  }
  saveMeta(); sfx('levelup');
}
const catMedal = id => `<img class="cat-medal ${catDot(id) ? 'dot' : ''}" src="./assets/ui/${CAT_MEDAL[catLvl(id)]}.webp" alt="${CAT_LVN[catLvl(id)]}">`;
function masteryHTML(id) {
  const r = catRec(id), p = catPts(id), lv = catLvl(id), next = CAT_LV[Math.min(lv, 2)], st = CAT_STORY[id] || ['', ''];
  const gain = CAT_STAR.slice(r.c, lv).reduce((a, b) => a + b, 0);
  return `<div class="mastery"><div class="ms-top">${uiImg(CAT_MEDAL[lv], 'ms-medal')}<div><b>${CAT_LVN[lv]}</b><small>擊殺 ${r.k} 隻・合成 ${r.m} 次</small>
    <span class="dl-bar"><i style="width:${Math.min(100, p / next * 100)}%"></i><em>${lv >= 3 ? '已滿級' : `${p}/${next}`}</em></span></div></div>
    <p class="ms-story ${lv >= 1 ? '' : 'lk'}">${lv >= 1 ? st[0] : '拿到銅徽章，解鎖第一段小故事'}</p><p class="ms-story ${lv >= 2 ? '' : 'lk'}">${lv >= 2 ? st[1] : '拿到銀徽章，解鎖第二段小故事'}</p>
    ${gain ? `<button class="big start hbtn" id="msGet">領取獎勵 ${STAR} ${gain}</button>` : `<small>擊殺 1 隻得 1 點，合成 1 次得 20 點</small>`}</div>`;
}
function claimCat(id) {
  const r = META.cats && META.cats[id], lv = catLvl(id); if (!r || r.c >= lv) return;
  const n = CAT_STAR.slice(r.c, lv).reduce((a, b) => a + b, 0); r.c = lv; addStars(n); sfx('levelup'); toast(`${CARD[id].name} 的徽章獎勵：${n} 顆星！`);
}

// ---------- 造型收集 ----------
const SKINS = [
  { id: 'drummer_snow', cat: 'drummer', name: '雪人圍巾裝', cost: 5, fit: 1.775 }, { id: 'archer_santa', cat: 'archer', name: '聖誕弓手裝', cost: 8, fit: 1.624 },
  { id: 'banner_pirate', cat: 'banner', name: '海盜船長裝', cost: 10, fit: 1.537 }, { id: 'pyro_pumpkin', cat: 'pyro', name: '南瓜巫師裝', cost: 15, fit: 1.613 },
  { id: 'spark_rock', cat: 'spark', name: '搖滾巨星裝', cost: 15, fit: 1.692 }, { id: 'yeti_polar', cat: 'yeti', name: '極地探險裝', cost: 20, fit: 1.513 },
  { id: 'wolf_samurai', cat: 'wolf', name: '藍甲武士裝', cost: 30, fit: 1.436 }, { id: 'queen_snow', cat: 'queen', name: '冰晶女王裝', cost: 45, fit: 1.664 },
];
SKINS.forEach(s => { ATK_FIT['skin_' + s.id] = s.fit; });
const CASTLES = [
  { id: 'castle', name: '草莓糖霜城堡', cost: 0 }, { id: 'castle_mint', name: '薄荷巧克力城堡', cost: 8 }, { id: 'castle_ginger', name: '雪國薑餅城堡', cost: 12 },
  { id: 'castle_matcha', name: '抹茶和風城堡', cost: 15 }, { id: 'castle_pumpkin', name: '南瓜燈籠城堡', cost: 20 }, { id: 'castle_star', name: '星夜城堡', cost: 35 }, { id: 'castle_royal', name: '皇家黃金城堡', cost: 60 },
];
const skinKey = id => { const s = META.wear && META.wear[id]; return s && spriteOk('skin_' + s) ? 'skin_' + s : null; };
const castleImg = () => (META.castle && spriteOk(META.castle) ? SPRITES[META.castle] : SPRITES.castle);
const ownsLook = id => id === 'castle' || (META.looks || []).includes(id);
// ---------- 商城：領主（鑽石）、貓咪服裝與城堡外觀（星星） ----------
let shopTab = 'lord';
const SHOP_TABS = [['lord', '領主'], ['cat', '貓咪服裝'], ['castle', '城堡外觀']];
const LORDS = KEEPERS.slice().sort((a, b) => a.costDia - b.costDia);
const keeperArt = k => spriteOk(k.sprite) ? SPRITES[k.sprite].src : (k.sprite.startsWith('keeper_') ? `./assets/keepers/${k.sprite}.png` : `./assets/units/${k.sprite}.webp`);
const shopList = t => t === 'lord' ? LORDS : t === 'cat' ? SKINS : CASTLES;
const shopOwn = (t, s) => t === 'lord' ? isKeeperUnlocked(s) : ownsLook(s.id);
const shopWorn = (t, s) => t === 'cat' ? !!META.wear && META.wear[s.cat] === s.id : t === 'castle' && (META.castle || 'castle') === s.id;
const shopPrice = (t, s) => t === 'lord' ? `${DIA} ${s.costDia}` : `${STAR} ${s.cost}`;
const shopIcon = (t, s) => t === 'lord' ? kFace(s) : t === 'cat' ? `./assets/skins/${s.id}_ico.webp` : `./assets/ui/${s.id}.webp`;
function showShop(tab, onBack, top) {
  shopTab = tab || shopTab; const t = shopTab, list = shopList(t), owned = list.filter(s => shopOwn(t, s)).length;
  showModal(`<h2 class="shop-h"><img src="./assets/ui/ico_store.webp" alt="">商城</h2><div class="wallet">${walletHTML()}</div>
    <div class="ex-bar"><span>${STAR} ${STAR_PER_DIA} 換 ${DIA} 1</span><button class="si-btn" id="exOne" ${META.stars < STAR_PER_DIA ? 'disabled' : ''}>換 1 顆</button><button class="si-btn" id="exAll" ${META.stars < STAR_PER_DIA * 2 ? 'disabled' : ''}>全部換</button></div>
    <div class="codex-tabs">${SHOP_TABS.map(([k, n]) => `<button data-st="${k}" class="${k === t ? 'active' : ''}">${n}</button>`).join('')}</div>
    <p>${t === 'lord' ? '用鑽石聘請領主' : '用星星買造型，只改外表、不影響強度'}。已擁有 <b>${owned}/${list.length}</b>，點圖看大圖。</p>
    <div class="look-grid">${list.map(s => { const own = shopOwn(t, s), on = shopWorn(t, s); return `<button class="look ${t} ${on ? 'on' : own ? 'own' : ''}" data-it="${s.id}"><img src="${shopIcon(t, s)}" alt=""><b>${s.name}</b><small>${t === 'lord' ? s.skill : t === 'cat' ? CARD[s.cat].name : '&nbsp;'}</small><span class="lk-tag">${on ? '使用中' : own ? '已擁有' : shopPrice(t, s)}</span></button>`; }).join('')}</div>
    <div class="row"><button class="big start hbtn" id="btnShopBack">返回</button></div>`, panel => {
    const back = () => { closePanel(); if (onBack) onBack(); }; modalBack = back; panel.scrollTop = top || 0;
    panel.querySelector('#btnShopBack').addEventListener('click', back);
    panel.querySelectorAll('[data-st]').forEach(b => b.addEventListener('click', () => { sfx('place'); showShop(b.dataset.st, onBack); }));
    panel.querySelectorAll('[data-it]').forEach(b => b.addEventListener('click', () => { ensureAudio(); sfx('place'); showShopItem(t, b.dataset.it, onBack, panel.scrollTop); }));
    panel.querySelector('#exOne').addEventListener('click', () => { if (exchangeDia(false)) showShop(t, onBack, panel.scrollTop); });
    panel.querySelector('#exAll').addEventListener('click', () => { if (exchangeDia(true)) showShop(t, onBack, panel.scrollTop); });
  });
}
const showKeeperShop = onBack => showShop('lord', onBack);
// 大圖檢視：和「選擇領主」同一個舞台
function showShopItem(t, id, onBack, top) {
  const list = shopList(t), s = list.find(x => x.id === id), own = shopOwn(t, s), on = shopWorn(t, s), have = t === 'lord' ? META.dia : META.stars, cost = t === 'lord' ? s.costDia : s.cost, lack = own ? 0 : Math.max(0, cost - have);
  const art = t === 'lord' ? `<img class="bar-keeper-img" src="${keeperArt(s)}" alt="">` : t === 'castle' ? `<img class="bar-keeper-img" src="./assets/ui/${s.id}.webp" alt="">`
    : `<div class="skin-view"><div class="skin-anim" style="background-image:url('./assets/skins/${s.id}_big.webp')"></div></div>`;
  const info = t === 'lord' ? `<div class="bk-top"><span class="bk-name">${s.name}</span><span class="bk-type">${s.type}</span></div><div class="bk-skill">【${s.skill}】${s.desc}</div><div class="bk-fit">適合：${s.fit}</div>${s.cast ? `<div class="bk-cast">開戰後自己按，每 ${s.cast.cd} 秒可用一次</div>` : ''}`
    : t === 'cat' ? `<div class="bk-top"><span class="bk-name">${s.name}</span><span class="bk-type">${CARD[s.cat].name}</span></div><div class="bk-skill">換上後，戰場上的${CARD[s.cat].name}一到三階都穿這套，攻擊動作也會換。</div><div class="bk-fit">只改外表，不影響強度</div>`
    : `<div class="bk-top"><span class="bk-name">${s.name}</span><span class="bk-type">城堡</span></div><div class="bk-skill">換上後，每一關的主堡都會變成這座城堡。</div><div class="bk-fit">只改外表，不影響強度</div>`;
  const label = on ? (t === 'cat' ? '脫下，換回原本的樣子' : '使用中') : own ? (t === 'lord' ? '已擁有' : '換上') : lack ? `還差 ${lack} ${t === 'lord' ? '顆鑽石' : '顆星'}` : `購買 ${shopPrice(t, s)}`;
  const dis = (own && t === 'lord') || (on && t === 'castle') || lack > 0;
  showModal(`<div class="bar-header"><div class="bar-top-row"><button class="hbtn" id="siBack">返回商城</button><span class="wallet in">${walletHTML()}</span></div></div>
    <div class="bar-stage">${art}<div class="bar-bubble">${info}</div></div>
    <div class="bar-footer"><div class="bar-tabs sh-tabs">${list.map(x => { const o = shopOwn(t, x); return `<button class="bar-tab ${x.id === id ? 'active' : ''}" data-it="${x.id}"><img src="${shopIcon(t, x)}" alt="">${o ? '' : `<span class="lock-tag">${t === 'lord' ? `${DIA}${x.costDia}` : x.cost}</span>`}</button>`; }).join('')}</div>
    <button class="bar-confirm ${dis ? 'locked' : ''}" id="siBuy" ${dis ? 'disabled' : ''}>${label}</button></div>`, panel => {
    const back = () => { $('#modal').classList.remove('bar-mode'); showShop(t, onBack, top); }; modalBack = back;
    panel.querySelector('#siBack').addEventListener('click', back);
    panel.querySelectorAll('[data-it]').forEach(b => b.addEventListener('click', () => { sfx('place'); showShopItem(t, b.dataset.it, onBack, top); }));
    panel.querySelector('#siBuy').addEventListener('click', () => {
      if (dis) return;
      if (!own) {
        if (t === 'lord') { META.dia -= cost; META.unlocked.push(s.id); toast(`已聘請「${s.name}」！`); }
        else { META.stars -= cost; (META.looks = META.looks || []).push(s.id); toast(`買到「${s.name}」，已經換上！`); }
        sfx('win');
      } else sfx('place');
      if (t === 'cat') { META.wear = META.wear || {}; if (on) delete META.wear[s.cat]; else META.wear[s.cat] = s.id; }
      if (t === 'castle') META.castle = s.id;
      saveMeta(); updateSplashStars(); showShopItem(t, id, onBack, top);
    });
  }, true);
  const act = document.querySelector('.sh-tabs .active'); if (act) act.parentElement.scrollLeft = act.offsetLeft - act.parentElement.clientWidth / 2 + 24;
  if (t === 'lord') say('k_' + s.id);
}

// ---------- 每日挑戰與無盡模式 ----------
const CAMP_KEY = 'tavernDefense.camp.v1';   // 玩特殊模式時，主線進度先收在這裡
const ENDLESS_STAGE = 1, NOMOD = {};
const RULES = [
  { n: '糖霜衝刺', d: '怪物速度 +25%，每波多 3 金幣', m: { spd: 1.25, gold: 3 } }, { n: '巨怪來襲', d: '怪物少三成，血量 +45%', m: { n: 0.7, hp: 1.45 } },
  { n: '餅屑大軍', d: '怪物多五成，血量 -25%', m: { n: 1.5, hp: 0.75 } }, { n: '玻璃城堡', d: '主堡只有 12 血，貓咪攻擊 +40%', m: { maxHp: 12, atk: 1.4 } },
  { n: '近身肉搏', d: '近戰貓攻擊 +60%，遠程貓 -20%', m: { melee: 1.6, ranged: 0.8 } }, { n: '弓手節', d: '遠程貓攻擊 +25%、射程 +0.5 格，近戰貓 -30%', m: { ranged: 1.25, range: 0.5, melee: 0.7 } },
  { n: '翻牌狂歡', d: '每波多 4 次免費重刷，怪物血量 +15%', m: { rolls: 4, hp: 1.15 } }, { n: '火力全開', d: '烤箱預熱速度 2 倍，怪物血量 +20%', m: { heat: 2, hp: 1.2 } },
  { n: '節儉日', d: '每波只有 8 金幣，貓咪攻擊 +30%', m: { gold: -2, atk: 1.3 } }, { n: '大胃王', d: '主堡有 60 血，怪物血量 +30%', m: { maxHp: 60, hp: 1.3 } },
];
const dailyCache = {};
const dailyDef = k => dailyCache[k] || (dailyCache[k] = (i => ({ k, rule: RULES[(i * 7 + 3) % RULES.length], keeper: KEEPERS[(i * 11) % KEEPERS.length], stage: 2 + (i * 5) % 6 }))(dayIndex(k)));
const mods = () => S && S.mode === 'daily' ? dailyDef(S.modeKey).rule.m : NOMOD;
const roundGold = () => ROUND_GOLD + (mods().gold || 0);
const waveIn = () => S.mode === 'endless' ? (S.wave - 1) % WAVES_PER_STAGE + 1 : S.wave;   // 無盡模式每 10 波一輪菁英與魔王
const lastWave = () => S.mode !== 'endless' && S.wave >= WAVES_PER_STAGE;
const modeName = () => S.mode === 'daily' ? '每日挑戰' : '無盡模式';
const ENDLESS_TRIES = 3;   // 無盡模式每天可以開始幾次
const endlessLeft = () => { const d = META.endDay; return !d || dayKey() > d.k ? ENDLESS_TRIES : Math.max(0, ENDLESS_TRIES - d.n); };
const endlessOpen = () => (META.maxUnlockedStage || 1) > STAGES_PER;
function resetField() {
  Object.assign(rt, { runToken: (rt.runToken || 0) + 1, enemies: [], allies: [], projs: [], fx: [], floats: [], later: [], parts: [], queue: [], autoQ: [], links: [], overT: 0, rallyT: 0, goldenT: 0, feast: null });
  selected = null; hideInfo(); setPicked(null); discoverQueue = 0;
}
function enterMode(mode) {
  if (mode === 'endless') {
    const left = endlessLeft(); if (left < 1) { sfx('err'); toast(`今天的 ${ENDLESS_TRIES} 次用完了，明天再來挑戰！`); return false; }
    META.endDay = { k: META.endDay && META.endDay.k > dayKey() ? META.endDay.k : dayKey(), n: ENDLESS_TRIES - left + 1 }; saveMeta();
  }
  if (!S.mode) { save(); lsSet(CAMP_KEY, lsGet(SAVE_KEY) || 'null'); }
  const own = keeper(), key = dayKey();
  S = newState(); S.mode = mode;
  if (mode === 'daily') { const d = dailyDef(key); S.modeKey = key; S.stage = d.stage; setKeeper(d.keeper.id); }
  else { S.stage = ENDLESS_STAGE; setKeeper(own && isKeeperUnlocked(own) ? own.id : 'boss'); }
  S.tavernCost = upgradeBase(1); keeperReset(); S.gold = roundGold();
  resetField(); buildMap(S.stage - 1); rollShop(); computeAuras();
  hideModal(); hideStageMap(); hideLobby(); save(); resize(); renderAll(); renderSkills(true); sfx('start');
  toast(mode === 'daily' ? `今日規則：${dailyDef(key).rule.n}` : `無盡模式開始！今天還剩 ${endlessLeft()} 次`);
  return true;
}
function leaveMode() {
  if (!S.mode) return;
  const c = lsGet(CAMP_KEY); if (c && c !== 'null') lsSet(SAVE_KEY, c); else lsDel(SAVE_KEY);
  lsDel(CAMP_KEY); discoverQueue = 0; S = newState(); loadIntoGame();
}
const modeWaves = win => win ? S.wave : S.wave - 1;
const dailyScore = win => modeWaves(win) * 500 + S.stageKills * 20 + (S.stageT3Count || 0) * 200 + (win ? Math.round(S.hp / S.maxHp * 2000) : 0);
function endlessTick() {   // 每守住一波就更新紀錄，每 5 波送星星
  if (S.mode !== 'endless') return;
  S.shield = Math.min(S.shield, 20);   // 護盾不能無限累積，否則後面等於無敵
  const w = S.wave, old = META.endBest || 0; if (w <= old) return;
  META.endBest = w; S.newBest = 1; const g = Math.floor(w / 5) - Math.floor(old / 5);
  if (g > 0) { addStars(g * 2); setTimeout(() => toast(`無盡新紀錄 ${w} 波，獲得 ${g * 2} 顆星！`), 1500); } else saveMeta();
}
function showModeEnd(win) {
  const daily = S.mode === 'daily', w = modeWaves(win); let score = 0, gain = 0, best = false, foot = '';
  if (daily) {
    score = dailyScore(win);
    if (!META.chal || S.modeKey > META.chal.k) META.chal = { k: S.modeKey, best: 0, paid: 0 };
    const c = META.chal;
    if (c.k === S.modeKey) { best = score > c.best; c.best = Math.max(c.best, score); const due = win ? CHAL_WIN : w >= 5 ? 1 : 0; gain = Math.max(0, due - c.paid); c.paid = Math.max(c.paid, due); if (gain) addStars(gain); else saveMeta(); }
    foot = gain ? `獲得 <b>${STAR} ${gain}</b>` : `守住 5 波得 1 顆星，全部守住得 ${CHAL_WIN} 顆星（每天一次）`;
  } else { best = !!S.newBest; foot = `最高紀錄 <b>${META.endBest || 0} 波</b>，每多 5 波送 2 顆星<br>今天還能挑戰 <b>${endlessLeft()}</b> 次`; }
  const d = daily ? dailyDef(S.modeKey) : null;
  const text = daily ? `領主喵喵 每日挑戰 ${S.modeKey}\n今日規則：${d.rule.n}（${d.rule.d}）\n領主：${d.keeper.name}\n我拿到 ${score} 分，守住 ${w} 波！換你來挑戰` : `領主喵喵 無盡模式\n我用${keeper().name}撐了 ${w} 波，最高 ${META.endBest || 0} 波！換你來挑戰`;
  const head = daily ? `${score} 分` : `${w} 波`, k = keeper(), stage = S.stage, kills = S.stageKills, t3 = S.stageT3Count || 0, date = S.modeKey;
  const mk = () => modeCard({ title: daily ? `每日挑戰 ${date}` : '無盡模式', head, sub: daily ? `${d.rule.n}：${d.rule.d}` : `最高紀錄 ${META.endBest || 0} 波`, line: `守住 ${w} 波   擊殺 ${kills} 隻   金牌合體 ${t3} 次`, k, stage });
  showModal(`<h2 class="shop-h">${uiImg(daily ? 'ico_challenge' : 'ico_endless')}${daily ? (win ? '挑戰成功！' : '挑戰結束') : '無盡模式結束'}</h2>
    <div class="me-score"><b>${head}</b>${best ? '<em>新紀錄！</em>' : ''}${daily ? `<small>今日最高 ${META.chal.k === S.modeKey ? META.chal.best : score} 分</small>` : ''}</div>
    ${daily ? `<p>${d.rule.n}：${d.rule.d}</p>` : ''}
    <div class="stats"><div>守住<b>${w} 波</b></div><div>擊殺<b>${kills}</b></div><div>金牌合體<b>${t3} 次</b></div><div>領主<b>${k.name}</b></div></div><p>${foot}</p>
    <div class="row"><button class="big hbtn" id="meImg">存成績圖</button><button class="big hbtn" id="meShare">分享給朋友</button><button class="big hbtn" id="meAgain" ${daily || endlessLeft() ? '' : 'disabled'}>${daily || endlessLeft() ? '再挑戰一次' : '明天再來'}</button><button class="big start hbtn" id="meHome">回大廳</button></div>`, panel => {
    const home = () => { hideModal(); leaveMode(); showLobby(); }; modalBack = home;
    panel.querySelector('#meHome').addEventListener('click', home);
    panel.querySelector('#meAgain').addEventListener('click', () => enterMode(S.mode));
    panel.querySelector('#meImg').addEventListener('click', () => saveCard(mk()));
    panel.querySelector('#meShare').addEventListener('click', () => shareCard(mk(), text));
  });
}
function modeCard(o) {
  const cv = document.createElement('canvas'); cv.width = 800; cv.height = 500; const c = cv.getContext('2d'), F = 'system-ui, "Microsoft JhengHei", sans-serif';
  const bg = SPRITES['map' + subOf(o.stage)]; c.fillStyle = '#efd39d'; c.fillRect(0, 0, 800, 500);
  if (bg) { const s = Math.max(800 / bg.naturalWidth, 500 / bg.naturalHeight); c.drawImage(bg, 400 - bg.naturalWidth * s / 2, 250 - bg.naturalHeight * s / 2, bg.naturalWidth * s, bg.naturalHeight * s); }
  c.fillStyle = 'rgba(58,28,8,.42)'; c.fillRect(0, 0, 800, 500);
  roundRect(c, 32, 32, 736, 436, 26); c.fillStyle = 'rgba(255,248,224,.94)'; c.fill(); c.strokeStyle = '#8a560b'; c.lineWidth = 6; c.stroke();
  c.textAlign = 'left'; c.fillStyle = '#7a4400'; c.font = `900 32px ${F}`; c.fillText(o.title, 66, 96);
  c.fillStyle = '#c9660b'; c.font = `900 84px ${F}`; c.fillText(o.head, 62, 196);
  c.fillStyle = '#4a2c10'; c.font = `900 23px ${F}`; c.fillText(o.sub, 66, 256, 420); c.font = `800 21px ${F}`; c.fillText(o.line, 66, 300, 470); c.fillText(`領主：${o.k.name}`, 66, 340);
  if (spriteOk(o.k.sprite)) { const im = SPRITES[o.k.sprite], h = 300, w = h * im.naturalWidth / im.naturalHeight; c.drawImage(im, 742 - Math.min(w, 260), 90, Math.min(w, 260), h * Math.min(1, 260 / w)); }
  c.fillStyle = '#8b5a24'; c.font = `900 20px ${F}`; c.fillText('領主喵喵：烤箱保衛戰', 66, 404); c.font = `700 17px ${F}`; c.fillText(gameUrl(), 66, 434);
  return cv;
}
function saveCard(cv) { try { const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = `lord-meow-${dayKey()}.png`; a.click(); toast('成績圖已儲存'); } catch (e) { sfx('err'); toast('這個瀏覽器不能存圖，請直接截圖'); } }
async function shareCard(cv, text) {
  text += '\n' + shareLink();
  try {
    if (navigator.share) {
      const blob = await new Promise(r => cv.toBlob(r, 'image/png')), f = blob && new File([blob], 'lord-meow.png', { type: 'image/png' });
      await navigator.share(f && navigator.canShare && navigator.canShare({ files: [f] }) ? { text, files: [f] } : { text }); return;
    }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text); toast('成績已複製，貼給朋友吧！'); } catch (e) { toast('這個瀏覽器不能分享，請改用「存成績圖」'); }
}
function showModeInfo(mode) {
  const daily = mode === 'daily', on = S.mode === mode, d = dailyDef(dayKey()), c = META.chal && META.chal.k === d.k ? META.chal : { best: 0, paid: 0 }, open = daily || endlessOpen(), can = open && (daily || endlessLeft() > 0);
  const m = MAPS[subOf(d.stage) - 1], cleared = Math.min(LAST_STAGE, (META.maxUnlockedStage || 1) - 1);
  showModal(`<h2 class="shop-h">${uiImg(daily ? 'ico_challenge' : 'ico_endless')}${daily ? '每日挑戰' : '無盡模式'}</h2>
    ${daily ? `<div class="md-rule"><small>${d.k} 今日規則</small><b>${d.rule.n}</b><span>${d.rule.d}</span></div>
      <div class="md-k"><img src="${kFace(d.keeper)}" alt=""><div><b>今日領主：${d.keeper.name}</b><small>【${d.keeper.skill}】${d.keeper.desc}</small></div></div>
      <p>地圖「${m.name}」，共 10 波。所有玩家的規則、領主和商店發牌都一樣，明天換新的。</p>
      <div class="stats"><div>今日最高<b>${c.best} 分</b></div><div>今日獎勵<b>${c.paid}/${CHAL_WIN} ${STAR}</b></div></div>`
    : `<div class="md-rule"><small>沒有終點</small><b>最高紀錄 ${META.endBest || 0} 波</b><span>每 5 波有菁英、每 10 波有魔王，怪物越來越強</span></div><p>${open ? `每多撐 5 波送 2 顆星，可以用你自己的領主。<br>今天還能挑戰 <b>${endlessLeft()}/${ENDLESS_TRIES}</b> 次，中途放棄也算一次。` : `全破 25 關後開放，目前 ${cleared}/${LAST_STAGE} 關。`}</p>`}
    <div class="row">${on ? '<button class="big hbtn" id="mdQuit">放棄這局</button><button class="big start hbtn" id="mdGo">繼續</button>' : `<button class="big hbtn" id="mdX">返回</button><button class="big start hbtn" id="mdGo" ${can ? '' : 'disabled'}>${can ? '開始挑戰' : open ? '明天再來' : '尚未開放'}</button>`}</div>
    <p class="sl-n">主線進度會先保留，結束後自動接回。</p>`, panel => {
    modalBack = closePanel;
    panel.querySelector('#mdX')?.addEventListener('click', closePanel);
    panel.querySelector('#mdQuit')?.addEventListener('click', () => { hideModal(); leaveMode(); showLobby(); toast('已接回主線進度'); });
    panel.querySelector('#mdGo').addEventListener('click', () => { if (on) { hideModal(); hideLobby(); renderAll(); if (S.phase === 'clear') showStageClear(); return; } enterMode(mode); });
  });
}
function lobbyDots() {
  const set = (id, on) => { const e = $(id); if (e) e.classList.toggle('dot', !!on); };
  set('#btnLobbyDaily', canSign() || taskReady()); set('#btnLobbyBread', breadNow() >= BREAD_STAR); set('#btnLobbyCodex', CARDS.some(c => catDot(c.id)));
  set('#btnLobbyChal', !(META.chal && META.chal.k === dayKey() && META.chal.paid));
  set('#btnLobbyWheel', META.wheelDay !== dayKey()); set('#btnLobbyShop', META.stars >= STAR_PER_DIA * 1 && KEEPERS.some(k => !isKeeperUnlocked(k) && k.costDia <= META.dia + Math.floor(META.stars / STAR_PER_DIA)));
  const e = $('#btnLobbyEndless'); if (e) e.classList.toggle('lk', !endlessOpen());
}

function init() {
  $('#btnSplashIntro')?.addEventListener('click', () => { ensureAudio(); playIntro(true); });
  loadSprites(); initBack(); const outside = outsideGate();
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) { }
  updateSplashStars(); fillMotes(document.querySelector('#splash .motes'), 22);
  const saved = load();
  if (saved) {
    S = saved;
    if (!S.shop.some(Boolean) && !S.free.length) rollShop();
  } else {
    S = newState(); rollShop();
  }
  buildMap(S.stage - 1);
  relocateUnits();
  computeAuras();
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe($('#boardWrap'));
  window.addEventListener('resize', resize);
  renderAll();
  // 大廳按鈕綁定
  $('#btnLobbyKeeper')?.addEventListener('click', () => { ensureAudio(); sfx('place'); showKeeperPicker(() => { renderLobby(); paused = true; }); });
  $('#btnLobbyShop')?.addEventListener('click', () => { ensureAudio(); sfx('place'); shopTab = 'lord'; showShop(); });
  $('#btnLobbyCodex')?.addEventListener('click', () => { ensureAudio(); sfx('place'); showCodex(); });
  $('#btnLobbyPlay')?.addEventListener('click', () => { ensureAudio(); sfx('start'); hideLobby(); renderAll(); if (S.phase === 'clear') showStageClear(); });
  $('#btnLobbySave')?.addEventListener('click', () => { ensureAudio(); sfx('place'); showSaves(() => { hideModal(); renderLobby(); paused = true; }); });
  $('#btnLobbyDaily')?.addEventListener('click', () => { ensureAudio(); sfx('place'); showDaily(canSign() ? 'sign' : 'task'); });
  $('#btnLobbyBread')?.addEventListener('click', () => { ensureAudio(); sfx('place'); showBakery(); });
  $('#btnLobbyChal')?.addEventListener('click', () => { ensureAudio(); sfx('place'); showModeInfo('daily'); });
  $('#btnLobbyEndless')?.addEventListener('click', () => { ensureAudio(); sfx('place'); showModeInfo('endless'); });
  $('#btnLobbyTut')?.addEventListener('click', () => { ensureAudio(); sfx('place'); startTutorial(true); });
  $('#btnLobbyStage')?.addEventListener('click', () => {
    ensureAudio(); sfx('place');
    showStageSelect();
  });
  $('#btnStageMapBack')?.addEventListener('click', () => { ensureAudio(); sfx('place'); hideStageMap(); });
  $('#btnLobbyShare')?.addEventListener('click', () => { ensureAudio(); sfx('place'); showShareModal(); });
  $('#btnLobbyFull')?.addEventListener('click', () => { ensureAudio(); sfx('place'); toggleFull(); });
  $('#btnLobbyInstall')?.addEventListener('click', () => { ensureAudio(); sfx('place'); doInstall(); });
  $('#btnLobbySet')?.addEventListener('click', () => { ensureAudio(); sfx('place'); showSettings(); });
  $('#btnLobbyWheel')?.addEventListener('click', () => { ensureAudio(); sfx('place'); showDailyWheel(); });
  $('#slotBtn')?.addEventListener('click', () => { ensureAudio(); sfx('place'); showSlotMachine(); });
  // 進場封面畫面互動 → 進入手遊大廳
  const splash = $('#splash');
  const btnPlay = $('#btnSplashPlay');
  const btnShop = $('#btnSplashShop');
  $('#btnSplashFull')?.addEventListener('click', () => { ensureAudio(); sfx('place'); toggleFull(); });
  $('#btnSplashInstall')?.addEventListener('click', () => { ensureAudio(); sfx('place'); doInstall(); });
  screenBtns();
  if (btnShop) btnShop.addEventListener('click', () => { ensureAudio(); sfx('place'); showKeeperShop(); });
  if (splash && btnPlay) {
    splash.addEventListener('click', e => { if (!e.target.closest('button, a')) btnPlay.click(); });   // 點封面任何地方都能進大廳
    btnPlay.addEventListener('click', () => {
      ensureAudio(); sfx('start');
      splash.classList.add('hide');
      showLobby();
      const afterPrompt = () => {
        if (!META.diffAsked) showDiffPicker(() => {
          if (!META.tut) { if ((saved && !wiped) || (META.maxUnlockedStage || 1) > 1) { META.tut = 1; saveMeta(); } else startTutorial(false); }
        });
        else if (!META.tut) { if ((saved && !wiped) || (META.maxUnlockedStage || 1) > 1) { META.tut = 1; saveMeta(); } else startTutorial(false); }
      };
      showFullOrInstallPrompt(afterPrompt);
    });
  } else {
    showLobby();
  }
  if (!outside) bootLoad();
  requestAnimationFrame(loop);
}

// =====================================================================
// V4 新系統：跨族配方 / 波次預告 / 傷害統計 / 法術口袋 / 烘焙事件 / 閘門 / 難度選擇
// =====================================================================

function closeTopDrops() {
  ['#ovenDrop', '#mapDrop', '#synergies', '#pocketDrop', '#dpsDrawer'].forEach(sel => {
    const el = $(sel); if (el) el.classList.add('hidden');
  });
}

let wbTimer = 0;
function showWaveBanner(msg) {
  const el = $('#waveBanner');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
  clearTimeout(wbTimer);
  wbTimer = setTimeout(() => el.classList.add('hidden'), 3250);
}

function renderWavePreview() {
  // 已改為波次切換時以暫時橫幅 showWaveBanner() 提示，不再常駐佔版面
}

function renderDpsDrawer() {
  const dr = $('#dpsDrawer');
  if (!dr || dr.classList.contains('hidden') || !S) return;
  const rows = S.units.slice().sort((a, b) => (b.waveDmg || 0) - (a.waveDmg || 0)).slice(0, 6);
  const max = Math.max(1, rows[0] ? (rows[0].waveDmg || 0) : 1);
  dr.innerHTML = `<b class="dps-h">本波傷害統計</b>` + (rows.length ? rows.map(u => {
    const v = Math.round(u.waveDmg || 0), pct = Math.max(4, Math.round((v / max) * 100));
    return `<div class="dps-row"><span>${CARD[u.id].name}</span><span>${fmt(v)}</span><i style="width:${pct}%"></i></div>`;
  }).join('') : '<small>尚無傷害紀錄</small>');
}

function castPocketSpell(i) {
  if (!Array.isArray(S.pocket) || !S.pocket[i]) return;
  const id = S.pocket[i], d = CARD[id];
  if (!d) return;
  if (d.foe && S.phase !== 'wave') { sfx('err'); toast('這張法術要等開戰後才能施放！'); return; }
  S.pocket.splice(i, 1);
  if (spellKind(d) === 'field') castSpellBoard(d, Math.floor(COLS / 2), Math.floor(ROWS / 2));
  else if (S.units.length) castSpellOnUnit(d, selected || S.units[0]);
  save(); renderAll(); renderSkills(true);
}
function renderSpellPocket() {
  if (!S) return;
  if (!Array.isArray(S.pocket)) S.pocket = [];
  const bd = $('#pkBadge'); if (bd) bd.textContent = String(S.pocket.length);
  const box = $('#pocketDrop');
  if (!box) return;
  if (!S.pocket.length) {
    box.innerHTML = '<b>法術口袋 (0/2)</b><br><small>準備階段把範圍法術拖到戰場中央「口袋」，戰鬥中點右側直接施放！</small>';
    return;
  }
  box.innerHTML = `<b>法術口袋 (${S.pocket.length}/2)</b><div class="pk-list">` + S.pocket.map((id, i) => {
    const d = CARD[id]; if (!d) return '';
    const src = d.sprite ? `./assets/ui/${d.sprite}.webp` : '';
    return `<button class="pk-item" data-pk="${i}">${src ? `<img src="${src}" alt="">` : ''}<span><b>${d.name}</b><small>${d.badge || '點此施放'}</small></span></button>`;
  }).join('') + `</div>`;
  box.querySelectorAll('.pk-item').forEach(el => el.addEventListener('click', ev => {
    ev.stopPropagation();
    castPocketSpell(+el.dataset.pk);
    closeTopDrops();
  }));
}

function updateGateBtn() {
  const btn = $('#gateBtn');
  if (!btn || !S) return;
  const show = chapNow() >= 4 && S.phase === 'prep' && !S.mode;
  btn.classList.toggle('hidden', !show);
  if (show) {
    btn.classList.toggle('alt', !!S.gateAlt);
    btn.textContent = S.gateAlt ? '餅乾閘門：改道' : '餅乾閘門：原路';
  }
}

function openBakeEvent() {
  S.eventDue = false;
  say('event_pop');
  showModal(`<h2>🍪 爐邊奇遇事件</h2><p>第 5 波菁英來襲前，烘焙精靈送來了 3 個特別選擇：</p>
    <div class="slots">
      <button class="hbtn big" id="evAtk">🔥 全場貓咪永久 +3 攻</button>
      <button class="hbtn big" id="evShield">🛡️ 主堡 +8 護盾並回 4 血</button>
      <button class="hbtn big" id="evSpell">🎁 免費獲得 2 張隨機法術卡</button>
    </div>`, panel => {
    const fin = msg => { hideModal(); save(); renderAll(); toast(msg); };
    panel.querySelector('#evAtk')?.addEventListener('click', () => { for (const u of S.units) u.bonusDmg += 3; fin('🔥 全場貓咪永久 +3 攻！'); });
    panel.querySelector('#evShield')?.addEventListener('click', () => { S.shield += 8; S.hp = Math.min(S.maxHp, S.hp + 4); fin('🛡️ 主堡護盾 +8，回復 4 血！'); });
    panel.querySelector('#evSpell')?.addEventListener('click', () => { addFreeCard(pick(SPELLS).id); addFreeCard(pick(SPELLS).id); fin('🎁 獲得 2 張免費法術卡！'); });
  });
}

function showFullOrInstallPrompt(onDone) {
  const isFull = !!(document.fullscreenElement || document.webkitFullscreenElement);
  const isApp = !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || !!navigator.standalone;
  let prompted = false;
  try { prompted = sessionStorage.getItem('td.fsPrompted') === '1'; } catch (e) {}
  if (isFull || isApp || prompted) { if (onDone) onDone(); return; }
  try { sessionStorage.setItem('td.fsPrompted', '1'); } catch (e) {}
  showModal(`<h2>📱 最佳遊玩體驗</h2><p>開啟<b>全螢幕模式</b>畫面更大更清楚，也可以<b>安裝到桌面</b>隨時離線遊玩！</p>
    <div class="slots">
      <button class="big start hbtn" id="fsGo">⛶ 開啟全螢幕玩</button>
      <button class="big hbtn" id="fsInst">⬇ 安裝到桌面</button>
      <button class="hbtn" id="fsSkip">先不要，繼續玩</button>
    </div>`, panel => {
    const fin = () => { hideModal(); if (onDone) onDone(); };
    modalBack = fin;
    panel.querySelector('#fsGo')?.addEventListener('click', () => { try { toggleFull(); } catch (e) {} fin(); });
    panel.querySelector('#fsInst')?.addEventListener('click', () => { try { doInstall(); } catch (e) {} fin(); });
    panel.querySelector('#fsSkip')?.addEventListener('click', fin);
  });
}

function showDiffPicker(onDone) {
  showModal(`<h2>選擇遊戲難度</h2><p>隨時可以在右上角「設定」裡面切換。</p>
    <div class="diff-grid">
      <button class="diff-card ${isEasy() ? 'on' : ''}" id="diffEasy"><img class="diff-ico" src="./assets/ui/diff_easy.webp" alt=""><b>入門難度</b><small>敵血大幅降低（亂擺輕鬆過）<br>終關需動一點腦・每波 10 金幣<br>主堡 +10 血・通關上限 2 顆星</small></button>
      <button class="diff-card ${!isEasy() ? 'on' : ''}" id="diffNorm"><img class="diff-ico" src="./assets/ui/diff_normal.webp" alt=""><b>一般難度</b><small>前期輕鬆・第 3 章起漸具挑戰<br>終章需搭配陣容・分數 ×1.25<br>額外 +1 鑽・可拿滿 3 顆星</small></button>
    </div>`, panel => {
    const pickD = d => {
      META.diff = d; META.diffAsked = 1; saveMeta();
      if (S && S.wave === 1 && S.stage === 1 && S.phase === 'prep') {
        const hpB = d === 'easy' ? 10 : 0;
        S.maxHp = 30 + hpB + (isKeeper('tank') ? 30 : 0); S.hp = S.maxHp;
        S.gold = roundGold(); save(); renderAll();
      }
      hideModal();
      toast(d === 'easy' ? '🌱 已選擇入門難度' : '⚔️ 已選擇一般難度');
      if (onDone) onDone();
    };
    panel.querySelector('#diffEasy')?.addEventListener('click', () => pickD('easy'));
    panel.querySelector('#diffNorm')?.addEventListener('click', () => pickD('normal'));
  });
}

$('#dpsBtn')?.addEventListener('click', ev => {
  ev.stopPropagation();
  const dr = $('#dpsDrawer');
  if (!dr) return;
  const open = dr.classList.contains('hidden');
  closeTopDrops();
  if (open) { dr.classList.remove('hidden'); renderDpsDrawer(); }
});
$('#synBtn')?.addEventListener('click', ev => {
  ev.stopPropagation();
  const dr = $('#synergies');
  if (!dr) return;
  const open = dr.classList.contains('hidden');
  closeTopDrops();
  if (open) { renderSynergies(); dr.classList.remove('hidden'); }
});
$('#pocketBtn')?.addEventListener('click', ev => {
  ev.stopPropagation();
  const dr = $('#pocketDrop');
  if (!dr) return;
  const open = dr.classList.contains('hidden');
  closeTopDrops();
  if (open) { renderSpellPocket(); dr.classList.remove('hidden'); }
});
document.querySelector('#ovenBar .oven')?.addEventListener('click', ev => {
  ev.stopPropagation();
  const dr = $('#ovenDrop');
  if (!dr || !S) return;
  const open = dr.classList.contains('hidden');
  closeTopDrops();
  if (open) {
    const golden = rt.goldenT > 0;
    const status = golden
      ? `<b style="color:#c26a08">黃金出爐時間中！（剩 ${Math.ceil(rt.goldenT)} 秒）</b>`
      : `<b>烤箱預熱 ${Math.floor(S.heat || 0)}%</b>`;
    dr.innerHTML = `${status}<br>・累積滿 <b>100%</b> 觸發 <b>8 秒「黃金出爐時間」</b><br>・效果：全場貓咪<b>攻擊力 +35%、攻速 +35%</b><br>・升溫方式：擊殺怪物、施放技能，以及<b>當輪沒用完的金幣</b>（每剩 1G → +10% 預熱）`;
    dr.classList.remove('hidden');
  }
});
document.addEventListener('click', ev => {
  if (!ev.target.closest('#ovenBar .oven, #ovenDrop, #mapName, #synBtn, #pocketBtn, #dpsBtn, #mapDrop, #synergies, #pocketDrop, #dpsDrawer')) {
    closeTopDrops();
  }
});
$('#gateBtn')?.addEventListener('click', () => {
  if (!S || S.phase !== 'prep') return;
  S.gateAlt = !S.gateAlt;
  const base = mapFor(S.stage);
  const alt = S.gateAlt ? Object.assign({}, base, ALT_PATHS[(subOf(S.stage) - 1) % ALT_PATHS.length]) : base;
  const prev = map; map = buildMapData(alt); if (!map) map = prev;
  relocateUnits(); bgCanvas = null; computeAuras(); save(); renderAll();
  toast(S.gateAlt ? '閘門已切換：改道路線！' : '閘門已切回：原本路線！');
});
function buildMapData(def) {
  if (!def || !def.path) return null;
  buildMap(S.stage - 1);
  return map;
}

// =====================================================================
// V4.1 烘焙拉霸機（吃角子老虎）& 每日幸運大轉盤
// =====================================================================
const SLOT_SYMS = [
  { id: 'coin',   name: '金幣', img: './assets/ui/ico_coin.webp',      w: 24 },
  { id: 'shield', name: '護盾', img: './assets/ui/ico_shield.webp',    w: 22 },
  { id: 'potion', name: '強化', img: './assets/ui/spell_potion.webp',  w: 20 },
  { id: 'frost',  name: '冰霜', img: './assets/ui/ico_ice.webp',       w: 18 },
  { id: 'dough',  name: '麵糰', img: './assets/units/golddough.webp',  w: 10 },
  { id: 'crown',  name: '皇冠', img: './assets/ui/ico_crown.webp',     w: 6 },
];
const slotPick = () => weightedPick(SLOT_SYMS, SLOT_SYMS.map(x => x.w));
const SLOT_MAX_WAVE = 2;

function updateSlotBtn() {
  const btn = $('#slotBtn');
  if (!btn || !S) return;
  const show = S.phase === 'prep' && (S.slotSpinsWave || 0) < SLOT_MAX_WAVE;
  btn.classList.toggle('hidden', !show);
  if (show) {
    const free = (S.slotFree || 0) > 0;
    btn.classList.toggle('free', free);
    const sp = btn.querySelector('span');
    if (sp) sp.textContent = free ? '免費拉霸' : '拉霸 1G';
  }
}

function showSlotMachine() {
  if (!S || S.phase !== 'prep') { toast('備戰階段才能玩拉霸機喔！'); return; }
  const left = SLOT_MAX_WAVE - (S.slotSpinsWave || 0);
  const free = (S.slotFree || 0) > 0;
  let spinning = false;
  showModal(`<h2 class="shop-h">${uiImg('ico_slot')}烘焙拉霸機</h2>
    <p style="font-size:13.5px;margin:2px 0 6px;">本關免費 1 次，之後每次 <b>1G</b>（本波剩餘 <b>${left}</b> 次）</p>
    <div class="slot-cabinet">
      <div class="slot-reels">
        <div class="slot-reel" id="sr0"><img src="${SLOT_SYMS[4].img}" alt=""></div>
        <div class="slot-reel" id="sr1"><img src="${SLOT_SYMS[5].img}" alt=""></div>
        <div class="slot-reel" id="sr2"><img src="${SLOT_SYMS[0].img}" alt=""></div>
      </div>
      <div class="slot-result" id="slotRes">${free ? '🎉 本次免費試手氣！' : '按下拉桿試試今天的運氣！'}</div>
    </div>
    <div class="slot-legend">
      <span><img src="./assets/ui/ico_crown.webp" alt="">×3 全場+4攻+6盾</span>
      <span><img src="./assets/units/golddough.webp" alt="">×3 金色麵糰</span>
      <span><img src="./assets/ui/ico_coin.webp" alt="">×3 重刷+3+法術</span>
    </div>
    <div class="row">
      <button class="big hbtn" id="slotClose">返回</button>
      <button class="big start hbtn" id="slotSpin" ${left <= 0 ? 'disabled' : ''}>${free ? '免費拉霸！' : '花 1G 拉霸！'}</button>
    </div>`, panel => {
    const close = () => { if (!spinning) { hideModal(); renderAll(); } };
    modalBack = close;
    panel.querySelector('#slotClose').addEventListener('click', close);
    const btnSpin = panel.querySelector('#slotSpin');
    const resEl = panel.querySelector('#slotRes');
    const reels = [0, 1, 2].map(i => panel.querySelector('#sr' + i));

    btnSpin.addEventListener('click', () => {
      if (spinning) return;
      const curLeft = SLOT_MAX_WAVE - (S.slotSpinsWave || 0);
      if (curLeft <= 0) { toast('本波次數已用完！'); return; }
      const isFree = (S.slotFree || 0) > 0;
      if (!isFree && S.gold < 1) { sfx('err'); toast('金幣不足 1G！'); return; }
      if (isFree) S.slotFree = Math.max(0, S.slotFree - 1); else S.gold -= 1;
      S.slotSpinsWave = (S.slotSpinsWave || 0) + 1;
      spinning = true; btnSpin.disabled = true;
      resEl.textContent = '轉動中…';
      sfx('roll');
      const final = [slotPick(), slotPick(), slotPick()];
      const timers = reels.map((r, idx) => {
        r.classList.remove('win'); r.classList.add('spinning');
        return setInterval(() => {
          const rnd = pick(SLOT_SYMS);
          const im = r.querySelector('img'); if (im) im.src = rnd.img;
        }, 70 + idx * 15);
      });
      [550, 920, 1280].forEach((ms, idx) => setTimeout(() => {
        clearInterval(timers[idx]);
        reels[idx].classList.remove('spinning');
        const im = reels[idx].querySelector('img'); if (im) im.src = final[idx].img;
        sfx('coin');
        if (idx === 2) {
          spinning = false;
          const ids = final.map(x => x.id);
          const cnt = {}; ids.forEach(k => cnt[k] = (cnt[k] || 0) + 1);
          const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
          const [sym, n] = top;
          let msg = '';
          if (n === 3) {
            reels.forEach(r => r.classList.add('win'));
            sfx('merge3');
            if (sym === 'crown') { S.units.forEach(u => u.bonusDmg += 4); S.shield += 6; msg = '👑 超級大獎！全場 +4 攻、主堡 +6 盾！'; }
            else if (sym === 'dough') { addFreeCard('golddough'); msg = '🥯 頭獎！獲得「金色麵糰」萬用卡！'; }
            else if (sym === 'potion') { S.units.forEach(u => u.bonusDmg += 3); msg = '🧪 三連大獎！全場永久 +3 攻！'; }
            else if (sym === 'shield') { S.shield += 10; S.hp = Math.min(S.maxHp, S.hp + 4); msg = '🛡️ 三連大獎！主堡 +10 盾、回 4 血！'; }
            else if (sym === 'frost') { addFreeCard('frosttrap'); addFreeCard('carameltape'); msg = '❄️ 三連大獎！獲贈冰霜陷阱＋焦糖膠帶！'; }
            else { S.luckyRolls = (S.luckyRolls || 0) + 3; addFreeCard(pick(SPELLS).id); msg = '🪙 三連大獎！重刷 +3 次＋隨機法術卡！'; }
          } else if (n === 2) {
            reels.forEach((r, i) => { if (ids[i] === sym) r.classList.add('win'); });
            sfx('levelup');
            if (sym === 'shield') { S.shield += 4; msg = '✨ 兩連小獎！主堡護盾 +4！'; }
            else if (sym === 'potion' || sym === 'crown') { S.units.forEach(u => u.bonusDmg += 1); msg = '✨ 兩連小獎！全場永久 +1 攻！'; }
            else if (sym === 'coin') { S.luckyRolls = (S.luckyRolls || 0) + 1; msg = '✨ 兩連小獎！免費重刷 +1 次！'; }
            else { addFreeCard(pick(SPELLS).id); msg = '✨ 兩連小獎！獲得隨機法術卡 1 張！'; }
          } else {
            S.heat = Math.min(HEAT_MAX, (S.heat || 0) + 15);
            msg = '安慰獎：烤箱預熱 +15%，下次一定中！';
          }
          resEl.textContent = msg;
          save(); renderAll();
          const newLeft = SLOT_MAX_WAVE - (S.slotSpinsWave || 0);
          btnSpin.textContent = newLeft <= 0 ? '本波已達上限' : ((S.slotFree || 0) > 0 ? '免費拉霸！' : '花 1G 拉霸！');
          btnSpin.disabled = newLeft <= 0;
        }
      }, ms));
    });
  });
}

const WHEEL_PRIZES = [
  { id: 's2',    lbl: '★ 2',   col: '#fde4a6', run: () => { addStars(2); return '獲得 2 顆星星！'; } },
  { id: 's4',    lbl: '★ 4',   col: '#f9c7cf', run: () => { addStars(4); return '獲得 4 顆星星！'; } },
  { id: 'd1',    lbl: '鑽 1',  col: '#bde7fa', run: () => { META.dia = (META.dia || 0) + 1; saveMeta(); return '獲得 1 顆鑽石！'; } },
  { id: 's3',    lbl: '★ 3',   col: '#d9efc2', run: () => { addStars(3); return '獲得 3 顆星星！'; } },
  { id: 'spell', lbl: '法術',  col: '#e3cef9', run: () => { const sp = pick(SPELLS).id; addFreeCard(sp); save(); return `獲得免費法術「${CARD[sp].name}」！`; } },
  { id: 's6',    lbl: '★ 6',   col: '#ffd07d', run: () => { addStars(6); return '🎉 大獎！獲得 6 顆星星！'; } },
  { id: 'd2',    lbl: '鑽 2',  col: '#9ed9ff', run: () => { META.dia = (META.dia || 0) + 2; saveMeta(); return '🎉 大獎！獲得 2 顆鑽石！'; } },
  { id: 'dough', lbl: '麵糰',  col: '#fff0ad', run: () => { addFreeCard('golddough'); save(); return '🎉 頭獎！獲得「金色麵糰」萬用卡！'; } },
];
let wheelDeg = 0;

function wheelSVG() {
  const n = WHEEL_PRIZES.length, ang = 360 / n, cx = 118, cy = 118, r = 118;
  const slices = WHEEL_PRIZES.map((p, i) => {
    const a0 = (i * ang - 90) * Math.PI / 180, a1 = ((i + 1) * ang - 90) * Math.PI / 180;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const mid = ((i + 0.5) * ang - 90) * Math.PI / 180;
    const tx = cx + 76 * Math.cos(mid), ty = cy + 76 * Math.sin(mid);
    const rot = (i + 0.5) * ang;
    return `<path d="M${cx},${cy} L${x0.toFixed(1)},${y0.toFixed(1)} A${r},${r} 0 0,1 ${x1.toFixed(1)},${y1.toFixed(1)} Z" fill="${p.col}" stroke="#8a4b12" stroke-width="2"/>` +
           `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" fill="#4a2608" font-size="14" font-weight="900" text-anchor="middle" dominant-baseline="middle" transform="rotate(${rot.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})">${p.lbl}</text>`;
  }).join('');
  return `<svg viewBox="0 0 236 236" width="236" height="236">${slices}</svg>`;
}

function showDailyWheel() {
  const today = dayKey();
  const isFree = META.wheelDay !== today;
  const extraUsed = META.wheelExtraDay === today ? (META.wheelExtra || 0) : 0;
  const extraLeft = Math.max(0, 2 - extraUsed);
  let busy = false;
  showModal(`<h2 class="shop-h">${uiImg('spell_roulette')}每日幸運轉盤</h2>
    <div class="wallet">${walletHTML()}</div>
    <div class="wheel-stage">
      <div class="wheel-ptr"></div>
      <div class="wheel-disc" id="wheelDisc">${wheelSVG()}</div>
      <div class="wheel-hub">★</div>
    </div>
    <div class="wheel-res" id="wheelRes">${isFree ? '今天有 1 次免費旋轉！' : (extraLeft > 0 ? `花 5 顆星星可再轉（今日剩 ${extraLeft} 次）` : '今天的轉盤次數已用完，明天再來！')}</div>
    <div class="row">
      <button class="big hbtn" id="wheelClose">返回</button>
      <button class="big start hbtn" id="wheelSpin" ${(!isFree && (extraLeft <= 0 || META.stars < 5)) ? 'disabled' : ''}>${isFree ? '免費旋轉！' : '★5 再轉一次'}</button>
    </div>`, panel => {
    const close = () => { if (!busy) { hideModal(); renderLobby(); lobbyDots(); paused = true; } };
    modalBack = close;
    panel.querySelector('#wheelClose').addEventListener('click', close);
    const btnSpin = panel.querySelector('#wheelSpin');
    const disc = panel.querySelector('#wheelDisc');
    const resEl = panel.querySelector('#wheelRes');
    btnSpin.addEventListener('click', () => {
      if (busy) return;
      const curFree = META.wheelDay !== today;
      const curExtra = META.wheelExtraDay === today ? (META.wheelExtra || 0) : 0;
      if (!curFree) {
        if (curExtra >= 2) { toast('今日次數已用完！'); return; }
        if (META.stars < 5) { sfx('err'); toast('星星不足 5 顆！'); return; }
        META.stars -= 5; META.wheelExtraDay = today; META.wheelExtra = curExtra + 1;
      } else {
        META.wheelDay = today;
      }
      saveMeta();
      busy = true; btnSpin.disabled = true; resEl.textContent = '轉動中…';
      sfx('roll');
      const idx = (Math.random() * WHEEL_PRIZES.length) | 0;
      const sliceAng = 360 / WHEEL_PRIZES.length;
      const targetMod = (360 - (idx + 0.5) * sliceAng) % 360;
      const curMod = wheelDeg % 360;
      const delta = 360 * 5 + ((targetMod - curMod + 360) % 360);
      wheelDeg += delta;
      disc.style.transform = `rotate(${wheelDeg}deg)`;
      setTimeout(() => {
        busy = false;
        const msg = WHEEL_PRIZES[idx].run();
        resEl.textContent = msg;
        sfx(idx >= 5 ? 'merge3' : 'levelup');
        updateSplashStars();
        panel.querySelector('.wallet').innerHTML = walletHTML();
        const nextLeft = Math.max(0, 2 - (META.wheelExtraDay === today ? (META.wheelExtra || 0) : 0));
        btnSpin.textContent = nextLeft > 0 ? '★5 再轉一次' : '明天再來';
        btnSpin.disabled = nextLeft <= 0 || META.stars < 5;
        lobbyDots();
      }, 3300);
    });
  });
}

// 全域圖片載入失敗自動重試（避免手機瞬斷造成大廳或視窗破圖）
document.addEventListener('error', e => {
  const el = e && e.target;
  if (!el || el.tagName !== 'IMG') return;
  const src = el.getAttribute('src') || '';
  if (!/^\.\/assets\//.test(src) && !/^\/assets\//.test(src)) return;
  const tries = +(el.dataset.retry || 0);
  if (tries >= 2) return;
  el.dataset.retry = String(tries + 1);
  const base = src.split('?')[0];
  setTimeout(() => { if (el.isConnected) el.src = `${base}?r=${tries + 1}`; }, 350 * (tries + 1));
}, true);

// 測試用掛勾 (不影響遊玩)
window.__TD = { startTutorial,  get S() { return S; }, get META() { return META; }, rt, startWave, nextStage, showStageClear, showKeeperShop, mergeUnits, enterMode, leaveMode, showModeEnd, showShop, showShopItem, showSettings, showDiffPicker, showSlotMachine, showDailyWheel, openBakeEvent, RECIPES, Vol, Music, Snd, showDaily, showBakery, showModeInfo, showCodex, showCatDetail, openAngel, dealDamage, trk, catAdd, dailyDef, KEEPERS, SKINS, CASTLES, CAT_STORY, CARDS, get map() { return map; } };

init();
})();
