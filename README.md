# BinDiv

Generate STL files for 3D-printable [AkroBin](https://www.akro-mils.com/Products/Types/Plastic-Storage-Bins/AkroBins) dividers.

**[bindiv.neato.fun](https://bindiv.neato.fun)**

## What it does

AkroBins are great, but their dividers are overpriced and limited. BinDiv lets you generate custom dividers with exact dimensions, export as STL, and 3D print them.

- **Width dividers** — simple panel that goes across the bin
- **Length dividers** — front-to-back panel with the angled front profile matching AkroBin's sloped front wall (120° top, 135° bottom)
- Live 3D preview with orbit controls
- Binary STL export, oriented flat for immediate printing
- Settings persist in localStorage

## Usage

Enter your bin's internal dimensions, adjust thickness and corner radius, download the STL, and print it.

The default 3.3mm thickness works well with most FDM printers. Adjust the clearance setting (default 0.3mm) if your dividers fit too tight or too loose.

## Stack

Zero dependencies, zero build step. Four static files served as-is.

- `index.html` — markup + [Three.js](https://threejs.org/) import map via CDN
- `style.css` — dark theme
- `js/app.js` — UI wiring, localStorage persistence, STL export
- `js/geometry.js` — parametric divider shape generation
- `js/viewer.js` — Three.js scene with orbit controls

## Development

```
python3 -m http.server 8080
```

Open `http://localhost:8080`.

## Deployment

Static site. Deploy anywhere. Currently hosted on Cloudflare Workers with auto-deploy from GitHub.

## License

MIT
