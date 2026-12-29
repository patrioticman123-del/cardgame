import os
from collections import deque
from PIL import Image

DL_DIR = r"C:\Users\patri\.gemini\antigravity\brain\8edceb86-0a99-41d8-a56d-b05096435453\browser_sandbox\downloads"
UNITS_DIR = r"D:\cardgame\assets\units"
ENEMIES_DIR = r"D:\cardgame\assets\enemies"
UI_DIR = r"D:\cardgame\assets\ui"

os.makedirs(UNITS_DIR, exist_ok=True)
os.makedirs(ENEMIES_DIR, exist_ok=True)
os.makedirs(UI_DIR, exist_ok=True)

# 4x4 character attack sprite sheets: (filename, [(id, out_dir), ...])
SHEETS_4X4 = [
    ("Cats_attack_animation_sprite_sheet_653b7413.jpg", [
        ("archer", UNITS_DIR), ("imp", UNITS_DIR), ("water", UNITS_DIR), ("drummer", UNITS_DIR),
    ]),
    ("Cat_attack_animation_sprite_sheet_ef56a7b3.jpg", [
        ("frostbow", UNITS_DIR), ("banner", UNITS_DIR), ("pyro", UNITS_DIR), ("rock", UNITS_DIR),
    ]),
    ("Cat_attack_animation_sprite_sheet_f589e5c2.jpg", [
        ("magbot", UNITS_DIR), ("spark", UNITS_DIR), ("yeti", UNITS_DIR), ("gear", UNITS_DIR),
    ]),
    ("Cat_attack_animation_sprite_sheet_4610aded.jpg", [
        ("treant", UNITS_DIR), ("wolf", UNITS_DIR), ("magcore", UNITS_DIR), ("storm", UNITS_DIR),
    ]),
    ("Cat_attack_animation_sprite_sheet_6b253214.jpg", [
        ("lava", UNITS_DIR), ("smith", UNITS_DIR), ("assassin", UNITS_DIR), ("horn", UNITS_DIR),
    ]),
    ("Cat_attack_animation_sprite_sheet_73fa9e9f.jpg", [
        ("queen", UNITS_DIR), ("knight", UNITS_DIR), ("heart", UNITS_DIR), ("elemking", UNITS_DIR),
    ]),
    ("Cat_attack_animation_sprite_sheet_977d6b1d.jpg", [
        ("dragon", UNITS_DIR), ("angel", UNITS_DIR), ("titan", UNITS_DIR), ("ally_angel", ENEMIES_DIR),
    ]),
    ("Monster_attack_animation_sprite___82e92fb0.jpg", [
        ("slime_red", ENEMIES_DIR), ("slime_blue", ENEMIES_DIR), ("slime_yellow", ENEMIES_DIR), ("slime_purple", ENEMIES_DIR),
    ]),
    ("Monster_attack_animation_sprite___0fcd8ed3.jpg", [
        ("slime_green", ENEMIES_DIR), ("slime_brown", ENEMIES_DIR), ("smasher", ENEMIES_DIR), ("freezer", ENEMIES_DIR),
    ]),
    ("Character_attack_animation_sprit__c6b22bdd.jpg", [
        ("pudding", ENEMIES_DIR), ("cake_boss", ENEMIES_DIR), ("gingerbread", ENEMIES_DIR), ("ally_knight", ENEMIES_DIR),
    ]),
]

# 4x2 VFX sprite sheets: (filename, [row0_4names, row1_4names])
SHEETS_VFX = [
    ("Game_combat_VFX_sprite_sheet_d1f877ac.jpg", [
        "vfx_slash", "vfx_arrow", "vfx_fire", "vfx_ice",
        "vfx_shock", "vfx_poison", "vfx_summon", "vfx_shield",
    ]),
    ("Elemental_combat_VFX_sprite_sheet_1f331da8.jpg", [
        "vfx_ice_arrow", "vfx_fireball", "vfx_elec_bolt", "vfx_poison_hit",
        "vfx_slash_fire", "vfx_slash_elec", "vfx_slash_frost", "vfx_slash_poison",
    ]),
]

def is_bg_pixel(r, g, b, hi=236, sat_max=26):
    mx = max(r, g, b)
    mn = min(r, g, b)
    return mn >= hi and (mx - mn) <= sat_max

def flood_remove_bg(img_rgba, hi=236, sat_max=26, soft_lo=220):
    w, h = img_rgba.size
    px = img_rgba.load()
    visited = [[False] * w for _ in range(h)]
    q = deque()

    def push_if_bg(x, y):
        if 0 <= x < w and 0 <= y < h and not visited[y][x]:
            r, g, b, a = px[x, y]
            if is_bg_pixel(r, g, b, hi, sat_max):
                visited[y][x] = True
                q.append((x, y))

    for x in range(w):
        push_if_bg(x, 0)
        push_if_bg(x, h - 1)
    for y in range(h):
        push_if_bg(0, y)
        push_if_bg(w - 1, y)

    while q:
        x, y = q.popleft()
        px[x, y] = (255, 255, 255, 0)
        push_if_bg(x + 1, y)
        push_if_bg(x - 1, y)
        push_if_bg(x, y + 1)
        push_if_bg(x, y - 1)

    # Soft feather only border pixels adjacent to transparent background
    to_soft = []
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            mn = min(r, g, b)
            mx = max(r, g, b)
            if mn >= soft_lo and (mx - mn) <= 30:
                adj_bg = False
                for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3] == 0:
                        adj_bg = True
                        break
                if adj_bg:
                    t = (hi - mn) / max(1, (hi - soft_lo))
                    na = int(max(0, min(255, t * 255)))
                    to_soft.append((x, y, (r, g, b, na)))
    for x, y, val in to_soft:
        px[x, y] = val
    return img_rgba

