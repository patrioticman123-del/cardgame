# 領主喵喵：烤箱保衛戰

爐石戰棋 × 極簡守塔，單人休閒 PWA。純 HTML/CSS/JS，不需建置。

## 本機執行
- 雙擊 `start-local.bat` → 自動開啟 http://localhost:5173
  （需要 Node.js 或 Python；localhost 預設不啟用 Service Worker，改檔重新整理就看得到）
- 也可直接雙擊 `index.html` 遊玩（離線快取功能在 file:// 下不啟用）
- 想在本機測試離線快取：開 http://localhost:5173/?sw=1

## 檔案
| 檔案 | 用途 |
|---|---|
| index.html / style.css / data.js / game.js | 遊戲本體（`data.js` 為獨立靜態資料表，支援 `file://` 直接雙擊開啟） |
| manifest.json / sw.js / icons/ | PWA (加入主畫面、離線) |
| assets/units/<卡牌id>.png | 角色精靈圖 (有檔就用，沒有用 Emoji) |
| assets/enemies/<名稱>.png | 怪物/薑餅人精靈圖 |
| docs/ | 規格書與美術參考圖 (部署時可不上傳) |
| dev/serve.js, start-local.bat | 本機測試用 |

精靈圖對應：archer=瑪芬弓手貓、pyro=法棍法師貓、drummer=打蛋奶油貓、banner=可頌騎士貓、treant=薑餅召喚貓；
enemies：slime_red/blue/yellow/purple/green/brown、pudding(菁英)、cake_boss(Boss)、gingerbread(召喚的薑餅人)。
三階段外觀：assets/units/<id>_1.png / _2.png / _3.png（小／中／大），沒有時退回 <id>.png。
店長：assets/keepers/keeper_boss / pastry / cashier / astro / apprentice.png
地圖地形：assets/maps/map1~5.jpg（林間曲徑／雙折峽谷／迷蹤迴廊／護城河／魔王祭壇），路徑與格子由程式畫在上面。
其他：assets/units/golddough.png（金色麵糰）、assets/enemies/smasher.png（拆塔怪）、freezer.png（凍結怪）、assets/ui/oven.png、sugar.png
背景音樂：assets/audio/bgm.mp3（Gemini 生成，選單可開關）

新增圖片時，記得把檔名加到 game.js 的 `SPRITE_FILES` 與 sw.js 的 `CORE_ASSETS`。

## 遊戲版本與更新
- 玩家可到「設定 → 版本與更新」查看目前版本、檢查新版，下載完成後按「立即更新」。
- 每次發布請同步調高 `game.js` 的 `GAME_VERSION` 與 `sw.js` 的 `SHELL_CACHE` 編號，並將兩者與其他變更一起部署。更新會保留本機存檔。

## Cloudflare Pages 部署
Framework preset: None、Build command: 留空、Build output directory: `/`

## v42 黏著度系統
- 幣值：10 星＝1 鑽石（`STAR_PER_DIA`）。領主用鑽石（`KEEPERS` 的 `costDia`，1～7 顆），造型用星星（`SKINS`／`CASTLES` 的 `cost`）。
- 商城：`showShop`（列表）、`showShopItem`（大圖）。
- 每日任務 `TASKS`、七天簽到 `SIGN`、每日挑戰規則 `RULES`、無盡模式、圖鑑徽章 `CAT_LV`／`CAT_STORY`、烘焙坊 `BREAD_*` 都在 game.js 的「v42 黏著度系統」段落。
- 無盡模式每天次數：`ENDLESS_TRIES`（目前 3 次）。
- 特殊模式進行時，主線進度暫存在 localStorage `tavernDefense.camp.v1`。
- 造型圖（Flow 生成）：assets/skins/<id>.png（4 格攻擊動畫）、<id>_big.webp（商城大圖）、<id>_ico.webp；城堡 assets/ui/castle_*.png。
- 經濟目標：每天認真玩約 31 天拿完（前期快、後期慢）。
- 隱藏功能：圖鑑標題連點 10 下全部解鎖，再 10 下還原（`secretTap`）。不想讓玩家用就刪掉它的 click 綁定。

## v45 平衡
- 各星等數量 7/7/8/7/7/6；商店依廚房等級權重表抽星等、再從該星等平均抽一隻（`SHOP_WEIGHTS`／`rollCard`）。
- 花費 2～7 金，同花費時星等越高越強；數值用自動對戰校準。
- 召喚物有在場上限（`summon.max`：薑餅 3、騎士 2、天使 1），升階倍率 `SUMMON_MUL`。
- 三合一免費卡放在 `S.gift`，浮在牌堆中央，要先放好。
- 被打倒的突襲貓：assets/units/dash_down_1~3.png（Flow 生成）。
- v46：六星登場效果 `starCry`／`openAngel`／`heartFreeze`；老鷹可把魔王拖回 2 格；圖鑑記住捲動位置。
- v47：全貓咪重新平衡（星等定級、費用小幅加成；`tm`＝各階微調倍率）。新能力：雪糕 `stack`、冰沙豹 `crit.cold`、風暴 `bolt`、鍛造 `forge`、騎士 `summon.boom`。
- v48：七大流派。`SYN_INFO` 2/4/6 羈絆、卡片 `lead`＝全場同族領隊（同名取最高階）、`calcTribes` 統一計算、種族特餐 `BOONS.tribe`、圖鑑「流派」分頁；怪物 `BAL.grow` 1.2→1.24。
- v49：新增 5 隻貓（42 隻）：`vacuum` 吸塵器(suck)、`mushy` 毒菇(toxin/plant/lead.venom)、`pepper` 辣椒(detonate)、`hypno` 催眠(charm，怪暫時放進 rt.allies 的 `ch`)、`maestro` 指揮家(aura.encore)。刺客改成對中毒怪高暴擊。
- v53：催眠貓改版（`CHARM`）：怪物會轉身、面向前方走回去並攻擊；銅 1 隻小怪、銀 2 隻可含菁英、金 3 隻可含魔王；被打到撐不住會醒來、只留一部分傷，不再等於白送擊殺。
- v54：分批載入（`ASSET`／`stageNeed`／`stageSoon`／`tutNeed`）與進度條 `loadGate`；開場影片只播第一次（`META.intro`），離線版等圖片都載完（事件 `td:loaded`）才開始存。新增圖片要在 `loadSprites` 登記。
