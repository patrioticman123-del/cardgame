import json
import os
import sys
from collections import deque
from PIL import Image

OUT_UNITS = r"D:\cardgame\assets\units"
OUT_FACES = r"D:\cardgame\assets\faces"
OUT_ENEMIES = r"D:\cardgame\assets\enemies"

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

def slice_sheet(sheet_path, specs):
    im = Image.open(sheet_path).convert("RGB")
    sw, sh = im.size
    cw, ch = sw // 4, sh // 4
    fits = {}
    for r_idx, (kind, name) in enumerate(specs):
        strip = Image.new("RGBA", (1024, 256), (0, 0, 0, 0))
        row_fits = []
        first = None
        for c_idx in range(4):
            cell = im.crop((c_idx * cw, r_idx * ch, (c_idx + 1) * cw, (r_idx + 1) * ch))
            proc, f = process_cell(cell, 256)
            strip.paste(proc, (c_idx * 256, 0), proc)
            row_fits.append(f)
            if c_idx == 0:
                first = proc
        avg_fit = round(max(1.05, sum(row_fits) / len(row_fits)), 3)
        if kind == "unit":
            strip.save(os.path.join(OUT_UNITS, f"{name}_atk.webp"), "WEBP", quality=90)
            cid, tier = name.rsplit("_", 1)
            first.resize((160, 160), Image.LANCZOS).save(os.path.join(OUT_FACES, f"{cid}_{tier}.webp"), "WEBP", quality=90)
            fits[f"{name}_atk"] = avg_fit
            print(f"OK unit {name}_atk.webp + face {cid}_{tier}.webp (fit={avg_fit})")
        else:
            strip.save(os.path.join(OUT_ENEMIES, f"{name}_atk.webp"), "WEBP", quality=90)
            first.save(os.path.join(OUT_ENEMIES, f"{name}.webp"), "WEBP", quality=90)
            fits[f"{name}_atk"] = avg_fit
            print(f"OK enemy {name}.webp + {name}_atk.webp (fit={avg_fit})")
    return fits

if __name__ == "__main__":
    mode = sys.argv[1]
    path = sys.argv[2]
    if mode == "n5":
        res = slice_sheet(path, [("unit", "mirror_3"), ("unit", "mortar_3"), ("enemy", "balloon"), ("enemy", "mirrorshield")])
    else:
        res = slice_sheet(path, [("enemy", "donutmag"), ("enemy", "hourglass"), ("enemy", "macaron_red"), ("enemy", "macaron_blue")])
    print("ATK_FIT:", json.dumps(res))
