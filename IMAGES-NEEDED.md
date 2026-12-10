# Images and logos you need to supply

No photograph, logo or project visual has been generated or invented. Every slot below shows a clean
placeholder until you add the real file. I could not download official assets from the build environment
(no outside network), so these come from you.

## Landmark photos (the two that matter most — drop the files in and they appear)
- `assets/photos/galata-tower.jpg` → Istanbul hero (Galata Tower)
- `assets/photos/notre-dame-de-la-treille.jpg` → Lille hero (Cathédrale Notre-Dame-de-la-Treille)

These paths are already wired in `PHOTOS` (`istanbul-hero`, `lille-hero`): no code change needed. Landscape, ≥2400 px wide;
the tower / façade should sit in the upper-middle of the frame (the crop is 21:9). Use your own photos or properly licensed ones
(e.g. Wikimedia Commons) and keep the credit in the `alt` text. Until the files exist, a clean placeholder shows.

- `assets/photos/bosphorus-bridge.jpg` → Istanbul photo pair (Bosphorus Bridge, portrait 4:5)

Slots without a file are hidden from visitors (no placeholder shows); unlock Edit Mode to see them labelled.
You can also upload photos and logos directly in Edit Mode (saved in your browser; export to publish).

## Other photographs (put files in `assets/photos/`, then set `src` + `alt` in `PHOTOS` in `js/data.js`)
| Slot | Ratio | What to supply |
|---|---|---|
| istanbul-hero | 21:9, ≥2400 px wide | **Galata Tower** (see above) |
| istanbul-bridge | 4:5 | Street, ferry or façade detail |
| istanbul-school | 4:5 | Lycée Pierre Loti or a place from your school years |
| lille-hero | 21:9, ≥2400 px | **Cathédrale Notre-Dame-de-la-Treille** (see above) |
| lille-cathedral | 4:5 | Lille architecture / campus life |
| lille-campus | 4:5 | Université de Lille campus or a Bernays event photo |
| paris-hero | 21:9, ≥2400 px | Paris rooftops / Seine / your commute |
| paris-cnam | 4:5 | Cnam building or a Paris study scene |
| paris-street | 4:5 | Street or café detail |

Use your own photos, or properly licensed ones (Unsplash/Pexels/Wikimedia Commons) with the credit kept in the alt text.
Export as JPG/WebP, ≤ 400 KB each.

## Project visuals (Bernays)
`PROJECTS` → `bernays` → `gallery[].src`: agency brochure, advertising material, immersive experience. Real material only.

## Logos already in place: Renault and Publicis Conseil (the files you supplied).
## Still needed: Lycée Pierre Loti, Université de Lille, Cnam, Tribal Worldwide, KAFA TV, Arçelik, NG İletişim, PTOT Film, pass Culture, Beşiktaş Sanat Merkezi.
## Logos (see `assets/logos/README.txt`; set `LOGOS[...].file`)
Lycée Pierre Loti · Tribal Worldwide · Kafa Ajans 1500 · Université de Lille · Come In Com' · Cnam · Publicis Conseil
· **Publicis lion** (`LOGOS["publicis-lion"]`, used for the Paris transition and a small mark in the Paris hero).
Use official files from each organisation's press/brand page and check their usage rules.

## Colours
`PALETTE_SET` in `js/data.js`: "A" = your hex palettes (Istanbul blue, Lille grey, Paris brown); "B" = wine / slate / champagne.
