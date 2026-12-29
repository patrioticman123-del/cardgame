import os
from collections import deque
from PIL import Image

DL_DIR = r"C:\Users\patri\.gemini\antigravity\brain\8edceb86-0a99-41d8-a56d-b05096435453\browser_sandbox\downloads"
UNITS_DIR = r"D:\cardgame\assets\units"
ENEMIES_DIR = r"D:\cardgame\assets\enemies"

SHEETS = [
    # Batch A: Tier-2 Silver-Upgraded (+ bonus gingerbread_3)
    ("Cat_attack_animation_sprite_sheet_6add508f.jpg", [
        ("archer_2_atk", UNITS_DIR), ("imp_2_atk", UNITS_DIR), ("water_2_atk", UNITS_DIR), ("drummer_2_atk", UNITS_DIR),
    ]),
    ("Cat_attack_animation_sprite_sheet_83450f26.jpg", [
        ("frostbow_2_atk", UNITS_DIR), ("banner_2_atk", UNITS_DIR), ("pyro_2_atk", UNITS_DIR), ("rock_2_atk", UNITS_DIR),
    ]),
    ("Cat_attack_animation_sprite_sheet_0695e497.jpg", [
        ("magbot_2_atk", UNITS_DIR), ("spark_2_atk", UNITS_DIR), ("yeti_2_atk", UNITS_DIR), ("gear_2_atk", UNITS_DIR),
    ]),
    ("Cat_attack_animation_sprite_sheet_81a8d4c6.jpg", [
        ("treant_2_atk", UNITS_DIR), ("wolf_2_atk", UNITS_DIR), ("magcore_2_atk", UNITS_DIR), ("storm_2_atk", UNITS_DIR),
    ]),
    ("Cat_attack_animation_sprite_sheet_d902969a.jpg", [
        ("lava_2_atk", UNITS_DIR), ("smith_2_atk", UNITS_DIR), ("assassin_2_atk", UNITS_DIR), ("horn_2_atk", UNITS_DIR),
    ]),
    ("Cat_attack_animation_sprite_sheet_dad962af.jpg", [
        ("queen_2_atk", UNITS_DIR), ("knight_2_atk", UNITS_DIR), ("heart_2_atk", UNITS_DIR), ("elemking_2_atk", UNITS_DIR),
    ]),
    ("Chibi_character_attack_sprite_sheet_86643563.jpg", [
        ("dragon_2_atk", UNITS_DIR), ("angel_2_atk", UNITS_DIR), ("titan_2_atk", UNITS_DIR), ("gingerbread_3_atk", ENEMIES_DIR),
    ]),
    # Batch B: Tier-3 Legendary Golden Evolution (+ bonus ally_knight_3)
    ("Cat_attack_animation_sprite_sheet_0d4f8fe0.jpg", [
        ("archer_3_atk", UNITS_DIR), ("imp_3_atk", UNITS_DIR), ("water_3_atk", UNITS_DIR), ("drummer_3_atk", UNITS_DIR),
    ]),
    ("Cat_attack_animation_sprite_sheet_b67b026f.jpg", [
        ("frostbow_3_atk", UNITS_DIR), ("banner_3_atk", UNITS_DIR), ("pyro_3_atk", UNITS_DIR), ("rock_3_atk", UNITS_DIR),
    ]),
    ("Cats_attack_animation_sprite_sheet_cf998d6a.jpg", [
        ("magbot_3_atk", UNITS_DIR), ("spark_3_atk", UNITS_DIR), ("yeti_3_atk", UNITS_DIR), ("gear_3_atk", UNITS_DIR),
    ]),
    ("Cats_attacking_game_sprite_sheet_09abf277.jpg", [
        ("treant_3_atk", UNITS_DIR), ("wolf_3_atk", UNITS_DIR), ("magcore_3_atk", UNITS_DIR), ("storm_3_atk", UNITS_DIR),
    ]),
    ("Cats_executing_fantasy_attack_an__3f1c4a0c.jpg", [
        ("lava_3_atk", UNITS_DIR), ("smith_3_atk", UNITS_DIR), ("assassin_3_atk", UNITS_DIR), ("horn_3_atk", UNITS_DIR),
    ]),
    ("Cats_attacking_fantasy_sprite_sheet_0b913c41.jpg", [
        ("queen_3_atk", UNITS_DIR), ("knight_3_atk", UNITS_DIR), ("heart_3_atk", UNITS_DIR), ("elemking_3_atk", UNITS_DIR),
    ]),
    ("Cats_performing_attack_animation__8df00b4f.jpg", [
        ("dragon_3_atk", UNITS_DIR), ("angel_3_atk", UNITS_DIR), ("titan_3_atk", UNITS_DIR), ("ally_knight_3_atk", ENEMIES_DIR),
    ]),
]

