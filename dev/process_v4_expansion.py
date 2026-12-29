import json
import os
from collections import deque
from PIL import Image, ImageEnhance, ImageOps

ART_DIR = r"C:\Users\patri\.gemini\antigravity\brain\8edceb86-0a99-41d8-a56d-b05096435453"
OUT_UNITS = r"D:\cardgame\assets\units"
OUT_FACES = r"D:\cardgame\assets\faces"
OUT_UI = r"D:\cardgame\assets\ui"
OUT_PROJ = r"D:\cardgame\assets\projectiles"

SHEETS = [
    (os.path.join(ART_DIR, "cat_bakery_spritesheet_t1_1798217501098.jpg"),
     ["tiramisu_atk", "cheese_atk", "pinball_atk", "carpet_atk"]),
    (os.path.join(ART_DIR, "bakery_cats_sprite_sheet_batch_1798217501526.jpg"),
     ["mirror_atk", "mortar_atk", "tiramisu_2_atk", "cheese_2_atk"]),
    (os.path.join(ART_DIR, "t2_cat_spritesheet_batch_1798217503645.jpg"),
     ["pinball_2_atk", "carpet_2_atk", "mirror_2_atk", "mortar_2_atk"]),
    (os.path.join(ART_DIR, "tier3_cats_spritesheet_1798217499877.jpg"),
     ["tiramisu_3_atk", "cheese_3_atk", "pinball_3_atk", "carpet_3_atk"]),
]

