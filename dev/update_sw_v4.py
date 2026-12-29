import os
import re

SW_PATH = r"D:\cardgame\sw.js"
ROOT = r"D:\cardgame"

def collect_new_assets():
    new_cats = ["tiramisu", "cheese", "pinball", "carpet", "mirror", "mortar"]
    urls = []
    for c in new_cats:
        urls.append(f"./assets/units/{c}_atk.webp")
        urls.append(f"./assets/units/{c}_2_atk.webp")
        urls.append(f"./assets/units/{c}_3_atk.webp")
        for t in (1, 2, 3):
            urls.append(f"./assets/faces/{c}_{t}.webp")
        urls.append(f"./assets/audio/voice/{c}.mp3")
    for v in ["dash", "eagle", "boss_warn", "elite_warn", "lose", "event_pop", "recipe_hit"]:
        urls.append(f"./assets/audio/voice/{v}.mp3")
    for s in ["spell_movebag", "spell_whiskreset", "spell_carameltape", "spell_roulette", "spell_doubleferment"]:
        urls.append(f"./assets/ui/{s}.webp")
    for p in ["pinball", "cheese", "mortar"]:
        urls.append(f"./assets/projectiles/{p}.png")
    return [u for u in urls if os.path.exists(os.path.join(ROOT, u[2:].replace("/", os.sep)))]

with open(SW_PATH, "r", encoding="utf-8") as f:
    src = f.read()

# Switch to two-bucket cache constants
src = src.replace(
    "const CACHE = 'tavern-defense-v55';",
    "const SHELL_CACHE = 'td-shell-v56';\nconst MEDIA_CACHE = 'td-media-v1';\nconst CACHE = SHELL_CACHE;"
)

# Add new V4 assets before the closing '];' of ASSETS
existing = set(re.findall(r"'(\./[^']+)'", src))
to_add = [u for u in collect_new_assets() if u not in existing]
if to_add:
    insert_block = "".join(f"  '{u}',\n" for u in to_add)
    marker = "  './assets/units/dash_down_3.webp',\n];"
    if marker in src:
        src = src.replace(marker, "  './assets/units/dash_down_3.webp',\n" + insert_block + "];")
    else:
        raise RuntimeError("Could not find ASSETS end marker in sw.js")

# Replace install / activate / fetch with two-bucket strategy + .catch() fallback
old_tail_start = src.find("self.addEventListener('install',")
if old_tail_start < 0:
    raise RuntimeError("Could not find install listener")

new_tail = """self.addEventListener('install', e => {
  e.waitUntil(
    Promise.all([
      caches.open(SHELL_CACHE).then(c => precacheQueue(c, CORE_ASSETS, 4)),
      caches.open(MEDIA_CACHE).then(c => {
        const rest = ASSETS.filter(u => !CORE_ASSETS.includes(u));
        return precacheQueue(c, rest, 6);
      }),
    ]).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  const keep = new Set([SHELL_CACHE, MEDIA_CACHE]);
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => !keep.has(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin || /\\.mp4$/.test(new URL(req.url).pathname)) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      caches.match('./').then(hit => hit || fetch(req).catch(() => caches.match('./') || new Response('Offline', { status: 503 })))
    );
    return;
  }
  const isMedia = /\\/assets\\//.test(new URL(req.url).pathname);
  const bucket = isMedia ? MEDIA_CACHE : SHELL_CACHE;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(bucket).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => new Response('', { status: 504 }));
    })
  );
});
"""

src = src[:old_tail_start] + new_tail
with open(SW_PATH, "w", encoding="utf-8") as f:
    f.write(src)

print(f"Updated sw.js: two-bucket cache (td-shell-v56 / td-media-v1), added {len(to_add)} new assets.")
