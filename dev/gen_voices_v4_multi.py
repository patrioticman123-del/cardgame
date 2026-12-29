import asyncio, os
import edge_tts

OUT_DIR = r"D:\cardgame\assets\audio\voice"
os.makedirs(OUT_DIR, exist_ok=True)

# 依照角色個性分配完全不同音色的 Neural 聲音（與 Speechma 同源多角色聲線）
LINES = [
    # 重錄瑪芬弓手貓（拿掉「瑪芬箭～咻」，改用活潑卡通聲線）
    ("archer",     "zh-CN-XiaoyiNeural",   "瑪芬弓手，瞄準發射！"),
    # 補齊舊貓咪（各給不同特色聲音）
    ("dash",       "zh-CN-YunxiNeural",    "麵包刀突襲，讓我衝去切開牠們！"),
    ("eagle",      "zh-CN-YunjianNeural",  "老鷹俯衝，抓起來丟回去！"),
    # 6 隻新貓咪（台詞 100% 對齊 data.js 技能，每隻聲線完全不同！）
    ("tiramisu",   "zh-TW-HsiaoYuNeural",  "提拉米蘇貓，咖啡奶油翻面擊退！"),
    ("cheese",     "zh-CN-XiaoyiNeural",   "起司拉絲貓，把你們通通黏住減速！"),
    ("pinball",    "zh-CN-YunxiaNeural",   "彈珠糖貓，糖球連續彈射囉！"),
    ("carpet",     "zh-TW-HsiaoChenNeural","可麗餅飛毯貓，飛毯擊退加護盾！"),
    ("mirror",     "zh-CN-XiaoxiaoNeural", "鏡面糖衣貓，冰晶鏡光貫穿減速！"),
    ("mortar",     "zh-CN-YunjianNeural",  "酥皮迫擊貓，重砲灼燒轟炸！"),
    # 5 支系統旁白（沉穩男聲／熱血男聲／活潑女聲區隔開來）
    ("boss_warn",  "zh-CN-YunjianNeural",  "注意！強大的甜點魔王來襲！"),
    ("elite_warn", "zh-CN-YunyangNeural",  "小心，菁英大怪登場了！"),
    ("lose",       "zh-CN-YunyangNeural",  "烤箱失守了，重整旗鼓再來一次吧！"),
    ("event_pop",  "zh-CN-XiaoxiaoNeural", "烘焙坊發生特別事件囉！"),
    ("recipe_hit", "zh-CN-XiaoyiNeural",   "太棒了！觸發隱藏聯名食譜！"),
]

async def gen_one(vid, voice, text):
    out = os.path.join(OUT_DIR, f"{vid}.mp3")
    fallbacks = [voice, "zh-CN-XiaoyiNeural", "zh-TW-HsiaoChenNeural", "zh-TW-HsiaoYuNeural"]
    for v in fallbacks:
        for attempt in range(2):
            try:
                await edge_tts.Communicate(text, v).save(out)
                if os.path.exists(out) and os.path.getsize(out) > 500:
                    print(f"OK {vid}.mp3 -> {v} ({os.path.getsize(out)} B) | {text}")
                    return True
            except Exception as e:
                print(f"  retry {vid} ({v}): {e}")
                await asyncio.sleep(0.4)
    print(f"FAIL {vid}.mp3")
    return False

async def main():
    for item in LINES:
        await gen_one(*item)

if __name__ == "__main__":
    asyncio.run(main())
