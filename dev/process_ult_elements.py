import os
from collections import deque
from PIL import Image

SRC = r"C:\Users\patri\.gemini\antigravity\brain\8edceb86-0a99-41d8-a56d-b05096435453\browser_sandbox\downloads\Game_spell_VFX_sprite_sheet_486f04a4.jpg"
UI_DIR = r"D:\cardgame\assets\ui"
NAMES = [
    "el_meteor", "el_flame_pillar", "el_icicle_shard", "el_snow_flurry",
    "el_feather_gold", "el_gear_spark", "el_bolt_strike", "el_star_petal",
]

def is_bg(r, g, b, hi=238, sat_max=22):
    return min(r, g, b) >= hi and (max(r, g, b) - min(r, g, b)) <= sat_max

def flood_remove_bg(img_rgba, hi=238, sat_max=22, soft_lo=220):
    w, h = img_rgba.size
    px = img_rgba.load()
    visited = [[False] * w for _ in range(h)]
    q = deque()
    def push(x, y):
        if 0 <= x < w and 0 <= y < h and not visited[y][x]:
            r, g, b, _ = px[x, y]
            if is_bg(r, g, b, hi, sat_max):
                visited[y][x] = True
                q.append((x, y))
    for x in range(w):
        push(x, 0); push(x, h - 1)
    for y in range(h):
        push(0, y); push(w - 1, y)
    while q:
        x, y = q.popleft()
        px[x, y] = (255, 255, 255, 0)
        push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1)
    to_soft = []
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0: continue
            mn = min(r, g, b)
            if mn >= soft_lo and (max(r, g, b) - mn) <= 28:
                if any(0 <= nx < w and 0 <= ny < h and px[nx, ny][3] == 0
                       for nx, ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1))):
                    t = (hi - mn) / max(1, (hi - soft_lo))
                    to_soft.append((x, y, (r, g, b, int(max(0, min(255, t * 255))))))
    for x, y, val in to_soft:
        px[x, y] = val
    return img_rgba

def trim(img, pad=4):
    bbox = img.getbbox()
    if not bbox: return img
    x0, y0, x1, y1 = bbox
    return img.crop((max(0, x0 - pad), max(0, y0 - pad), min(img.width, x1 + pad), min(img.height, y1 + pad)))

sheet = Image.open(SRC).convert("RGBA")
cleaned = flood_remove_bg(sheet.copy())
bx0, by0, bx1, by1 = cleaned.getbbox()
mid_y = (by0 + by1) // 2
cw = sheet.width / 4.0
pad_y = 20
ranges = [(max(0, by0 - pad_y), mid_y), (mid_y, min(sheet.height, by1 + pad_y))]
for r in range(2):
    ry0, ry1 = ranges[r]
    for c in range(4):
        cell = flood_remove_bg(sheet.crop((int(round(c * cw)), ry0, int(round((c + 1) * cw)), ry1)))
        cell = trim(cell, pad=4)
        sc = 240.0 / max(1, cell.width, cell.height)
        nw, nh = max(1, int(round(cell.width * sc))), max(1, int(round(cell.height * sc)))
        rs = cell.resize((nw, nh), Image.LANCZOS)
        out = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
        out.paste(rs, ((256 - nw) // 2, (256 - nh) // 2), rs)
        name = NAMES[r * 4 + c]
        out.save(os.path.join(UI_DIR, f"{name}.png"))
        print(f"Saved {name}.png ({cell.width}x{cell.height})")
