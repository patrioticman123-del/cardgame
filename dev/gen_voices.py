import asyncio, os
import edge_tts

OUT_DIR = r"D:\cardgame\assets\audio\voice"
os.makedirs(OUT_DIR, exist_ok=True)

LINES = [
    ("dash",       "zh-TW-HsiaoChenNeural", "讓我衝去切開牠們！"),
    ("eagle",      "zh-TW-HsiaoChenNeural", "從天而降，抓走啦！"),
    ("tiramisu",   "zh-TW-HsiaoYuNeural",   "飄飄提拉米蘇，高台開打囉！"),
    ("cheese",     "zh-TW-HsiaoChenNeural", "拉絲起司，把你們綁在一起！"),
    ("pinball",    "zh-TW-HsiaoYuNeural",   "焦糖彈珠，準備好彈來彈去囉！"),
    ("carpet",     "zh-TW-HsiaoChenNeural", "千層傳送帶，請你們往回走！"),
    ("mirror",     "zh-TW-HsiaoChenNeural", "鏡面蛋糕，複製你的最強絕招！"),
    ("mortar",     "zh-TW-HsiaoChenNeural", "棉花糖迫擊砲，遠距離轟炸！"),
    ("boss_warn",  "zh-TW-HsiaoChenNeural", "注意！強大的甜點魔王來襲！"),
    ("elite_warn", "zh-TW-HsiaoChenNeural", "小心，菁英大怪登場了！"),
    ("lose",       "zh-TW-HsiaoChenNeural", "烤箱失守了，重整旗鼓再來一次吧！"),
    ("event_pop",  "zh-TW-HsiaoChenNeural", "烘焙坊發生特別事件囉！"),
    ("recipe_hit", "zh-TW-HsiaoChenNeural", "太棒了！觸發隱藏聯名食譜！"),
]

async def gen_with_retry(vid, voice, text):
    out = os.path.join(OUT_DIR, f"{vid}.mp3")
    for v in (voice, "zh-TW-HsiaoChenNeural", "zh-TW-HsiaoYuNeural"):
        for attempt in range(2):
            try:
                await edge_tts.Communicate(text, v).save(out)
                if os.path.getsize(out) > 500:
                    print(f"OK {vid}.mp3 ({v}, {os.path.getsize(out)} bytes)")
                    return
            except Exception as e:
                print(f"  retry {vid} ({v}): {e}")
                await asyncio.sleep(0.5)
    raise RuntimeError(f"Failed to generate {vid}.mp3")

async def main():
    for item in LINES:
        await gen_with_retry(*item)

if __name__ == "__main__":
    asyncio.run(main())
