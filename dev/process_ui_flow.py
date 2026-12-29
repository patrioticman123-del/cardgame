import os
from collections import deque
from PIL import Image

DL_DIR = r"C:\Users\patri\.gemini\antigravity\brain\8edceb86-0a99-41d8-a56d-b05096435453\browser_sandbox\downloads"
UI_DIR = r"D:\cardgame\assets\ui"
os.makedirs(UI_DIR, exist_ok=True)

def is_bg(r, g, b, hi=236, sat_max=26):
    return min(r, g, b) >= hi and (max(r, g, b) - min(r, g, b)) <= sat_max

def flood_remove_bg(img_rgba, hi=236, sat_max=26, soft_lo=220):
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
            if a == 0:
                continue
            mn = min(r, g, b)
            if mn >= soft_lo and (max(r, g, b) - mn) <= 30:
                if any(0 <= nx < w and 0 <= ny < h and px[nx, ny][3] == 0
                       for nx, ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1))):
                    t = (hi - mn) / max(1, (hi - soft_lo))
                    to_soft.append((x, y, (r, g, b, int(max(0, min(255, t * 255))))))
    for x, y, val in to_soft:
        px[x, y] = val
    return img_rgba

def trim(img, pad=0):
    bbox = img.getbbox()
    if not bbox:
        return img
    x0, y0, x1, y1 = bbox
    return img.crop((max(0, x0 - pad), max(0, y0 - pad), min(img.width, x1 + pad), min(img.height, y1 + pad)))

def slice_2x2(fname, names, tight_btn=False):
    sheet = Image.open(os.path.join(DL_DIR, fname)).convert("RGBA")
    hw, hh = sheet.width // 2, sheet.height // 2
    coords = [(0, 0, hw, hh), (hw, 0, sheet.width, hh), (0, hh, hw, sheet.height), (hw, hh, sheet.width, sheet.height)]
    for (x0, y0, x1, y1), name in zip(coords, names):
        cell = flood_remove_bg(sheet.crop((x0, y0, x1, y1)), hi=238, sat_max=24, soft_lo=222)
        if tight_btn:
            # Trim tightly so background-size:100% 100% fills button edge-to-edge
            cell = trim(cell, pad=1)
            # Resize to crisp 512px wide maintaining exact aspect ratio
            nw = 512
            nh = max(1, int(round(cell.height * (nw / cell.width))))
            cell = cell.resize((nw, nh), Image.LANCZOS)
        else:
            cell = trim(cell, pad=4)
            target = 256.0
            sc = target / max(1, cell.width, cell.height)
            nw, nh = max(1, int(round(cell.width * sc))), max(1, int(round(cell.height * sc)))
            rs = cell.resize((nw, nh), Image.LANCZOS)
            canvas = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
            canvas.paste(rs, ((256 - nw) // 2, (256 - nh) // 2), rs)
            cell = canvas
        out = os.path.join(UI_DIR, f"{name}.png")
        cell.save(out)
        print(f"Saved {name}.png ({cell.size[0]}x{cell.size[1]})")

if __name__ == "__main__":
    slice_2x2("Bakery_tavern_UI_prop_sheet_2f1be4cb.jpg",
              ["lobby_book", "lobby_potion", "lobby_oven", "lobby_map"], tight_btn=False)
    slice_2x2("Watercolor_bakery_UI_button_sheet_1c0bb526.jpg",
              ["btn_wc_cream", "btn_wc_gold", "btn_wc_wood", "btn_wc_frost"], tight_btn=True)
