## README.md

- **A zero pixel can cover land.** The global invariants describe ID zero as water. The generator leaves a pixel at zero whenever its center falls outside all country polygons. In the bundled assets, 166.93° E, 0.52° S lies inside Nauru’s vector outline and decodes to zero. A direct raster lookup there misses the island, which explains why hover assistance matters. [Raster generation](../../../scripts/prepare-countries.mjs) · [Country lookup](../../../src/countries.ts)
- **The Singapore hover check depends on zoom and viewport size.** The check always expects a locator. Once the island’s estimated width reaches 32 CSS pixels, the ring disappears even on a successful selection. The name and fill still indicate the hit. [Locator calculation](../../../src/countries.ts) · [Hover display](../../../src/main.ts)

## src/README.md

- **The documented Moon occlusion cannot occur in the rendered view.** The picker compares Moon and Earth hit distances, but the renderer places the Moon’s center 48 Earth radii away and the camera stays within four. The orbit test named “Moon can pass in front of the visible Earth disc” checks the vector before the renderer rescales it. The same rendering step places all seven planets at 55 radii and runs sky motion at 0.025 times elapsed time. [Scene placement and picking](../../../src/main.ts) · [Camera limits](../../../src/orbits.ts) · [Orbit test](../../../tests/orbits.test.ts)
- **Hover assistance has two undocumented eligibility limits.** If any ring spans more than 1.5° of longitude or latitude, the entire country loses assistance, including its small offshore islands. The six-pixel allowance over neighboring land also requires the target’s span to be smaller than one raster pixel (about 0.088°). A center pixel assigned to the neighbor is insufficient by itself. [Target construction and picking](../../../src/countries.ts)
- **The locator contract assigns projection to the wrong module.** For a selected island, `countries.locate` computes screen coordinates using camera and globe positions cached by `countries.at` in the same frame. It can return no marker at close zoom, including during the Singapore verification scenario. `main.ts` applies the returned coordinates and opacity to the page. [Projection and visibility](../../../src/countries.ts) · [Frame order and DOM updates](../../../src/main.ts)
- **Dragging has a starting condition and changes sensitivity with altitude.** Only a primary-button press that hits Earth starts a drag. Starting in the sky and moving onto Earth leaves the globe alone. Once captured, the same pointer movement rotates Earth farther at higher altitudes. [Pointer handlers](../../../src/main.ts)
- **Rendering resolution has an undocumented cap.** The resize handler limits the rendering pixel ratio to 1.5 even on higher-density screens. Hover distances and ring placement still use CSS pixels. [Canvas sizing](../../../src/main.ts) · [Screen-space picking](../../../src/countries.ts)

## scripts/README.md

- **Rounding applies only to the vector output.** The generator writes coordinates rounded to three decimal places to the border JSON, while scanline intersections for the PNG use the original GeoJSON coordinates. Rebuilding the raster from the bundled JSON can therefore change pixels near a boundary. [Coordinate rounding and scan conversion](../../../scripts/prepare-countries.mjs)
- **Sorted order also determines who owns overlapping pixels.** The README documents sorting for ID assignment. When two countries cover the same pixel center, the later feature in the sorted sequence overwrites the earlier ID. Both countries keep their vector rings. [Feature sorting and pixel writes](../../../scripts/prepare-countries.mjs)

---

# Verification rerun after the README updates

All nine original findings are resolved. The comparison identified one additional wording discrepancy.

## README.md

No drift detected.

## src/README.md

- The module table says the renderer uses the orbital direction to place “each body in the sky.” This applies to the Moon and seven planet points. Earth stays at the origin, and the Sun vector controls lighting. The invariants farther down the README already describe the Sun correctly. [Scene placement and lighting](../../../src/main.ts) · [Orbital positions](../../../src/orbits.ts)

## scripts/README.md

No drift detected.

---

# Final verification after the orbital wording correction

## README.md

No drift detected.

## src/README.md

No drift detected.

## scripts/README.md

No drift detected.
