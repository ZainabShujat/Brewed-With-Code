# Brewed With Code: Asset & Licence Register

Last updated: 28 Nov 2026

Rule: never mark something commercially cleared until its actual licence file or page has been checked. Proof copies live beside the assets (`License.txt`, `license.txt`, `SOURCES*.md`). Everything that ships in `public/` is distributed, even if the code doesn't load it yet.

The in-game credits list is `src/data/credits.ts`. Players open it from **Settings → Credits**. Every CC-BY item must stay listed there.

## Third-party assets

| Asset | Type | Creator / Source | Licence | Commercial use | Attribution required | Proof | Used in game |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Willoughsby Espresso Machine | 3D model | Kuba Wójcik (KWojcik), Sketchfab | CC BY 4.0 | Yes | **Yes** | `public/assets/sketchfab/espresso/license.txt` | Yes |
| Table for cafes and bars | 3D model | Andy.Honor, Sketchfab | CC BY 4.0 | Yes | **Yes** | `sketchfab/table/license.txt` | Yes |
| Cup and Saucer | 3D model | stealth86, Sketchfab | CC BY 4.0 | Yes | **Yes** | `sketchfab/cup/license.txt` | Shipped, not loaded |
| Coffee Syrup | 3D model | oparaskos, Sketchfab | CC BY 4.0 | Yes | **Yes** | `sketchfab/syrup/license.txt` | Shipped, not loaded |
| Coffee Grinder | 3D model | Mateusz Woliński (jeandiz), Sketchfab | CC BY 4.0 | Yes | **Yes** | `sketchfab/grinder/license.txt` | Yes |
| Barista Equipment - Milk Pitcher | 3D model | xpehik, Sketchfab | CC BY 4.0 | Yes | **Yes** | `sketchfab/pitcher/license.txt` | Shipped, not loaded |
| Cake Stand | 3D model | Sam_H, Sketchfab | CC BY 4.0 | Yes | **Yes** | `sketchfab/cakestand/license.txt` | Shipped, not loaded |
| Food Kit 2.0 | 3D models | Kenney | CC0 | Yes | No | `foodkit/License.txt` | Yes |
| City Kit (Suburban) 2.0 | 3D models | Kenney | CC0 | Yes | No | `SOURCES-world.md` (no licence file copied) | Yes |
| Tiny Treats: Bakery Interior 1.1 | 3D models | Isa Lousberg | CC0 | Yes | No | `tinytreats/bakery/License.txt` | Yes |
| Tiny Treats: Baked Goods 1.0 | 3D models | Isa Lousberg | CC0 | Yes | No | `tinytreats/goods/License.txt` | Yes |
| Fountain ("Pretty park set") | 3D model | Isa Lousberg, Poly Pizza | CC0 | Yes | No | `SOURCES-world.md` | Shipped, not loaded |
| Stylized Nature MegaKit (Standard) | 3D models | Quaternius | CC0 | Yes | No | `SOURCES-world.md` (no licence file copied) | Yes |
| Chairs, tables, plants, lamps, clock, jug, register, tea set, cakes, croissant | 3D models | Poly Haven | CC0 | Yes | No | Poly Haven site licence (no file copied) | Yes |
| Parquet, plaster, marble, walnut, linen, velvet, terrazzo | Textures | Poly Haven | CC0 | Yes | No | `tex/SOURCES.md` | Yes |
| Café radio: 8 jazz tracks | Music | Kevin MacLeod (incompetech.com) | CC BY 4.0 | Yes | **Yes** | `src/data/credits.ts`, `src/systems/music.ts` | Yes |
| Coffee grinder #3 → `sfx/grind.mp3` | Sound | DenisChardonnet, BigSoundBank (s2539) | CC0 | Yes | No | https://bigsoundbank.com/coffee-grinder-3-s2539.html | Yes |
| Electric coffee machine → `sfx/shot.mp3` | Sound | BigSoundBank (s2446) | CC0 | Yes | No | https://bigsoundbank.com/electric-coffee-machine-s2446.html | Yes |
| Pressure cooker → `sfx/steam.mp3` | Sound | BigSoundBank (s0805) | CC0 | Yes | No | https://bigsoundbank.com/pressure-cooker-s0805.html | Yes |
| Hot Water in Mug #2 → `sfx/pour.mp3` | Sound | BigSoundBank (s3312) | CC0 | Yes | No | https://bigsoundbank.com/hot-water-in-mug-2-s3312.html | Yes |
| Short spray → `sfx/spray.mp3` | Sound | BigSoundBank (s0044) | CC0 | Yes | No | https://bigsoundbank.com/short-spray-s0044.html | Yes |
| Coffee Shop at the Capucins → `sfx/cafe.mp3` | Sound | BigSoundBank (s2561) | CC0 | Yes | No | https://bigsoundbank.com/coffee-shop-at-the-capucins-s2561.html | Yes |
| Trebuchet MS, Georgia | Fonts | System fonts (not bundled) | n/a, not distributed | n/a | No | CSS only | Yes |

## Our own assets

| Asset | Type | How it was made | Status |
| --- | --- | --- | --- |
| Characters, teapot café, town, café furniture built in code | 3D (procedural) | Written in this repo | Ours |
| Opening comics `public/comics/` | Images | Renders of the game, composited by script (`notes-brain/trailer/comics/`) | Ours |
| How to Play images `public/howto/` | Images | Game screenshots | Ours |
| UI sound effects (bell, chimes, clicks) | Audio | Synthesised in code (`systems/sound`) | Ours |
| Loading screen, share image (`loading.webp`, `loading-sm.webp`, `og.jpg`) | Images | **AI-generated** with ChatGPT (OpenAI) image generation, 20 Nov | Usable: OpenAI's terms assign the output to the user, commercial use allowed. Keep the prompt/chat if you can |
| Title board (`title-board.webp`) | Image | Designed and drawn in code for this game | Ours |
| App icons `icon.svg`, `icon*.png` | Images | Hand-written SVG in this repo; the PNGs are renders of it (20 Nov) | Ours |

## Software dependencies

| Dependency | Licence | Commercial use | Notes |
| --- | --- | --- | --- |
| three | MIT | Yes | Keep the copyright notice (the bundle keeps licence comments) |
| react, react-dom | MIT | Yes | Same |
| @react-three/fiber | MIT | Yes | Same |
| @react-three/drei | MIT | Yes | Same |
| zustand | MIT | Yes | Same |

Before a store build, check exact versions and transitive licences: `npx license-checker --production --summary`.

## AI-assisted development

| Tool | Purpose | Terms reviewed | Notes |
| --- | --- | --- | --- |
| Claude Code | Code, scripts, docs, comic compositing | **To do**: record date and terms version | Review generated code; it added no third-party code or assets beyond those listed above |
| ChatGPT (OpenAI) image generation | Loading screen + share image | OpenAI Terms of Use, checked 29 Nov 2026 (you own the output) | Not protected by copyright on its own in many places, so others could reuse it; replace with a render of the game if that matters |

## Outstanding checks

- [x] Loading screen and share image: made with ChatGPT; OpenAI's terms give you the output and allow commercial use.
- [ ] Optional: recreate that scene from the game itself (like the opening comics) so every image is fully your own work.
- [ ] Copy the licence pages for Quaternius, Kenney Suburban and Poly Haven into their folders as proof.
- [ ] Decide whether to delete the 4 unused Sketchfab models and the unused fountain. They ship but aren't loaded; deleting them also shrinks the build.
- [ ] Run `license-checker` before any Google Play build.
- [ ] Review the Claude Code and other tool terms and note the date.
- [ ] Keep receipts if any paid asset is ever added.