def is_bg_pixel(r, g, b, hi=236, sat_max=26):
    return min(r, g, b) >= hi and (max(r, g, b) - min(r, g, b)) <= sat_max

def flood_remove_bg(img_rgba, hi=236, sat_max=26, soft_lo=220):
    w, h = img_rgba.size
    px = img_rgba.load()
    visited = [[False] * w for _ in range(h)]
    q = deque()

    def push_if_bg(x, y):
        if 0 <= x < w and 0 <= y < h and not visited[y][x]:
            r, g, b, _ = px[x, y]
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

    to_soft = []
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            mn = min(r, g, b)
            if mn >= soft_lo and (max(r, g, b) - mn) <= 30:
                if any(0 <= nx < w and 0 <= ny < h and px[nx, ny][3] == 0
                       for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))):
                    t = (hi - mn) / max(1, (hi - soft_lo))
                    to_soft.append((x, y, (r, g, b, int(max(0, min(255, t * 255))))))
    for x, y, val in to_soft:
        px[x, y] = val
    return img_rgba

def trim_alpha(img, pad=2):
    bbox = img.getbbox()
    if not bbox:
        return img
    x0, y0, x1, y1 = bbox
    return img.crop((max(0, x0 - pad), max(0, y0 - pad), min(img.width, x1 + pad), min(img.height, y1 + pad)))

def main():
    count_u = 0
    count_e = 0
    for fname, rows in SHEETS:
        path = os.path.join(DL_DIR, fname)
        sheet = Image.open(path).convert("RGBA")
        cw = sheet.width / 4.0
        ch = sheet.height / 4.0
        print(f"Processing {fname} ({sheet.size[0]}x{sheet.size[1]})...")
        for r_idx, (out_name, out_dir) in enumerate(rows):
            frames = []
            max_dim = 1
            for c_idx in range(4):
                x0 = int(round(c_idx * cw))
                y0 = int(round(r_idx * ch))
                x1 = int(round((c_idx + 1) * cw))
                y1 = int(round((r_idx + 1) * ch))
                cell = flood_remove_bg(sheet.crop((x0, y0, x1, y1)))
                cell = trim_alpha(cell, pad=2)
                frames.append(cell)
                max_dim = max(max_dim, cell.width, cell.height)

            scale = 236.0 / max_dim
            strip = Image.new("RGBA", (1024, 256), (0, 0, 0, 0))
            for i, f in enumerate(frames):
                nw = max(1, int(round(f.width * scale)))
                nh = max(1, int(round(f.height * scale)))
                rs = f.resize((nw, nh), Image.LANCZOS)
                ox = i * 256 + (256 - nw) // 2
                oy = 248 - nh
                strip.paste(rs, (ox, oy), rs)

                if i == 0 and out_name in ("gingerbread_3_atk", "ally_knight_3_atk"):
                    static_name = out_name.replace("_atk", "") + ".png"
                    static_img = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
                    static_img.paste(rs, ((256 - nw) // 2, 248 - nh), rs)
                    static_img.save(os.path.join(ENEMIES_DIR, static_name))
                    print(f"  -> saved static {static_name}")

            strip.save(os.path.join(out_dir, f"{out_name}.png"))
            if out_dir == UNITS_DIR:
                count_u += 1
            else:
                count_e += 1
            print(f"  -> {out_name}.png")
    print(f"Done! Processed {count_u} unit tier-2/3 strips, {count_e} enemy tier-3 summon strips.")

if __name__ == "__main__":
    main()
