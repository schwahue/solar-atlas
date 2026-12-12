<h1 align="center">
  <img src="docs/assets/solar-atlas.svg" width="76" height="76" alt=""><br>
  Solar Atlas
</h1>

<p align="center">
  <a href="docs/architecture/overview.md"><img src="https://img.shields.io/badge/renderer-Three.js-196461" alt="Rendered with Three.js"></a>
  <a href="public/assets/sources.md#national-anthem-recordings"><img src="https://img.shields.io/badge/anthems-11-196461" alt="11 national anthem recordings"></a>
  <a href="#license-and-credits"><img src="https://img.shields.io/badge/code-Zlib-196461" alt="Original code licensed under Zlib"></a>
</p>

<p align="center">Explore Earth at twilight, trace country borders and play national anthems from the globe.</p>

<p align="center">
  <a href="#run-locally"><strong>Run locally</strong></a> ·
  <a href="docs/product/design.md">Design</a> ·
  <a href="docs/architecture/overview.md">Architecture</a> ·
  <a href="docs/README.md">Docs</a>
</p>

![Solar Atlas at twilight with Namibia highlighted in mint and city lights across southern Africa](docs/assets/earth.jpg)

*Namibia from orbit. [Earth textures by Solar System Scope](public/assets/sources.md), adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).*

## Explore the globe

Hover over Namibia to trace its border, then move out over the Atlantic to clear the highlight. Turn Earth towards Southeast Asia and find **Cambodia**. When **Open anthem** appears, click the country and press **Play** to hear *Nokor Reach*.

The map covers the world. [Eleven countries](public/assets/sources.md#national-anthem-recordings) have recordings.

## Controls

| Action | How |
| --- | --- |
| Turn Earth | Drag the globe, or press **Tab** to focus it and use the arrow keys. Hold **Shift** for smaller steps. |
| Zoom | Scroll or press **+** or **−**. |
| Identify a country | Hover over land or move it under the keyboard focus ring. |
| Open a recording | Click or tap the country, or press **Enter** or **Space**. Press **Play** to listen. |
| Return to orbit | **Esc** closes the player. On the globe, **Esc** or pointer movement ends keyboard navigation. |

## Run locally

Use a browser with WebGL 2 and Node.js with npm. The project has been tested with Node.js 26. Run these commands from the `solar-atlas` directory.

```sh
npm ci
npm run dev
```

Open the local URL that Vite prints. The map, textures and recordings are included, so you need no API key or separate dataset.

## Develop and verify

| Command | Result |
| --- | --- |
| `npm test` | Runs the globe, country, orbit, input and audio tests using Node’s built-in TypeScript support. |
| `npm run build` | Type-checks the project and writes the static site to `dist/`. |
| `npm run preview` | Serves the production build locally. |

Serve `dist/` at the site root so the browser can load `/assets/`. When refreshing the map, [regenerate both country files together](scripts/README.md).

See the [documentation guide](docs/README.md) for the [browser checks](docs/product/design.md#browser-checks), [runtime modules](src/README.md) and [development plan](docs/PLAN.md).

## License and credits

The [zlib License](LICENSE) covers Solar Atlas’s original application code. Third-party dependencies, imagery, boundary data and recordings retain their own terms.

[Asset credits](public/assets/sources.md) document the adapted Solar System Scope textures, Natural Earth boundaries and individual recordings. The static build includes [license notices for Three.js and Vite](public/third-party-notices.txt).
