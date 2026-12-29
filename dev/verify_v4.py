import os
import re
import json
from PIL import Image

ROOT = r"D:\cardgame"

def check_exists(rel):
    return os.path.exists(os.path.join(ROOT, rel.lstrip("./").replace("/", os.sep)))

# 1. Check sw.js entries
with open(os.path.join(ROOT, "sw.js"), "r", encoding="utf-8") as f:
    sw = f.read()
sw_urls = re.findall(r"'(\./[^']+)'", sw)
missing_sw = [u for u in sw_urls if u != "./" and not check_exists(u)]
print(f"SW entries: {len(sw_urls)}, missing on disk: {len(missing_sw)}")
if missing_sw:
    print("  MISSING SW:", missing_sw[:20])

# 2. Check all 6 new cats + voices + faces + spells + projectiles
new_cats = ["tiramisu", "cheese", "pinball", "carpet", "mirror", "mortar"]
missing_assets = []
for c in new_cats:
    for p in [
        f"./assets/units/{c}_atk.webp",
        f"./assets/units/{c}_2_atk.webp",
        f"./assets/units/{c}_3_atk.webp",
        f"./assets/faces/{c}_1.webp",
        f"./assets/faces/{c}_2.webp",
        f"./assets/faces/{c}_3.webp",
        f"./assets/audio/voice/{c}.mp3",
    ]:
        if not check_exists(p):
            missing_assets.append(p)
        elif p.endswith(".webp"):
            with Image.open(os.path.join(ROOT, p[2:].replace("/", os.sep))) as im:
                if im.size[0] < 100 or im.size[1] < 100:
                    missing_assets.append(f"LOW_RES:{p}:{im.size}")

for v in ["dash", "eagle", "boss_warn", "elite_warn", "lose", "event_pop", "recipe_hit"]:
    p = f"./assets/audio/voice/{v}.mp3"
    if not check_exists(p):
        missing_assets.append(p)

for s in ["spell_movebag", "spell_whiskreset", "spell_carameltape", "spell_roulette", "spell_doubleferment"]:
    p = f"./assets/ui/{s}.webp"
    if not check_exists(p):
        missing_assets.append(p)

for pr in ["pinball", "cheese", "mortar"]:
    p = f"./assets/projectiles/{pr}.png"
    if not check_exists(p):
        missing_assets.append(p)

print(f"New V4 assets missing/low-res: {len(missing_assets)}")
if missing_assets:
    print("  ISSUES:", missing_assets)

# 3. Check total counts in data.js
with open(os.path.join(ROOT, "data.js"), "r", encoding="utf-8") as f:
    dt = f.read()
cat_ids = re.findall(r"^\s*\{\s*id:\s*'([^']+)',\s*lv:", dt, re.M)
spell_ids = re.findall(r"spell:\s*'([^']+)'", dt)
print(f"data.js check -> CARDS+SPELLS+SPECIAL rows: {len(cat_ids)}, spell handlers: {len(spell_ids)}")
assert len(missing_sw) == 0, "Missing sw.js files!"
assert len(missing_assets) == 0, "Missing V4 asset files!"
print("ALL V4 CHECKS PASSED!")
