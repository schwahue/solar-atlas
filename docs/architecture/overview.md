# Solar Atlas architecture

[Solar Atlas](../../README.md) · [Documentation](../README.md) · [Interaction design](../product/design.md)

Solar Atlas runs entirely in the browser. Three.js draws the globe and sky on a WebGL canvas. The [HTML page](../../index.html) supplies the label, locator and audio dialog. [`main.ts`](../../src/main.ts) keeps the scene and those elements in sync.

## Static site and data flow

The [country generator](../../scripts/prepare-countries.mjs) converts a local Natural Earth dataset into two files. A normal [build](../../package.json) uses the copies already in `public/assets/`.

```mermaid
flowchart TD
    source["GeoJSON"] -->|Offline generator| pair["ID map and borders"]
    app["HTML and TypeScript"] --> build["Vite build"]
    pair --> build
    media["Images and audio"] --> build
    build --> site["Static site in dist/"]
```

Serve the site with `/assets/` at the host root. The browser loads imagery and country data from there, then requests a recording when its dialog opens. Navigation and selection stay in memory. The app needs no API or database.

**Publish both map files together.** Each positive ID in `country-ids.png` indexes a record in `country-borders.json`. The generator assigns IDs after sorting the features. Mixing releases can highlight the wrong country even when both requests succeed. Follow the [regeneration steps](../../scripts/README.md) and update the [shared cache version](../../src/countries.ts#L136-L147) before deploying.

## Frame timing

The [original design](../designs/earth-in-the-solar-system.md) proposed a fixed camera. Today the camera orbits Earth while drag and keyboard input rotate the globe at the origin. This can carry a border beneath a stationary pointer. Each [animation frame](../../src/main.ts#L239-L303) updates the camera, Earth and sky, refreshes world transforms, resolves the selection and then renders.

| What moves | What advances it |
| --- | --- |
| [Camera](../../src/orbits.ts#L80-L93) | Hovering over a country slows drift toward 20% speed. Dragging, keyboard navigation and an open dialog pause drift. |
| [Globe](../../src/controls.ts#L89-L111) | Coasting and the return to the equator pause with drift. Dragging and arrow keys still turn Earth. |
| [Sky](../../src/main.ts#L257-L267) | The Sun’s direction, the Moon and the seven planet points follow elapsed visible time, so sky motion continues behind the dialog. |

Hiding the tab cancels the pending frame. Resetting the time baseline on return prevents a jump.

## Country selection

The app [casts a ray](../../src/main.ts#L139-L165) from the camera through the pointer or keyboard focus ring. A hit on Earth supplies texture coordinates (UV), which the picker turns into one selection for both the scene and the page.

```mermaid
flowchart TD
    hit["Earth hit"] -->|UV| picker["Country picker"]
    picker -->|Selected ID| record["Country record"]
    record -->|Rings| highlight["Outline and fill"]
    record -->|Name| label["Label and anthem lookup"]
    picker -->|Selected ID| locator["Island locator"]
```

**Why two maps?** The [picker](../../src/countries.ts#L251-L289) reads the global PNG for speed. A zero means no country covers that pixel’s center. Nauru can fit between centers, so the picker also checks nearby small islands. Where Saint Martin and Sint Maarten share a pixel, vector boundaries distinguish the two sides.

**Why can the ring extend past the coast?** The [locator](../../src/countries.ts#L290-L324) tracks the nearest visible island of the selected country. Its strength fades as the island grows on screen. The [outline and fill](../../src/countries.ts#L175-L220) follow the vector rings. When the ID changes, the app builds a new outline and draws a mask fitted to the country’s bounds. The [Earth shader](../../src/earth.ts#L92-L98) blends that mask into the terrain.

## Failure boundaries

| Failure | What remains available |
| --- | --- |
| [WebGL startup or Earth imagery](../../src/main.ts#L305-L311) | Startup stops. The page shows a graphics or image loading message. |
| [Country data](../../src/main.ts#L31-L45) | The globe still moves and zooms. The hint reports unavailable outlines. Country selection and anthem access need the data. |
| [Recording](../../src/anthems.ts#L27-L47) | The dialog offers **Retry**. Closing it stops playback and releases the audio source. |

## Change checks

Run `npm test` and `npm run build` from the project root.

| Change | Regression to check |
| --- | --- |
| Three.js or sphere geometry | The [raycast shortcut](../../src/earth.ts#L16-L43) assumes a particular triangle order. [Compare hits with the full mesh](../../tests/earth.test.ts) at the poles, seam and horizon. |
| Country data or names | [Check shared pixels, islands and recordings](../../tests/countries.test.ts). Anthem keys use the source name, so `East Timor` maps to the display label `Timor-Leste`. |
| Input or playback | Check [tap cancellation](../../tests/controls.test.ts) and [reopening after close](../../tests/anthems.test.ts). The player test uses a mock dialog. Verify real playback and focus in the [browser walkthrough](../../src/README.md#national-anthems). |
