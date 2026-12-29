import os
from collections import deque
from PIL import Image

SHEET = r"C:\Users\patri\.gemini\antigravity\brain\8edceb86-0a99-41d8-a56d-b05096435453\browser_sandbox\downloads\Fantasy_bakery_game_icon_sheet_52daad32.jpg"
OUT_UI = r"D:\cardgame\assets\ui"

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

def crop_fit(cell, size=192):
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
cw = sw // 3
for i, name in enumerate(["diff_easy", "diff_normal", "ico_slot"]):
    cell = im.crop((i * cw, 0, (i + 1) * cw, sh))
    out = crop_fit(cell, 192)
    dst = os.path.join(OUT_UI, f"{name}.webp")
    out.save(dst, "WEBP", quality=92)
    print(f"OK {name}.webp (192x192, {os.path.getsize(dst)} B)")