def remove_white_bg(img, thr=238):
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()
    visited = [[False] * w for _ in range(h)]
    q = deque()

    def is_bg(r, g, b):
        return r >= thr and g >= thr and b >= thr

    for x in range(w):
        for y in (0, h - 1):
            r, g, b, a = px[x, y]
            if is_bg(r, g, b):
                visited[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if not visited[y][x]:
                r, g, b, a = px[x, y]
                if is_bg(r, g, b):
                    visited[y][x] = True
                    q.append((x, y))

    while q:
        x, y = q.popleft()
        px[x, y] = (255, 255, 255, 0)
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                r, g, b, a = px[nx, ny]
                if is_bg(r, g, b):
                    visited[ny][nx] = True
                    q.append((nx, ny))

    # Soft feather 1px edge touching transparent pixels
    to_soft = []
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            r, g, b, a = px[x, y]
            if a > 0 and r > 215 and g > 215 and b > 215:
                if (px[x+1, y][3] == 0 or px[x-1, y][3] == 0 or
                    px[x, y+1][3] == 0 or px[x, y-1][3] == 0):
                    to_soft.append((x, y, r, g, b))
    for x, y, r, g, b in to_soft:
        px[x, y] = (r, g, b, 90)
    return rgba

def process_cell(cell, size=256):
    c = remove_white_bg(cell)
    bbox = c.getbbox()
    if not bbox:
        return Image.new("RGBA", (size, size), (0, 0, 0, 0)), 1.0
    crop = c.crop(bbox)
    cw, ch = crop.size
    target = int(size * 0.86)
    scale = target / max(cw, ch)
    nw, nh = max(1, int(cw * scale)), max(1, int(ch * scale))
    resized = crop.resize((nw, nh), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ox = (size - nw) // 2
    oy = size - nh - int(size * 0.05)
    canvas.paste(resized, (ox, max(0, oy)), resized)
    fit = round(max(1.0, min(1.65, 220 / max(1, nh))), 3)
    return canvas, fit

def make_face(cell, out_path):
    face = cell.resize((160, 160), Image.LANCZOS)
    face.save(out_path, "WEBP", quality=90)

def golden_boost(src_path, dst_path):
    img = Image.open(src_path).convert("RGBA")
    r, g, b, a = img.split()
    rgb = Image.merge("RGB", (r, g, b))
    rgb = ImageEnhance.Color(rgb).enhance(1.32)
    rgb = ImageEnhance.Brightness(rgb).enhance(1.08)
    rgb = ImageEnhance.Contrast(rgb).enhance(1.08)
    rr, gg, bb = rgb.split()
    out = Image.merge("RGBA", (rr, gg, bb, a))
    out.save(dst_path, "WEBP", quality=90)

def main():
    os.makedirs(OUT_UNITS, exist_ok=True)
    os.makedirs(OUT_FACES, exist_ok=True)
    atk_fits = {}

    for sheet_path, row_names in SHEETS:
        if not os.path.exists(sheet_path):
            print("MISSING:", sheet_path)
            continue
        im = Image.open(sheet_path).convert("RGB")
        sw, sh = im.size
        cw, ch = sw // 4, sh // 4
        for r_idx, name in enumerate(row_names):
            strip = Image.new("RGBA", (1024, 256), (0, 0, 0, 0))
            fits = []
            first_cell = None
            for c_idx in range(4):
                box = (c_idx * cw, r_idx * ch, (c_idx + 1) * cw, (r_idx + 1) * ch)
                cell = im.crop(box)
                proc, f = process_cell(cell, 256)
                strip.paste(proc, (c_idx * 256, 0), proc)
                fits.append(f)
                if c_idx == 0:
                    first_cell = proc
            out_unit = os.path.join(OUT_UNITS, f"{name}.webp")
            strip.save(out_unit, "WEBP", quality=90)
            atk_fits[name] = round(max(1.05, sum(fits) / len(fits)), 3)

            # Face extraction
            base = name.replace("_atk", "")
            if "_" in base and base.split("_")[-1] in ("2", "3"):
                cid, tier = base.rsplit("_", 1)
            else:
                cid, tier = base, "1"
            make_face(first_cell, os.path.join(OUT_FACES, f"{cid}_{tier}.webp"))
            print(f"OK {name}.webp + face {cid}_{tier}.webp (fit={atk_fits[name]})")

    # Temporary enhanced Tier-3 fallback for mirror_3 & mortar_3 (quota reset ~5h)
    for cid in ("mirror", "mortar"):
        s_unit = os.path.join(OUT_UNITS, f"{cid}_2_atk.webp")
        d_unit = os.path.join(OUT_UNITS, f"{cid}_3_atk.webp")
        golden_boost(s_unit, d_unit)
        s_face = os.path.join(OUT_FACES, f"{cid}_2.webp")
        d_face = os.path.join(OUT_FACES, f"{cid}_3.webp")
        golden_boost(s_face, d_face)
        atk_fits[f"{cid}_3_atk"] = atk_fits.get(f"{cid}_2_atk", 1.25)
        print(f"TEMP_FALLBACK {cid}_3_atk.webp + face {cid}_3.webp")

    # Temporary fallback spell icons & projectiles (until N7 regenerates)
    spell_map = {
        "spell_movebag.webp": "spell_sugarshield.webp",
        "spell_whiskreset.webp": "spell_haste.webp",
        "spell_carameltape.webp": "spell_frosttrap.webp",
        "spell_roulette.webp": "spell_potion.webp",
        "spell_doubleferment.webp": "spell_wallshield.webp",
    }
    for dst, src in spell_map.items():
        sp = os.path.join(OUT_UI, src)
        dp = os.path.join(OUT_UI, dst)
        if os.path.exists(sp) and not os.path.exists(dp):
            golden_boost(sp, dp)
            print(f"TEMP_SPELL {dst} <- {src}")

    proj_map = {
        "pinball.png": "spark.png",
        "cheese.png": "cream.png",
        "mortar.png": "lava.png",
    }
    for dst, src in proj_map.items():
        sp = os.path.join(OUT_PROJ, src)
        dp = os.path.join(OUT_PROJ, dst)
        if os.path.exists(sp) and not os.path.exists(dp):
            im = Image.open(sp).convert("RGBA")
            im.save(dp, "PNG")
            print(f"TEMP_PROJ {dst} <- {src}")

    print("\nATK_FIT_JSON:", json.dumps(atk_fits))

if __name__ == "__main__":
    main()
