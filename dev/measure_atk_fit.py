import os, json
from PIL import Image

UNITS_DIR = r"D:\cardgame\assets\units"
ENEMIES_DIR = r"D:\cardgame\assets\enemies"

def content_height_ratio(img_rgba, frame_idx=None, n_frames=4):
    w, h = img_rgba.size
    if frame_idx is not None:
        fw = w // n_frames
        crop = img_rgba.crop((frame_idx * fw, 0, (frame_idx + 1) * fw, h))
    else:
        crop = img_rgba
    bbox = crop.getbbox()
    if not bbox:
        return None
    x0, y0, x1, y1 = bbox
    return (y1 - y0) / float(crop.height), (crop.height - y1) / float(crop.height)

def main():
    fit = {}
    # Measure all unit attack strips (1/2/3) against their matching static sprite
    for fname in sorted(os.listdir(UNITS_DIR)):
        if not fname.endswith("_atk.png"):
            continue
        key = fname[:-4]  # e.g. archer_atk, archer_2_atk, archer_3_atk
        if key.endswith("_2_atk"):
            static_name = key[:-6] + "_2.png"
        elif key.endswith("_3_atk"):
            static_name = key[:-6] + "_3.png"
        else:
            static_name = key[:-4] + "_1.png"
        s_path = os.path.join(UNITS_DIR, static_name)
        if not os.path.exists(s_path):
            s_path = os.path.join(UNITS_DIR, key[:-4] + ".png")
        a_path = os.path.join(UNITS_DIR, fname)
        if not os.path.exists(s_path):
            continue
        si = Image.open(s_path).convert("RGBA")
        ai = Image.open(a_path).convert("RGBA")
        sr = content_height_ratio(si)
        ar = content_height_ratio(ai, frame_idx=0, n_frames=4)
        if sr and ar and ar[0] > 0.05:
            scale = round(sr[0] / ar[0], 3)
            # Clamp slightly so nothing goes absurdly huge/tiny
            scale = max(0.85, min(1.85, scale))
            fit[key] = scale

    # Measure all enemy/ally attack strips against their matching static sprite
    for fname in sorted(os.listdir(ENEMIES_DIR)):
        if not fname.endswith("_atk.png"):
            continue
        key = fname[:-4]
        static_name = key[:-4] + ".png"
        s_path = os.path.join(ENEMIES_DIR, static_name)
        a_path = os.path.join(ENEMIES_DIR, fname)
        if not os.path.exists(s_path):
            continue
        si = Image.open(s_path).convert("RGBA")
        ai = Image.open(a_path).convert("RGBA")
        sr = content_height_ratio(si)
        ar = content_height_ratio(ai, frame_idx=0, n_frames=4)
        if sr and ar and ar[0] > 0.05:
            scale = round(sr[0] / ar[0], 3)
            scale = max(0.85, min(1.85, scale))
            fit[key] = scale

    out_path = r"D:\cardgame\dev\atk_fit.json"
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(fit, f, indent=2)
    vals = list(fit.values())
    print(f"Measured {len(fit)} strips: min={min(vals)}, max={max(vals)}, avg={round(sum(vals)/len(vals), 3)}")
    print("Sample unit scales:", {k: fit[k] for k in sorted(fit)[:8]})
    print("Biggest corrections:", sorted(fit.items(), key=lambda x: -x[1])[:8])

if __name__ == "__main__":
    main()
