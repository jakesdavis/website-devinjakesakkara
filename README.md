# Devin Jakes Akkara · Baptism Invitation

A scroll-driven, parallax invitation. Scrolling breaks the wax seal and unrolls a parchment scroll that reveals the details, followed by a polaroid photo collage.

- **Baptism:** Sunday, 17 January 2027, 10:30 am: Little Flower Syro-Malabar Church, Thrikkakara
- **Reception:** 12:00 pm: TGR Suite, Parutheli Palam
- Map links are QR codes, and each QR code is itself the clickable link.

## Run locally

```bash
npm install     # only needed to rebuild QR codes / photos
npm start       # serves the site at http://localhost:3000
```

The site is plain HTML/CSS/JS, so `index.html` plus the `css/`, `js/`, `qr/` and `photos/` folders can be hosted anywhere (GitHub Pages, Netlify, ...).

## Adding photos to the collage

1. Drop new images into `assets/` (jpg, png or webp).
2. Run `npm run build`.

This resizes every image in `assets/` into `photos/` (max 1600px, compressed) and regenerates `photos/photos.js`, which the collage reads. Commit the generated `photos/` folder. Photos appear as polaroids in file-name order.

## Changing details

- Text and times: `index.html`
- Map links: `venues` in `scripts/build.mjs` (then `npm run build` to regenerate `qr/`)

## Palette (three colours)

| Colour | Hex |
| --- | --- |
| Cream parchment | `#FBEBD2` |
| Rose-peach | `#EBB5A0` |
| Warm caramel | `#8A5A3C` |

Every shade on the page is one of these with transparency. The only other colours are in the photographs themselves.

## Accessibility

With `prefers-reduced-motion`, or without JavaScript, the scroll is shown fully open instead of animating.