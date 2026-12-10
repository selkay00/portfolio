# Selin Kaya — portfolio

Open `index.html` in a browser (double-click works), or host the folder on any static host
(Netlify, Vercel, GitHub Pages, OVH…). No build step.

## Edit the content
Everything lives in **`js/data.js`**. Search for `[INFORMATION TO COMPLETE]` to find every
placeholder that still needs real information.

| What | Where in `js/data.js` |
|---|---|
| Email / phone (footer links become real `mailto:` / `tel:`) | `SITE.contact.email`, `SITE.contact.phone` |
| CV download | put the PDF in `assets/cv/` and set `SITE.cvFile = "assets/cv/Selin-Kaya-CV.pdf"` |
| Experiences (cards, dates, responsibilities) | `EXPERIENCES` (copy a block to add one) |
| Case study text and images | `PROJECTS` (set each `gallery[].src`) |
| Which band of the illustration opens which chapter | `ZONES` (`id`) |
| Skills, languages, achievements, certifications | `SKILLS`, `LANGUAGES`, `ACHIEVEMENTS`, `CERTIFICATIONS` |

The illustration is `assets/images/portal.webp` (your original, converted; JPG fallback for social previews).
`scene-*.webp` are crops of it used for the chapter banners and the mobile layout.

## Structure
- `index.html` — shell, header, footer
- `css/styles.css` — homepage portal, top bar, footer (do not edit if you want the homepage unchanged)
- `css/chapters.css` — inner pages (modern editorial system) and city transitions
- `js/data.js` — all content
- `js/app.js` — portal, chapters, CV view, transitions

## v2 notes
- **Chapter order** is Istanbul → Lille → Paris everywhere. On the portal you climb: base = Istanbul, middle band = Lille, apex = Paris (`ZONES` in js/data.js).
- **Logos**: drop official files in `assets/logos/` and set the path in `LOGOS` (see assets/logos/README.txt). Placeholders show until then.
- **Publicis lion**: set `LOGOS["publicis-lion"].file`. Used in the Paris transition and Paris hero; a neutral arch placeholder shows until then.
- **CV order**: `CV_ORDER` in js/data.js ("recent" or "chronological").

## v3 notes
- Inner pages are a modern editorial design (DM Sans · Instrument Serif · Inter); the homepage is unchanged.
- Colours per city: `PALETTES` / `PALETTE_SET` in `js/data.js`.
- Photos: replaceable slots in `PHOTOS`; shot list in `IMAGES-NEEDED.md`.
- Case studies follow Brief · Challenge · Strategy · Execution · Outcome · Visual documentation.

## v4 notes
- All content lives in `js/data.js` (read its header). Empty fields are never shown.
- **Edit Mode**: footer → "Edit portfolio" (passcode). Saves in your browser; "Export content file" → replace `js/content-override.js` to publish.
- Renault/Publicis logos on the homepage link to `#/paris/publicis`.

## v5 — Photo storage and publishing

- Photos are no longer stored as Base64 in localStorage. Uploads are resized, converted to WebP and kept in the browser's IndexedDB (`js/store.js`). Only short `idb:` references go into the text draft, so the 5 MB "storage is full" error cannot come from photos any more. Older drafts migrate automatically on first load; nothing is deleted.
- Upload, replace and remove work in Edit Mode. Any failure (wrong type, file over 40 MB, unreadable image, no disk space) shows a red message.
- Publishing to all visitors (Edit Mode → Save & publish):
  1. **Publish to GitHub**: needs a GitHub repository that your host deploys automatically (GitHub Pages, Netlify, Vercel or Cloudflare Pages). Create a fine-grained token at github.com/settings/personal-access-tokens: only this repository, permission *Contents: Read and write*. Enter `owner/repo`, the branch, and the token. One click commits `js/content-override.js` and the photos in `assets/uploads/`, and removes unused ones.
  2. **Download publish package (.zip)**: for any other host. Unzip it over the website folder and overwrite.

## v6 — Photo caption, description and alt text

Each photo has three fields in Edit Mode → Photos: **Caption** (shown under the photo, 14.5 px medium), **Description** (shown under the caption, 12.5 px regular, muted) and **Alt text** (screen readers only, not displayed). Empty fields take no space. Alt text you wrote before this change is carried over into Description the first time you open Edit Mode; the built-in default alt texts are not shown.

## v7 — BERNAYS case study

The BERNAYS heading, subtitle and facts row keep the original design. Your moustache graphic (`assets/bernays/moustache.png`, taken from your PDF) sits centred under the heading, and the booklet (`assets/photos/bernays-livret.webp`) sits on the right, click to enlarge. Edit Mode → Projects → BERNAYS → "Featured image" edits the image, caption, description and alt text.

## v8 — CV document

Edit Mode → **CV Document**: upload a PDF or DOCX (up to 15 MB), preview or download it, replace it, or remove it. Save keeps it in the browser's file database (not Base64). Publishing (Save & publish → GitHub, or the publish package) writes it to `assets/cv/Selin_Kaya_CV.pdf` (or `.docx`) and the "Download my CV" button downloads it as `Selin_Kaya_CV.<ext>`. Replacing the CV and publishing again updates the same file; the link carries a version tag so visitors never get a cached old copy. With the package route, delete an old `Selin_Kaya_CV.docx`/`.pdf` on your host if you switch format.

## v9 — Section headings

Only the main section headings (left column) are numbered; their number is about 2× larger and the title about 1.5× larger. Internal subsections (Brief, Strategy, Execution, Skills…) are unnumbered. City numbering in the navigation is unchanged.
