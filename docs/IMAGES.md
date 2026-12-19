# Images

All images shown by the site are WebP (logos, photos, covers, video thumbnails) except the Open Graph preview
images (JPEG, because Facebook and WhatsApp do not read WebP reliably). Originals are kept in `images/hd/`.

## What was done (December 2026)
- First display weight, measured in headless Chrome with cache off: home 7.3 MB to 0.2 MB, `/epk` 10.1 MB to 0.6 MB,
  `/musique` 2.1 MB to 0.07 MB (both pages were later merged into the home page).
- Every `<img>` has `width` and `height`, so the page does not jump while images load.
- Below the fold: `loading="lazy"` and `decoding="async"`. Top of the page: `fetchpriority="high"` on the home hero.
  The carousel is at the bottom of the home page, so all its photos are lazy.
- Colour profiles (Display P3) are converted to sRGB by `scripts/convert_image.py`.

## Adding or replacing an image
1. Put the original in `images/hd/` (high definition, kept for the press kit, not shown on the site).
2. Make the web version:
   `python3 scripts/convert_image.py images/hd/photo.jpg images/photos/photo.webp 1600`
   (needs `pip install pillow`; width 1600 for a photo, 700 to 800 for a cover; optional 4th argument: quality, 80 by default).
3. Use the `.webp` in the page or in `content/photos.json` / `content/player.json`. Add `width` and `height` to an `<img>`.
4. `node --test test/` fails if a displayed image is over 400 KB.

Names: lowercase, no spaces, no accents.

## `images/hd/`
Covers of both EPs, band photos and the home portraits, about 13 MB in total, never loaded by the pages. Delete the ones
you do not want to keep: Git history still has them. A "Photos HD" download list is a possible follow-up
(see `docs/BACKLOG.md`).

## Sizes used
| File | Pixels | Where |
| --- | --- | --- |
| `bio-desktop.webp` | 1000x1500 | home hero (from `hd/bio.jpg`) |
| `bio-mobile.webp` | 1000x999 | home hero up to 600 px wide |
| `pochette-une-place.webp` | 700x700 | player cover |
| `pochette-d-un-trait.webp` | 800x800 | player cover (second album) |
| `video-1.webp`, `video-2.webp` | 960 wide | video thumbnails |
| `rc-*.webp` | 1600 wide | home carousel, list in `content/photos.json` |
| `logo/*.webp` | 400 wide | platform logos under the player |
| `og-groupe.jpg` | 1200x1200 | link previews (Open Graph) |