def trim_alpha(img, pad=2):
    bbox = img.getbbox()
    if not bbox:
        return img
    x0, y0, x1, y1 = bbox
    x0 = max(0, x0 - pad)
    y0 = max(0, y0 - pad)
    x1 = min(img.width, x1 + pad)
    y1 = min(img.height, y1 + pad)
    return img.crop((x0, y0, x1, y1))

def process_4x4():
    unit_count = 0
    enemy_count = 0
    for fname, rows in SHEETS_4X4:
        path = os.path.join(DL_DIR, fname)
        sheet = Image.open(path).convert("RGBA")
        cw = sheet.width / 4.0
        ch = sheet.height / 4.0
        print(f"Processing {fname} ({sheet.size[0]}x{sheet.size[1]})...")
        for r_idx, (cid, out_dir) in enumerate(rows):
            frames = []
            max_dim = 1
            for c_idx in range(4):
                x0 = int(round(c_idx * cw))
                y0 = int(round(r_idx * ch))
                x1 = int(round((c_idx + 1) * cw))
                y1 = int(round((r_idx + 1) * ch))
                cell = sheet.crop((x0, y0, x1, y1))
                cell = flood_remove_bg(cell)
                cell = trim_alpha(cell, pad=2)
                frames.append(cell)
                max_dim = max(max_dim, cell.width, cell.height)

            # Consistent per-row scale inside 256x256, bottom-center aligned
            target = 236.0
            scale = min(1.0, target / max_dim) if max_dim > target else target / max_dim
            strip = Image.new("RGBA", (1024, 256), (0, 0, 0, 0))
            for i, f in enumerate(frames):
                nw = max(1, int(round(f.width * scale)))
                nh = max(1, int(round(f.height * scale)))
                rs = f.resize((nw, nh), Image.LANCZOS)
                ox = i * 256 + (256 - nw) // 2
                oy = 248 - nh
                strip.paste(rs, (ox, oy), rs)

                # Save static frame 0 for dedicated summon sprites ally_knight / ally_angel
                if i == 0 and cid in ("ally_knight", "ally_angel"):
                    static_img = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
                    static_img.paste(rs, ((256 - nw) // 2, 248 - nh), rs)
                    static_path = os.path.join(ENEMIES_DIR, f"{cid}.png")
                    static_img.save(static_path)
                    print(f"  -> saved static {static_path}")

            out_path = os.path.join(out_dir, f"{cid}_atk.png")
            strip.save(out_path)
            if out_dir == UNITS_DIR:
                unit_count += 1
            else:
                enemy_count += 1
            print(f"  -> {cid}_atk.png")
    print(f"4x4 complete: {unit_count} unit strips, {enemy_count} enemy/ally strips")

def process_vfx():
    vfx_count = 0
    for fname, names in SHEETS_VFX:
        path = os.path.join(DL_DIR, fname)
        sheet = Image.open(path).convert("RGBA")
        # Flood-remove background globally on the VFX sheet to find exact vertical bounds
        cleaned = flood_remove_bg(sheet.copy(), hi=238, sat_max=22, soft_lo=220)
        bbox = cleaned.getbbox()
        if not bbox:
            print(f"WARN: empty VFX sheet {fname}")
            continue
        bx0, by0, bx1, by1 = bbox
        # Split vertically into 2 rows using midpoint of content bbox, horizontally into 4 equal cols
        cw = sheet.width / 4.0
        mid_y = (by0 + by1) // 2
        pad_y = 20
        ry_ranges = [(max(0, by0 - pad_y), mid_y), (mid_y, min(sheet.height, by1 + pad_y))]
        print(f"Processing VFX {fname} (content y={by0}..{by1}, mid={mid_y})...")
        for r_idx in range(2):
            ry0, ry1 = ry_ranges[r_idx]
            for c_idx in range(4):
                x0 = int(round(c_idx * cw))
                x1 = int(round((c_idx + 1) * cw))
                cell = sheet.crop((x0, ry0, x1, ry1))
                cell = flood_remove_bg(cell, hi=238, sat_max=22, soft_lo=220)
                cell = trim_alpha(cell, pad=4)
                # Fit centered in 256x256
                target = 232.0
                scale = target / max(1, cell.width, cell.height)
                nw = max(1, int(round(cell.width * scale)))
                nh = max(1, int(round(cell.height * scale)))
                rs = cell.resize((nw, nh), Image.LANCZOS)
                canvas = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
                canvas.paste(rs, ((256 - nw) // 2, (256 - nh) // 2), rs)
                name = names[r_idx * 4 + c_idx]
                out_path = os.path.join(UI_DIR, f"{name}.png")
                canvas.save(out_path)
                vfx_count += 1
                print(f"  -> {name}.png ({cell.width}x{cell.height})")
    print(f"VFX complete: {vfx_count} files")

if __name__ == "__main__":
    process_4x4()
    process_vfx()
