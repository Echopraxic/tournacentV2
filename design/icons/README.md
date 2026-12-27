# Tournacent icons

`svg/` holds the artwork. The app and website images are made from it, so change the art here and export again instead of editing the PNG files.

1. `python design/icons/draw.py` rewrites `svg/`, the app's `components/icons/artwork.ts` and the website's `web/public/icons/`.
2. `node design/icons/export.mjs` rewrites the app icon, Android, splash, notification and favicon images. It uses `sharp` from `web/node_modules`, so run `npm install` in `web/` first.
3. The link preview is `link-preview.html`, captured in Chrome at 1200 by 630 and saved as `web/app/opengraph-image.png`.

File names end in the size they are for: `-lg` 64px and up, `-md` 32 to 48px, `-sm` 24px. Files starting with `badge-` are for 48px and up. `svg/cream/` has the small icons in sage for dark backgrounds.
