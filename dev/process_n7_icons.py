import os
from collections import deque
from PIL import Image

SHEET = r"C:\Users\patri\.gemini\antigravity\brain\8edceb86-0a99-41d8-a56d-b05096435453\bakery_spells_projectiles_sheet_1798243008616.jpg"
OUT_UI = r"D:\cardgame\assets\ui"
OUT_PROJ = r"D:\cardgame\assets\projectiles"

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

def crop_fit(cell, size):
    c = remove_white_bg(cell)
    bbox = c.getbbox()
    if not bbox:
        return Image.new("RGBA", (size, size), (0, 0, 0, 0))
    crop = c.crop(bbox)
    cw, ch = crop.size
    target = int(size * 0.88)
    scale = target / max(cw, ch)
    nw, nh = max(1, int(cw * scale)), max(1, int(ch * scale))
    resized = crop.resize((nw, nh), Image.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.paste(resized, ((size - nw) // 2, (size - nh) // 2), resized)
    return canvas

im = Image.open(SHEET).convert("RGB")
sw, sh = im.size
cw, ch = sw // 4, sh // 2

layout = [
    (0, 0, os.path.join(OUT_UI, "spell_movebag.webp"), "WEBP", 192),
    (1, 0, os.path.join(OUT_UI, "spell_whiskreset.webp"), "WEBP", 192),
    (2, 0, os.path.join(OUT_UI, "spell_carameltape.webp"), "WEBP", 192),
    (3, 0, os.path.join(OUT_UI, "spell_roulette.webp"), "WEBP", 192),
    (0, 1, os.path.join(OUT_UI, "spell_doubleferment.webp"), "WEBP", 192),
    (1, 1, os.path.join(OUT_PROJ, "pinball.png"), "PNG", 128),
    (2, 1, os.path.join(OUT_PROJ, "cheese.png"), "PNG", 128),
    (3, 1, os.path.join(OUT_PROJ, "mortar.png"), "PNG", 128),
]

for col, row, out_path, fmt, sz in layout:
    cell = im.crop((col * cw, row * ch, (col + 1) * cw, (row + 1) * ch))
    res = crop_fit(cell, sz)
    if fmt == "WEBP":
        res.save(out_path, fmt, quality=92)
    else:
        res.save(out_path, fmt)
    print(f"OK {os.path.basename(out_path)} ({sz}x{sz})")
