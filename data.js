/* 領主喵喵：烤箱保衛戰 — 靜態資料表（可獨立編輯，支援 file:// 與離線快取） */
(() => {
'use strict';
const FAMILY = {
  neutral: { name: '中立', color: '#6b665f' },
  fire:    { name: '火焰', color: '#c4472d' },
  frost:   { name: '冰霜', color: '#3d8cc6' },
  summon:  { name: '召喚', color: '#3f9450' },
  mech:    { name: '機械', color: '#8c7a58' },
  aura:    { name: '光環', color: '#b8892b' },
  elem:    { name: '元素', color: '#7a55b8' },
  spell:   { name: '法術', color: '#b04a86' },
};

// 單位卡：cost 差異化費用 (2G~7G)、attackType ('melee' 近戰對地 / 'ranged' 遠程對空)、animStyle ('slash'/'smash'/'bow'/'cast')
const CARDS = [
  // ---- Lv.1（7 隻）----
  { id: 'archer',  lv: 1, cost: 2, name: '瑪芬弓手貓',   emoji: '🧁', fam: 'neutral', attackType: 'ranged', animStyle: 'bow',   proj: 'muffin',    dmg: 9.4,   rate: 1.05, range: 2.8, antiAir: true, desc: '純粹穩定的遠程弓手（對空 +30%）' },
  { id: 'imp',     lv: 1, cost: 2, name: '烤爐火苗貓',   emoji: '🔥', fam: 'fire',    attackType: 'ranged', animStyle: 'cast',  proj: 'ember',     dmg: 4,   rate: 1.1,  range: 2.5, burn: 3.5, desc: '遠程炭火點燃敵人持續火燒' },
  { id: 'water',   lv: 1, cost: 2, name: '牛奶泡沫貓',   emoji: '🥛', fam: 'elem',    attackType: 'ranged', animStyle: 'cast',  proj: 'milk',      dmg: 5.8,   rate: 1.0,  range: 2.6, tm: [0, 1, 1.1, 1.5], desc: '元素流：買賣元素時全體元素 +1 攻' },
  { id: 'drummer', lv: 1, cost: 2, name: '打蛋奶油貓',   emoji: '🍦', fam: 'aura',    attackType: 'melee',  animStyle: 'smash', proj: 'cream',     dmg: 17.5,   rate: 0.9,  range: 1.4, aura: { spd: 0.15 }, desc: '近戰(1格)｜光環：鄰格攻速 +15%，光環族 +20%' },
  { id: 'ninja',   lv: 1, cost: 2, name: '抹茶忍者貓', emoji: '🍵', fam: 'neutral', attackType: 'ranged', animStyle: 'cast', proj: 'shuriken', dmg: 4.4, rate: 1.0, range: 2.6, multi: 2, desc: '同時向 2 個目標射出手裏劍（金牌 3 個）' },
  { id: 'dash',    lv: 1, cost: 2, name: '麵包刀突襲貓', emoji: '🗡️', fam: 'neutral', attackType: 'melee', animStyle: 'slash', proj: 'dagger', dmg: 6.2, rate: 1.1, range: 2.6, charge: { hp: 112 }, desc: '衝到路上擋住怪物近身砍，有自己的血量；被打倒會趴在原位，下一波復活' },
  { id: 'vacuum',  lv: 1, cost: 2, name: '吸塵器貓', emoji: '🌀', fam: 'mech', attackType: 'ranged', animStyle: 'cast', proj: 'vortex', dmg: 8, rate: 0.85, range: 2.6, suck: { cd: 6, r: 1.7, pull: 0.7 }, desc: '每 6 秒把周圍的怪吸成一團；被吸過的怪 3 秒內，受到機械族傷害 +25%' },
  // ---- Lv.2（7 隻）----
  { id: 'frostbow',lv: 2, cost: 2, name: '糖霜射手貓',   emoji: '🧊', fam: 'frost',   attackType: 'ranged', animStyle: 'bow',   proj: 'icicle',    dmg: 11.5, rate: 1.0,  range: 2.8, slow: { p: 0.3, t: 1.6 }, antiAir: true, desc: '遠程拉弓減速 30%（對空 +30%）' },
  { id: 'rock',    lv: 2, cost: 2, name: '堅果布朗尼貓', emoji: '🍫', fam: 'elem',    attackType: 'melee',  animStyle: 'smash', proj: 'brownie',   dmg: 27,  rate: 0.7,  range: 1.4, kb: 0.32, tm: [0, 1, 1.15, 1.6], desc: '近戰(1格)重擊擊退；元素流成長' },
  { id: 'banner',  lv: 2, cost: 3, name: '可頌騎士貓',   emoji: '🥐', fam: 'aura',    attackType: 'melee',  animStyle: 'slash', proj: 'croissant', dmg: 20,   rate: 0.9,  range: 1.4, aura: { dmg: 0.18 }, grantShield: true, desc: '近戰(1格)｜光環：鄰格 +18% 攻，光環族 +23%；開戰鄰格獲盾' },
  { id: 'pyro',    lv: 2, cost: 3, name: '法棍法師貓',   emoji: '🥖', fam: 'fire',    attackType: 'ranged', animStyle: 'cast',  proj: 'baguette',  dmg: 11,   rate: 0.75, range: 2.6, splash: 0.9, lead: { dmg: 0.25 }, desc: '遠程炙熱法棍造成範圍傷害｜領隊：全場火焰族攻擊 +25%' },
  { id: 'angler',  lv: 2, cost: 3, name: '太妃糖釣手貓', emoji: '🎣', fam: 'neutral', attackType: 'ranged', animStyle: 'cast', proj: 'hook', dmg: 16.8, rate: 0.8, range: 3.0, hook: { every: 3, pull: 1.2 }, desc: '每第 3 擊用糖果鉤把敵人往回拉 1.2 格' },
  { id: 'treant',  lv: 2, cost: 3, name: '薑餅召喚貓',   emoji: '🍪', fam: 'summon',  attackType: 'summon', animStyle: 'summon', noAttack: true, proj: 'cookie', dmg: 0, rate: 0.5, range: 2.0, summon: { name: '薑餅人', emoji: '🍪', sprite: 'gingerbread', hp: 25, dps: 2.3, cd: 5, max: 3 }, lead: { hp: 0.2 }, desc: '純召喚（不普攻）｜召喚薑餅人沿路擋怪，同時最多 3 隻｜領隊：所有召喚物血量 +20%' },
  { id: 'mushy',   lv: 2, cost: 3, name: '毒菇貓', emoji: '🍄', fam: 'summon', attackType: 'ranged', animStyle: 'cast', proj: 'mushy', dmg: 5, rate: 0.8, range: 2.7, toxin: { dps: 2.2, pct: 0.002 }, plant: { cd: 5, max: 3 }, lead: { venom: 1.2 }, desc: '在路上種毒菇，怪踩到就中毒，可以疊加，血越厚扣越多；毒死會傳給旁邊的怪｜領隊：所有召喚物的攻擊都帶毒' },
  // ---- Lv.3（8 隻）----
  { id: 'lucky',   lv: 3, cost: 2, name: '幸運招財貓', emoji: '🪙', fam: 'neutral', attackType: 'ranged', animStyle: 'cast', proj: 'koban', dmg: 11.8, rate: 0.9, range: 2.7, lucky: 1, lead: { crit: 0.12 }, desc: '下一波免費重刷商店：銅 1 次／銀 2 次／金 3 次｜領隊：全場中立族暴擊率 +12%' },
  { id: 'magbot',  lv: 3, cost: 3, name: '米克斯萬用貓', emoji: '🐾', fam: 'neutral', attackType: 'ranged', animStyle: 'cast',  wildFam: true, proj: 'magnet', dmg: 10, rate: 0.95, range: 2.6, battlecry: 2, desc: '【全族通用】戰吼：放置時鄰格永久 +2 攻' },
  { id: 'spark',   lv: 3, cost: 3, name: '跳跳糖雷貓',   emoji: '⚡', fam: 'elem',    attackType: 'ranged', animStyle: 'cast',  proj: 'spark',     dmg: 10,   rate: 0.85, range: 2.8, chain: 3, shock: 3, antiAir: true, desc: '遠程連鎖電擊 3 目標＋感電易傷' },
  { id: 'yeti',    lv: 3, cost: 3, name: '雪糕大白貓',   emoji: '🍨', fam: 'frost',   attackType: 'melee',  animStyle: 'smash', proj: 'snowball',  dmg: 40,rate: 0.8,  range: 1.4, slow: { p: 0.45, t: 2.2 }, stack: { p: 0.15, max: 5 }, lead: { spd: 0.22 }, desc: '近戰(1格)滾雪球｜連打同一隻怪，每下多 15% 傷害（最多 +75%），並強效減速 45%｜領隊：全場冰霜族攻速 +22%' },
  { id: 'eagle',   lv: 3, cost: 3, name: '老鷹可麗餅貓', emoji: '🦅', fam: 'neutral', attackType: 'ranged', animStyle: 'cast', proj: 'croissant', dmg: 36, rate: 0.1, range: 3.4, grab: true, antiAir: true, tm: [0, 1, 1.3, 2.4], desc: '每隔約 10 秒抓起最前面的怪物，丟回剛出來的地方再摔傷；菁英拖回一半，魔王拖回 2 格' },
  { id: 'gear',    lv: 3, cost: 4, name: '發條鬆餅砲貓', emoji: '⚙️', fam: 'mech',    attackType: 'ranged', animStyle: 'cast',  proj: 'waffle',    dmg: 18.6,  rate: 0.85, range: 3.2, desc: '純粹超遠程高攻重砲' },
  { id: 'duo',     lv: 3, cost: 4, size: [2, 1], name: '冰火搭檔貓', emoji: '🧊', fam: 'neutral', attackType: 'ranged', animStyle: 'cast', proj: 'ember', dmg: 7.4, rate: 1.1, range: 3.0, multi: 2, burn: 3.5, slow: { p: 0.3, t: 1.6 }, antiAir: true, tm: [0, 1, 1, 0.7], desc: '佔橫 2 格｜同時打 2 個目標，灼燒＋減速一次到位' },
  { id: 'pepper',  lv: 3, cost: 3, name: '辣椒貓', emoji: '🌶️', fam: 'fire', attackType: 'ranged', animStyle: 'cast', proj: 'pepper', dmg: 17, rate: 0.7, range: 2.7, burn: 5.1, detonate: 1.5, desc: '引爆怪身上的火：剩下的灼燒傷害 1.5 倍一次炸完，並把火傳給旁邊的怪；沒著火的怪會先點燃' },
  // ---- Lv.4（7 隻）----
  { id: 'wolf',    lv: 4, cost: 3, name: '冰沙豹貓',     emoji: '🐺', fam: 'frost',   attackType: 'melee',  animStyle: 'slash', proj: 'icicle',    dmg: 36,  rate: 1.0,  range: 1.45, crit: { p: 0.25, mul: 2.0, cold: 0.6 }, tm: [0, 1, 1, 1.2], lead: { crit: 0.18 }, desc: '近戰(1格)雙刃｜25% 雙倍暴擊；打被減速或冰凍的怪，暴擊率變 60%｜領隊：全場冰霜族暴擊率 +18%' },
  { id: 'smith',   lv: 4, cost: 3, name: '鐵鍋鍛造貓',   emoji: '🍳', fam: 'mech',    attackType: 'melee',  animStyle: 'smash', proj: 'waffle',    dmg: 42,rate: 0.85, range: 1.4, forge: 1, desc: '近戰(1格)鐵鍋｜每波結束鄰格永久 +1 攻，機械族不管多遠都 +2 攻（銀 2 倍、金 3 倍）' },
  { id: 'magcore', lv: 4, cost: 4, name: '電磁烤箱貓',   emoji: '🔩', fam: 'mech',    attackType: 'ranged', animStyle: 'cast',  proj: 'magnet',    dmg: 14.6,  rate: 0.9,  range: 2.8, emp: 3, shock: 3.5, lead: { spd: 0.12 }, desc: '遠程｜每 3 次攻擊釋放 EMP 碎盾｜領隊：全場機械族攻速 +12%' },
  { id: 'storm',   lv: 4, cost: 4, name: '棉花糖風暴貓', emoji: '🌩️', fam: 'elem',    attackType: 'ranged', animStyle: 'cast',  proj: 'spark',     dmg: 16.5,  rate: 0.85, range: 2.9, bolt: { cd: 5, n: 3, mul: 1.6 }, shock: 3, antiAir: true, desc: '每 5 秒從天上落雷，不管多遠都打得到血最多的 3 隻怪，並讓牠們感電' },
  { id: 'lava',    lv: 4, cost: 4, name: '熔岩巧克力貓', emoji: '🌋', fam: 'fire',    attackType: 'ranged', animStyle: 'cast',  proj: 'lava',      dmg: 10.8,  rate: 0.6,  range: 2.6, splash: 1, burn: 5, shred: 0.15, lead: { burn: 0.5 }, desc: '遠程爆炸＋灼燒＋破甲｜領隊：全場灼燒傷害 +50%' },
  { id: 'tower',   lv: 4, cost: 5, size: [1, 2], name: '疊疊樂射手塔', emoji: '🗼', fam: 'elem', attackType: 'ranged', animStyle: 'bow', proj: 'muffin', dmg: 14.8, rate: 1.0, range: 4.3, splash: 0.75, antiAir: true, lead: { spd: 0.12 }, desc: '佔直 2 格｜站得高看得遠，超遠射程＋小範圍爆炸｜領隊：全場元素族攻速 +12%' },
  { id: 'knight',  lv: 4, cost: 5, name: '泡芙騎士長貓', emoji: '🛡️', fam: 'summon',  attackType: 'summon', animStyle: 'summon', noAttack: true, proj: 'cookie', dmg: 0, rate: 0.5, range: 2.0, summon: { name: '騎士', emoji: '🛡️', sprite: 'ally_knight', hp: 48, dps: 4.4, cd: 5.5, max: 2, boom: 0.12 }, lead: { sdmg: 0.3 }, desc: '純召喚（不普攻）｜召喚 2 隻泡芙騎士擋怪，被打倒時奶油爆開，炸傷周圍怪物，並把每隻怪震退一次｜領隊：所有召喚物攻擊 +30%' },
  // ---- Lv.5（7 隻）----
  { id: 'assassin',lv: 5, cost: 4, name: '水果刀刺客貓', emoji: '🗡️', fam: 'neutral', attackType: 'melee',  animStyle: 'slash', proj: 'dagger',    dmg: 65,  rate: 1.05, range: 1.45, crit: { p: 0.15, mul: 2.0, toxic: 0.6 }, exec: 0.15, lead: { cdmg: 0.6 }, desc: '近戰(1格)斬擊｜斬殺低血量小怪；15% 雙倍暴擊，打中毒的怪變 60%｜領隊：全場中立族暴擊傷害 +60%' },
  { id: 'clock',   lv: 5, cost: 4, name: '時光咖啡貓', emoji: '🕰️', fam: 'aura', attackType: 'ranged', animStyle: 'cast', proj: 'gearclock', dmg: 27, rate: 0.8, range: 2.8, aura: { spd: 0.12 }, warp: { cd: 8, p: 0.4, t: 2.2 }, desc: '每 8 秒讓全場敵人時間變慢 40%；鄰格攻速 +12%' },
  { id: 'queen',   lv: 5, cost: 5, name: '冰雪馬卡龍貓', emoji: '❄️', fam: 'frost',   attackType: 'ranged', animStyle: 'cast',  proj: 'snowball',  dmg: 26.5,  rate: 0.75, range: 2.9, freeze: { t: 0.9, r: 1.3 }, purify: 9, antiAir: true, desc: '遠程連鎖冰凍＋淨化鄰格異常' },
  { id: 'horn',    lv: 5, cost: 5, name: '餐鈴號角貓',   emoji: '📯', fam: 'aura',    attackType: 'ranged', animStyle: 'cast',  wildFam: true, proj: 'croissant', dmg: 11.5, rate: 0.75, range: 2.5, aura: { dmg: 0.22, spd: 0.13 }, desc: '【全族通用】遠程雙光環強化鄰格' },
  { id: 'elemking',lv: 5, cost: 5, name: '烘焙元素王貓', emoji: '🌀', fam: 'elem',    attackType: 'ranged', animStyle: 'cast',  proj: 'spark',     dmg: 13,  rate: 0.85, range: 3.1, chain: 5, shock: 4, antiAir: true, desc: '遠程 5 目標雷擊；元素成長翻倍' },
  { id: 'fatcat',  lv: 5, cost: 7, size: [2, 2], name: '巨無霸胖橘貓', emoji: '🐈', fam: 'neutral', attackType: 'melee', animStyle: 'smash', proj: 'cream', dmg: 48.1, rate: 0.24, range: 5.2, splash: 1.45, kb: 0.45, heavy: true, leap: true, desc: '佔 4 格｜每隔幾秒跳到怪物最多的地方重壓，威力超大，不會傷到自己人；不怕被吞、換位、退回' },
  { id: 'hypno',   lv: 5, cost: 5, name: '催眠貓', emoji: '🍭', fam: 'summon', attackType: 'ranged', animStyle: 'cast', proj: 'swirl', dmg: 14, rate: 0.8, range: 3.2, charm: { cd: 12 }, desc: '每 12 秒催眠怪物，讓牠轉身回頭攻擊後面的怪（算召喚物）｜銅：1 隻小怪；銀：2 隻，可控制菁英；金：3 隻，連魔王也能控制' },
  // ---- Lv.6（6 隻）----
  { id: 'heart',   lv: 6, cost: 5, name: '永凍刨冰貓',   emoji: '💎', fam: 'frost',   attackType: 'ranged', animStyle: 'cast',  proj: 'snowball',  dmg: 17,  rate: 0.65, range: 3.1, freeze: { t: 0.85, r: 1.7, m3: 1.05 }, pct: 0.025, cry: '冰封時刻', desc: '【每波一次】第一隻怪物走過半路時，全場怪物冰凍 3 秒｜大範圍冰凍＋百分比重傷' },
  { id: 'unicorn', lv: 6, cost: 5, name: '彩虹獨角獸貓', emoji: '🦄', fam: 'elem', attackType: 'ranged', animStyle: 'cast', proj: 'rainbow', dmg: 23, rate: 0.7, range: 3.4, pierce: true, antiAir: true, cry: '彩虹祝福', desc: '【登場】全體元素族永久 +15 攻、攻速 +10%｜彩虹光束貫穿直線敵人（對空）' },
  { id: 'dragon',  lv: 6, cost: 6, name: '龍炎烤鴨貓',   emoji: '🐉', fam: 'fire',    attackType: 'ranged', animStyle: 'cast',  proj: 'dragon',    dmg: 24,  rate: 0.62, range: 3.1, splash: 1.4, burn: 13, antiAir: true, cry: '龍炎咆哮', desc: '【登場】全場貓咪永久 +6 攻｜範圍爆炸＋強力灼燒（對空）' },
  { id: 'titan',   lv: 6, cost: 6, name: '泰坦攪拌機貓', emoji: '🤖', fam: 'mech',    attackType: 'ranged', animStyle: 'cast',  proj: 'waffle',    dmg: 34,  rate: 1.05, range: 3.4, kb: 0.4, antiAir: true, cry: '全力複製', desc: '【登場】免費再得 1 張場上星等最高貓咪的卡（六星除外）｜超遠程擊退重砲（對空）' },
  { id: 'angel',   lv: 6, cost: 6, name: '天使舒芙蕾貓', emoji: '👼', fam: 'summon',  attackType: 'summon', animStyle: 'summon', noAttack: true, proj: 'cookie', dmg: 0, rate: 0.5, range: 2.0, summon: { name: '天使', emoji: '👼', sprite: 'ally_angel', hp: 130, dps: 6, cd: 5, max: 1 }, purify: 6, cry: '天使賜福', desc: '【登場】選場上 1 隻四星以下的貓咪，直接升成三階金牌｜純召喚：召喚 1 位守護天使擋怪並淨化鄰格' },
  { id: 'maestro', lv: 6, cost: 6, name: '指揮家貓', emoji: '🎼', fam: 'aura', attackType: 'ranged', animStyle: 'cast', proj: 'note', dmg: 64, rate: 0.75, range: 3.0, antiAir: true, aura: { encore: 0.6 }, tm: [0, 1, 1.3, 1.8], cry: '安可', desc: '【登場】鄰格貓咪永久攻速 +12%｜光環：鄰格貓咪每次攻擊有 60% 機率馬上再打一次，光環族更高' },
  // ---- V4 新增貓咪（6 隻，合計 48 隻）----
  { id: 'tiramisu', lv: 2, cost: 3, name: '提拉米蘇貓', emoji: '🍰', fam: 'aura',   attackType: 'ranged', animStyle: 'cast', proj: 'cream',   dmg: 14, rate: 0.85, range: 2.6, kb: 0.28, aura: { spd: 0.12 }, desc: '遠程咖啡奶油翻面擊退＋光環：鄰格攻速 +12%' },
  { id: 'cheese',   lv: 3, cost: 3, name: '起司拉絲貓', emoji: '🧀', fam: 'elem',   attackType: 'ranged', animStyle: 'cast', proj: 'cheese',  dmg: 12, rate: 0.85, range: 2.8, chain: 2, slow: { p: 0.28, t: 1.8 }, tm: [0, 1, 1.15, 1.6], desc: '遠程拉絲牽制 2 目標減速；元素流成長' },
  { id: 'pinball',  lv: 3, cost: 4, name: '彈珠糖貓',   emoji: '🍬', fam: 'mech',   attackType: 'ranged', animStyle: 'cast', proj: 'pinball', dmg: 16, rate: 0.9,  range: 3.0, chain: 3, antiAir: true, desc: '遠程彈珠糖在敵群間彈射 3 次（金牌 5 次，對空）' },
  { id: 'carpet',   lv: 4, cost: 4, name: '可麗餅飛毯貓', emoji: '🥞', fam: 'summon', attackType: 'ranged', animStyle: 'cast', proj: 'rainbow', dmg: 18, rate: 0.78, range: 2.9, kb: 0.36, grantShield: true, antiAir: true, desc: '遠程飛毯擊退＋開戰鄰格獲糖霜盾（對空）' },
  { id: 'mirror',   lv: 4, cost: 4, name: '鏡面糖衣貓', emoji: '🪞', fam: 'frost',  attackType: 'ranged', animStyle: 'cast', proj: 'icicle',  dmg: 22, rate: 0.82, range: 3.1, slow: { p: 0.35, t: 2.0 }, pierce: true, antiAir: true, desc: '冰晶鏡光貫穿直線敵人並強效減速（對空）' },
  { id: 'mortar',   lv: 5, cost: 5, name: '酥皮迫擊貓', emoji: '🥧', fam: 'fire',   attackType: 'ranged', animStyle: 'cast', proj: 'mortar',  dmg: 32, rate: 0.56, range: 3.8, splash: 1.35, burn: 8, shred: 0.2, antiAir: true, desc: '超遠程酥皮迫擊砲：大範圍爆炸＋灼燒＋破甲' },
];

const SPELLS = [
  { id: 'potion',      lv: 1, name: '奶油強化',   emoji: '🧪', sprite: 'spell_potion',      fam: 'spell', cost: 1, spell: 'buffUnit',    amount: 5,   badge: '+5攻',  desc: '拖到貓咪身上：永久 +5 攻擊力（階級越高加越多：銀 +8、金 +12）' },
  { id: 'sugarshield', lv: 1, name: '糖霜防護罩', emoji: '🛡️', sprite: 'spell_sugarshield', fam: 'spell', cost: 1, spell: 'sugarShield', amount: 2,   badge: '護盾2', desc: '拖到貓咪身上：2 層糖霜護盾（擋暈眩／凍結），主堡護盾 +4' },
  { id: 'wallshield',  lv: 2, name: '餅乾城牆',   emoji: '🏰', sprite: 'spell_wallshield',  fam: 'spell', cost: 2, spell: 'wallShield',  amount: 8,   badge: '盾+8',  desc: '拖到戰場：主堡護盾 +8，並回復 3 血' },
  { id: 'frosttrap',   lv: 3, name: '冰霜陷阱',   emoji: '❄️', sprite: 'spell_frosttrap',   fam: 'spell', cost: 1, spell: 'frostTrap', foe: true,   amount: 2.5, badge: '冰凍',  desc: '拖到戰場：範圍內敵人凍結 2.5 秒並減速 50%' },
  { id: 'haste',       lv: 4, name: '熱茶提神',   emoji: '🍵', sprite: 'spell_haste',       fam: 'spell', cost: 2, spell: 'haste',       amount: 0.25, badge: '速+25%',desc: '拖到貓咪身上：永久攻速 +25%，並為烤箱預熱 +30%' },
  // ---- V4 新增法術（5 張，合計 10 張）----
  { id: 'movebag',      lv: 1, name: '乾坤袋',     emoji: '🎒', sprite: 'spell_movebag',      fam: 'spell', cost: 1, spell: 'moveBag',      amount: 3,    badge: '盾+攻', desc: '拖到貓咪身上：永久 +3 攻、+1 層糖霜護盾並重置冷卻' },
  { id: 'whiskreset',   lv: 2, name: '攪拌器重置', emoji: '🥄', sprite: 'spell_whiskreset',   fam: 'spell', cost: 1, spell: 'whiskReset',   amount: 0.4,  badge: '減冷卻',desc: '拖到戰場：右側技能冷卻立刻縮短 40%，烤箱預熱 +20%' },
  { id: 'carameltape',  lv: 2, name: '焦糖膠帶',   emoji: '🍯', sprite: 'spell_carameltape',  fam: 'spell', cost: 1, spell: 'caramelTape',  foe: true, amount: 0.65, badge: '黏住',  desc: '拖到戰場：範圍敵人減速 65% 並破甲 4 秒' },
  { id: 'roulette',     lv: 3, name: '幸運轉盤',   emoji: '🎡', sprite: 'spell_roulette',     fam: 'spell', cost: 2, spell: 'roulette',     amount: 1,    badge: '驚喜',  desc: '拖到戰場：隨機獲得全場 +2 攻、主堡 +6 盾或免費法術卡' },
  { id: 'doubleferment',lv: 4, name: '雙倍發酵',   emoji: '✨', sprite: 'spell_doubleferment',fam: 'spell', cost: 2, spell: 'doubleFerment',amount: 6,    badge: '雙倍',  desc: '拖到貓咪身上：永久 +6 攻、+20% 攻速並觸發護盾' },
];

// 特殊卡 (不會出現在商店)
const SPECIAL = [
  { id: 'golddough', lv: 3, name: '金色麵糰', emoji: '🥯', fam: 'spell', cost: 0, spell: 'wild', noShop: true, badge: '升階', desc: '萬用卡：拖到單位上，視為同名卡直接合體升階' },
];
const CARD = {};
[...CARDS, ...SPELLS, ...SPECIAL].forEach(c => { CARD[c.id] = c; });

// 開局貓咪領主 (3 位免費，其他用鑽石聘請：越強、越華麗越貴)
const KEEPERS = [
  { id: 'boss',       name: '三花大領主', type: '經濟節奏型', skill: '批發優惠', emoji: '😺', sprite: 'keeper_boss', costDia: 0,
    desc: '廚房升級費用全程 -1G；每購買 3 張卡牌自動返還 1G。', fit: '萬用穩健，快速找齊核心卡' },
  { id: 'pastry',     name: '糖霜女爵', type: '防禦護盾型', skill: '糖霜守護', emoji: '🤍', sprite: 'keeper_pastry', costDia: 0,
    desc: '每波開戰時，全場貓咪鋪上「糖霜薄盾」且主堡額外 +3 護盾，抵擋拆塔怪與時停怪。', fit: '克制拆塔怪、凍結怪多的關卡' },
  { id: 'cashier',    name: '虎斑財政官', type: '經濟節奏型', skill: '貼心退費', emoji: '🧾', sprite: 'keeper_cashier', costDia: 0,
    desc: '每波前 2 次重刷免費；每波前 2 次出售全額退費，首次出售讓隨機貓咪 +2 攻。', fit: '多翻牌找對子、靈活換陣' },
  { id: 'astro',      name: '黑貓占星師', type: '技能連擊型', skill: '魔力烘焙', emoji: '🔮', sprite: 'keeper_astro', costDia: 2,
    desc: '右側技能冷卻 -25%；施放技能烤箱熱度 1.6 倍，每波開戰初始熱度 +15%。', fit: '頻繁按技能救場、穩定開黃金出爐' },
  { id: 'apprentice', name: '橘貓小領主', type: '合體養成型', skill: '大塊頭秘方', emoji: '🥯', sprite: 'keeper_apprentice', costDia: 1,
    desc: '每關第 2 波結束送 1 張「金色麵糰」；每完成 1 次金牌（3階）合體額外 +1G 小費。', fit: '快速合成金牌大貓爆獎勵卡' },
  // ---- 商店解鎖新領主（參考爐石戰場英雄能力） ----
  { id: 'auctioneer', name: '異瞳伯爵', type: '高費折扣型', skill: '黑市拍賣', emoji: '👑', sprite: 'elemking_3', costDia: 1,
    desc: '每波商店第 1 格固定為 1G 特價卡；每次購買 ≥5G 高費卡，隨機 1 隻貓咪永久 +2 攻。', fit: '快速成型高費大哥陣容' },
  { id: 'dragonchef', name: '炎龍領主', type: '任務覺醒型', skill: '烈焰試煉', emoji: '🐉', sprite: 'dragon_3', costDia: 3,
    desc: '每關擊殺達 10 隻怪後覺醒「炎龍爐心」，之後每波結束最左與最右兩隻貓咪永久 +4 攻、+8% 攻速。', fit: '中後期極致養大雙核心' },
  { id: 'icequeen',   name: '冰雪女皇',   type: '冰封複製型', skill: '冰封複製', emoji: '❄️', sprite: 'queen_3', costDia: 3,
    desc: '凍結商店進入下一波時，免費複製 1 張第 1 格凍結貓咪（0G）加入卡牌堆（每波一次）。', fit: '精準追三連、穩穩合成金牌' },
  // ---- 十位新領主 ----
  { id: 'tank',      name: '大胖男爵',   type: '超厚血量型', skill: '皮厚肉多', emoji: '🐈', sprite: 'fatcat_3', costDia: 1,
    desc: '沒有任何特殊能力，但是主堡血量是別人的兩倍（60 血）。', fit: '新手練習、想慢慢養陣容' },
  { id: 'twins',     name: '雙子領主',   type: '開局複製型', skill: '買一送一', emoji: '👯', sprite: 'keeper_twins', costDia: 1,
    desc: '每關第一次放上場的貓咪，免費再送一張同名卡。', fit: '開局就要二階的快攻陣' },
  { id: 'gambler',   name: '招財賭神',   type: '重刷驚喜型', skill: '手氣正旺', emoji: '🎲', sprite: 'lucky_3', costDia: 1,
    desc: '每重刷商店 3 次，免費獲得 1 張目前廚房等級的隨機貓咪。', fit: '喜歡一直翻牌找驚喜' },
  { id: 'phoenix',   name: '浴火麵包師', type: '絕地重生型', skill: '浴火重生', emoji: '🔥', sprite: 'lava_3', costDia: 2,
    desc: '每關一次：主堡倒下時以 15 血復活，並把所有怪物往回震退、灼燒 4 秒。', fit: '高難度關卡的第二條命' },
  { id: 'general',   name: '鐵甲將軍',   type: '近戰強化型', skill: '衝鋒號令', emoji: '⚔️', sprite: 'banner_3', costDia: 1,
    desc: '所有近戰貓咪攻擊力 +45%，射程 +0.3 格。', fit: '近戰貓、胖橘貓陣容' },
  { id: 'captain',   name: '望遠鏡船長', type: '遠程強化型', skill: '千里眼', emoji: '🔭', sprite: 'archer_3', costDia: 2,
    desc: '所有遠程貓咪攻擊 +10%、射程 +0.6 格，對菁英和魔王傷害 +20%。', fit: '遠程火力陣、魔王關' },
  { id: 'breeder',   name: '巨貓飼養官', type: '大貓專精型', skill: '大胃王料理', emoji: '🍖', sprite: 'smith_3', costDia: 1,
    desc: '佔 2 格、4 格的大貓咪便宜 2G，攻擊力 +30%。', fit: '胖橘貓、疊疊樂、冰火搭檔' },
  { id: 'pirate',    name: '海盜釣手',   type: '戰鬥搜刮型', skill: '戰利品', emoji: '🏴‍☠️', sprite: 'angler_3', costDia: 3,
    desc: '每波打倒 12 隻以上怪物，下一波免費得 1 張貓咪；打倒菁英再多 1 張。', fit: '怪越多越賺、快速鋪場' },
  { id: 'timelord',  name: '時光領主',   type: '時間操控型', skill: '慢慢來', emoji: '🕰️', sprite: 'clock_3', costDia: 5,
    desc: '所有怪物移動速度 -12%。', fit: '疾風山谷、怕漏怪的陣容' },
  { id: 'fairy',     name: '彩虹仙子',   type: '完美守護型', skill: '彩虹祝福', emoji: '🌈', sprite: 'unicorn_3', costDia: 7,
    desc: '每波主堡沒受傷，全體貓咪永久 +2 攻；受傷了則回復 3 血。', fit: '穩紮穩打、越打越強' },
  // ---- 會施放專屬法術的領主（戰鬥中按右側的法術按鈕） ----
  { id: 'thunder',   name: '雷光魔女',   type: '專屬法術型', skill: '雷神之怒', emoji: '⚡', sprite: 'spark_3', costDia: 2, cast: { cd: 28, ico: 'el_bolt_strike' },
    desc: '專屬法術：落雷轟炸全場怪物並麻痺 0.8 秒，廚房等級越高越痛。', fit: '怪物一大群、想自己放大招' },
  { id: 'diva',      name: '糖果歌姬',   type: '專屬法術型', skill: '安可', emoji: '🎤', sprite: 'drummer_3', costDia: 1, cast: { cd: 45, ico: 'el_star_petal' },
    desc: '專屬法術：右側所有技能立刻冷卻完成，烤箱預熱 +30%。', fit: '多種族陣容、狂放技能' },
  { id: 'abbess',    name: '天使院長',   type: '專屬法術型', skill: '天使降臨', emoji: '👼', sprite: 'angel_3', costDia: 2, cast: { cd: 34, ico: 'el_feather_gold' },
    desc: '專屬法術：召喚 2 位天使到前線擋怪，主堡回復 2 血。', fit: '缺坦克、想穩穩守住' },
  { id: 'goldchef',  name: '黃金大廚',   type: '專屬法術型', skill: '巨人大餐', emoji: '🍽', sprite: 'titan_3', costDia: 2, cast: { cd: 30, ico: 'ring_atk' },
    desc: '專屬法術：場上攻擊最高的貓咪 8 秒內攻擊力變成 2.5 倍。', fit: '專心養一隻大主力' },
  { id: 'shadow',    name: '暗影公爵',   type: '專屬法術型', skill: '暗影處決', emoji: '🗡', sprite: 'assassin_3', costDia: 5, cast: { cd: 30, ico: 'vfx_slash' },
    desc: '專屬法術：斬擊血最多的 3 隻怪物，各削掉 35% 最大血量（菁英 15%、魔王 6%）。', fit: '厚血怪、菁英與魔王關' },
  { id: 'iceheart',  name: '冰心公主',   type: '專屬法術型', skill: '絕對零度', emoji: '💎', sprite: 'heart_3', costDia: 7, cast: { cd: 34, ico: 'ico_ice' },
    desc: '專屬法術：全場怪物瞬間冰凍 2.5 秒（魔王 1 秒）。', fit: '怕漏怪、爭取輸出時間' },
];
const kFace = k => `./assets/keepers/face/${k.id}.webp`;
const keeper = () => KEEPERS.find(k => k.id === S.keeper) || null;
const isKeeper = id => S && S.keeper === id;
const HEAT_MAX = 100, GOLDEN_TIME = 8;

// 種族羈絆說明 (2 / 4 / 6 隻啟動，米克斯/號角為全族通用)
const SYN_INFO = {
  fire:   { name: '火焰', deck: '燎原流', s2: '灼燒傷害 +40%', s4: '灼燒怪死亡會爆炸', s6: '灼燒中的怪，受到所有傷害 +45%', how: '先讓怪全部著火，再用辣椒貓引爆，火會一隻傳一隻。怪越多越強。', core: ['imp', 'pyro', 'pepper', 'lava', 'mortar', 'dragon'], pair: ['vacuum', 'magbot'] },
  frost:  { name: '冰霜', deck: '冰封獵殺流', s2: '減速、冰凍時間 +30%', s4: '冰凍中的怪受到傷害 +40%', s6: '打被減速或冰凍的怪，全體貓咪暴擊率 +55%', how: '先用糖霜射手和馬卡龍把怪定住，再讓冰沙豹爆擊收割。', core: ['frostbow', 'yeti', 'wolf', 'mirror', 'queen', 'heart'], pair: ['clock', 'duo'] },
  elem:   { name: '元素', deck: '元素成長流', s2: '每打出一隻元素貓，成長多 +1；連鎖電擊 +1 目標', s4: '感電的怪多受 30% 傷害', s6: '元素族攻速 +20%', how: '一直買元素貓、賣元素貓，全族攻擊每次都永久變高。越後面越可怕。', core: ['water', 'rock', 'cheese', 'spark', 'storm', 'tower', 'elemking', 'unicorn'], pair: ['magbot', 'horn'] },
  mech:   { name: '機械', deck: '超載養成流', s2: '機械族攻速 +18%', s4: '機械族攻擊 +18%', s6: '每 9 秒全族超載 3 秒，攻速加倍', how: '早點放鐵鍋鍛造貓，每波全場機械永久加攻；吸塵器把怪吸成一團再一起打。', core: ['vacuum', 'pinball', 'gear', 'smith', 'magcore', 'titan'], pair: ['magbot', 'horn'] },
  summon: { name: '召喚', deck: '人海流', s2: '召喚物血量、攻擊 +40%', s4: '召喚物登場時震退周圍的怪', s6: '每隻召喚貓同時多召喚 1 隻', how: '用召喚物把路塞滿，毒菇貓讓牠們的攻擊帶毒，催眠貓再把怪變成自己人。', core: ['treant', 'mushy', 'carpet', 'knight', 'hypno', 'angel'], pair: ['assassin', 'tower'] },
  aura:   { name: '光環', deck: '指揮官流', s2: '光環效果 +25%', s4: '開戰時全場獲得 1 層糖霜盾', s6: '鄰格以外的貓咪也吃得到光環（25% 效果）', how: '光環貓圍在主力旁邊，主力一隻抵三隻，指揮家貓還會讓牠再打一次；湊到 6 隻，光環就擴散到全場。', core: ['drummer', 'tiramisu', 'banner', 'clock', 'horn', 'maestro'], pair: ['assassin', 'fatcat'] },
  neutral:{ name: '中立', deck: '暴擊流', s2: '中立族暴擊率 +15%', s4: '中立族暴擊傷害 +75%', s6: '中立族暴擊率再 +25%', how: '招財貓加暴擊率、刺客加暴擊傷害，忍者和冰火搭檔打得多就暴得多。', core: ['archer', 'ninja', 'dash', 'angler', 'lucky', 'eagle', 'duo', 'assassin', 'fatcat'], pair: ['drummer', 'banner'] },
};
window.TD_DATA = { FAMILY, CARDS, SPELLS, SPECIAL, CARD, KEEPERS, SYN_INFO };
})();
