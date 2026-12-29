import asyncio, os
import edge_tts

OUT_DIR = r"D:\cardgame\assets\audio\voice"
os.makedirs(OUT_DIR, exist_ok=True)

LINES = [
    ("pepper",  "zh-CN-XiaoyiNeural",  "辣椒貓登場，把火焰通通引爆吧！"),
    ("mushy",   "zh-CN-YunxiaNeural",  "毒菇貓報到，踩到蘑菇就中毒囉！"),
    ("vacuum",  "zh-CN-YunxiNeural",   "吸塵器貓啟動，把怪物通通吸成一團！"),
    ("hypno",   "zh-TW-HsiaoYuNeural", "催眠貓來了，乖乖轉頭幫我打怪吧！"),
    ("maestro", "zh-CN-YunjianNeural", "指揮家貓就位，全體安可再來一次！"),
]

async def gen_one(vid, voice, text):
    out = os.path.join(OUT_DIR, f"{vid}.mp3")
    fallbacks = [voice, "zh-TW-HsiaoChenNeural", "zh-CN-XiaoyiNeural", "zh-TW-HsiaoYuNeural"]
    for v in fallbacks:
        for attempt in range(2):
            try:
                await edge_tts.Communicate(text, v).save(out)
                if os.path.exists(out) and os.path.getsize(out) > 1000:
                    print(f"OK {vid}.mp3 -> {v} ({os.path.getsize(out)} B) | {text}")
                    return True
            except Exception as e:
                print(f"  retry {vid} ({v}): {e}")
                await asyncio.sleep(0.4)
    raise RuntimeError(f"Failed to generate {vid}.mp3")

async def main():
    for item in LINES:
        await gen_one(*item)

if __name__ == "__main__":
    asyncio.run(main())
