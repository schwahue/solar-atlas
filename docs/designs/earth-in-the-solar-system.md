# Earth in the solar system

**Author** Henry · **Status** Approved · **Date** 2026-11-18

> This is the original proposal. For the app as it works today, see [Interaction design](../product/design.md) and [Architecture](../architecture/overview.md).

## Overview

The app opens on Earth at twilight. A visitor can see terrain on the sunlit side and city lights across the night side. With a mouse or trackpad, they can turn the globe and trace a country’s outline by hovering over it. The Moon passes nearby while the Sun and other planets remain part of the same view.

## The Problem

A view wide enough to show the solar system at true scale makes countries too small to explore. A close-up of Earth leaves little room to see what surrounds it. The design keeps Earth large in the foreground and compresses orbital distances so visitors can see planetary motion while exploring the globe. A drag has one predictable effect: it turns Earth under the pointer while the sky follows its own motion.

## Goals

- **Keep Earth in view.** Earth holds its position and apparent size as it orbits the Sun. Visitors can recognize bodies such as Jupiter and Saturn as they pass through the background.
- **Separate dragging from orbital motion.** Drag through half a turn and release → Earth resumes spinning from the chosen orientation, its illuminated side still faces the Sun, and the Moon and planets continue on schedule.
- **Make hover work on a moving globe.** Hold the pointer still as a border passes beneath it → the outline changes to the country now under the pointer. The outline is visible on both sides of twilight and clears over ocean or empty sky.
- **Keep motion smooth on a laptop.** The proposed prototype target is 60 frames per second during 30 seconds of dragging and hovering at 1080p on a laptop with integrated graphics. Frame times and the smallest country a visitor can reliably hover at the opening scale need prototype measurements.

## Non-Goals

The first release excludes country profiles, click actions, travel between planets, and touch-specific controls. Planet sizes, spacing, and orbital speeds are illustrative. Predicting the real sky for a particular date is outside scope.

## Technical Plan

Build a static site with Three.js, TypeScript and Vite. One canvas, a fixed camera and one animation loop own the view. The browser loads the imagery and prepared country data from the same site. The app needs no backend or public API.

```text
Elapsed time ──► orbit positions relative to Earth ──► planets, Moon, Sun
                                                         │
                                                         └──► sunlight direction
Spin or drag ──► Earth orientation ──► surface and borders
                                            │
Pointer + camera ──► hit on rotated Earth ───┴──► map coordinates
                                                     │
                                              country ID ──► visible outline
```

### Scene and motion

The page entry point (`src/main.ts`) will create the renderer and camera, track pointer input, and advance the scene once per visible frame. The orbital calculation (`src/orbits.ts`) will place Earth and the other planets along illustrative paths around the Sun. Subtract Earth’s position from each body’s position, then compress the resulting distances while preserving direction. This keeps Earth at the origin and lets the displayed Sun supply the lighting direction even when it moves outside the frame. Calculate the Moon’s path directly around Earth. Keep the Moon and sky outside the group that rotates the globe.

The globe (`src/earth.ts`) will keep its current orientation between frames. On a primary-button press over Earth, capture the pointer and suspend automatic spin. Apply drag movement to the globe while orbital time advances normally. On release, cancellation or lost capture, resume spin from the current orientation. Each frame, update the globe and its world transform before testing the pointer. This order prevents the outline from lagging a frame behind a drag.

### Light and geography

Use the angle between the outward surface normal and the direction to the Sun to blend daylight terrain into night imagery across a narrow twilight band. Compare both directions in world coordinates so sunlight stays aligned with the Sun as Earth turns. Draw the hovered border after this blend, with a fine luminous stroke and a subdued dark edge so it remains legible over both city lights and bright land.

Prepare two assets from the same version of Natural Earth’s country data: a lossless map whose pixels store integer country IDs, and border paths keyed by those IDs. Reserve zero for water. Both assets must share the surface imagery’s longitude origin, east–west direction and north–south orientation. Preserve islands and holes, and split paths at the longitude seam so a border crossing the Pacific does not draw a line across the globe. Record the dataset version and boundary convention alongside the assets.

Country picking (`src/countries.ts`) will intersect the pointer ray with Earth once per frame while the pointer is over the canvas. Use the hit’s texture coordinates to read one pixel from the decoded ID map in browser memory, without color blending. Ocean, a missed hit or a pointer leaving the canvas clears the outline. A changed ID selects the corresponding border paths. Draw those paths just above Earth’s surface with depth testing so the globe hides their far side. Load the ID map and borders as a pair independently of the scene. If either fails, keep the globe and orbital motion usable. [Three.js raycasting](https://threejs.org/docs/pages/Raycaster.html) · [Natural Earth country data](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/)

### Performance and prototype checks

Start with a 2K daytime Earth image, simpler materials for distant bodies, a single draw for the stars and a cap on rendering resolution on dense displays. Render the glow on the selected border. Pause the animation loop in hidden tabs and reset the frame timestamp on return to avoid a sudden jump.

| Scenario | Expected result |
| --- | --- |
| Replay the same elapsed time with and without a half-turn drag | Planet and Moon positions match in both runs. Only Earth’s orientation changes, and its lit side still faces the Sun. |
| Keep the pointer still as land rotates into ocean | The outline follows the country beneath the pointer and clears at the coast. A multipart country highlights its visible islands together. |
| Inspect a full accelerated orbit at wide and narrow window sizes | Earth remains the main subject. Record when recognizable planets enter or leave the frame and whether the layout hides them for extended periods. |
| Drag and hover for 30 seconds at 1080p on an integrated-GPU laptop | Compare recorded frame times with the 16.7 ms budget for 60 fps. Log the device, initial download size and visible stutters. Check Singapore separately to establish the smallest usable hover target. |

## Alternatives Considered

| Alternative | Benefit | Rejected by author |
| --- | --- | --- |
| Orbit the camera around Earth when the visitor drags | A visitor could inspect Earth from different angles using a standard camera control. | Moving the camera also shifts the Moon and planets across the screen in response to the drag. A fixed camera lets the visitor turn Earth while the background continues along its own paths. |
| Use a single true scale for planet sizes and orbital distances | The scene would communicate the actual proportions of the solar system. | At a distance where countries are large enough to hover, distant planets would be too small to recognize. Compressing distances and enlarging the background planets preserves the Earth-first composition at the cost of scale accuracy. |
| Give each country its own interactive surface mesh | A hit would identify the country directly from the mesh, avoiding the resolution limit of an ID image. | Creating and testing separate country surfaces adds geometry for an interaction that selects one border at a time. A single hit on Earth and a country-ID lookup keep picking simple. The prototype must check how well tiny islands survive at the chosen map and screen resolutions. |

## Detailed Implementation Plan

The feature review concluded at Stage 8. The following ordered steps cover the proposed application files, build inputs and verification. Opening composition and lunar crossings remain author decisions. Steps 1–4 can proceed before those decisions affect scene tuning.

1. **Create the static application shell.** Add `package.json` for the Vite development server, type check and production build, and `package-lock.json` to reproduce the dependency versions. Add `tsconfig.json` for browser TypeScript and `index.html` for a single labeled canvas, its full-window sizing, and a short message if the renderer cannot start. Use `src/main.ts` as the entry point. Serve the production build from a static server and verify that the first visit loads the page and its assets from the same origin.

2. **Build Earth and establish the lighting direction.** Add `src/earth.ts` for the globe, its orientation and its surface material. Supply a 2K daytime map at `public/assets/earth-day.jpg` and a matching city-lights map at `public/assets/earth-night.jpg`. Record their sources, reuse terms, projection and orientation in `public/assets/sources.md`. Pick imagery cleared for redistribution before packaging it. Blend the textures using the surface normal and Earth-to-Sun direction in the same coordinate system. Rotate Earth through half a turn with a stationary light → geography crosses twilight while the bright hemisphere continues to face the light.

3. **Connect drag and time.** In `src/main.ts`, let a primary press on Earth take control of its orientation. Capture the pointer, apply movement relative to the viewport, and release control on pointer-up, cancellation or lost capture. Each visible frame advances orbital time independently, applies the globe orientation, updates transforms, refreshes hover and draws once. On tab return, restart frame timing from the current timestamp. Add `src/orbits.ts` for repeatable body positions at a supplied elapsed time, including an Earth-relative Moon. Begin with the Sun and Moon. Replay identical elapsed times with and without dragging → both bodies occupy identical positions; automatic Earth spin resumes from the released orientation.

4. **Prepare and connect country hover.** Add `scripts/prepare-countries.mjs` as an offline build utility taking a local, versioned Natural Earth country GeoJSON export. Generate `public/assets/country-ids.png` and `public/assets/country-borders.json` together. Assign stable positive IDs within the release, reserve zero for water, preserve holes and multipart polygons, and use the same longitude wrap and latitude orientation for both assets. Record the input release, boundary convention and regeneration command in `public/assets/sources.md`. In `src/countries.ts`, decode IDs once into browser memory, read the nearest pixel at the globe hit, and show only the selected country’s visible outlines. Publish the map and borders together. If either fails to load, disable hover while the scene continues. Verify separately that a stationary pointer clears at a coast, hovering one Indonesian island outlines the other visible islands, and a border crossing the longitude seam stays local. Record Singapore’s displayed size and observed selectability as a named case.

5. **Compose the full solar system.** Extend `src/orbits.ts` with the other seven planets’ illustrative paths. In `src/main.ts`, assemble their meshes, Jupiter’s bands, Saturn’s rings and a single field of stars. Keep these bodies outside Earth’s drag rotation. Use a single Sun position for both display and lighting. Capture the opening frame at a wide desktop size and a narrow window size. Confirm that Earth shows terrain and city lights together; label which of the Sun, Jupiter’s bands and Saturn’s rings are recognizable in each capture. **Decision before final composition:** requiring all three cues together constrains opening phase and framing, particularly in the narrow window. Allowing them to appear over time gives Earth more screen space. The required opening cues are still open. Separately inspect an accelerated orbit and record visibility over time.

6. **Resolve hover where the Moon and Earth overlap.** Use the projected Moon path from step 5 to test whether the Moon can pass between the camera and Earth. **Decision before interaction sign-off:** allowing crossings gives the Moon a foreground pass and requires comparing the Earth and Moon hit distances in `src/countries.ts`. A nearer Moon clears the highlight; when it moves away, the visible country returns under a stationary pointer. Keeping the Moon clear of Earth’s visible disc simplifies picking and constrains the orbit composition in `src/orbits.ts`. Verify the selected behavior across a complete lunar cycle at both window sizes.

7. **Verify the build and measure the prototype.** Add `tests/orbits.test.ts` for repeatable orbital positions at fixed timestamps and `tests/countries.test.ts` for water, ID lookup at the longitude seam, and matching border IDs. Configure the TypeScript test runner in `package.json` and lock its version. Run the unit tests, type check and production build, then exercise the served production files. Block each country asset in turn → Earth, lighting and orbits remain usable. Drag outside the canvas and release → spin resumes. Leave and return to the tab → no jump. Finally, profile 30 seconds of drag and hover at 1080p on an integrated-GPU laptop. Record browser, GPU, actual drawing-buffer resolution, initial transferred bytes, median and 95th-percentile frame times, and visible stalls. Compare the trace with the nominal 16.7 ms frame budget. The 60 fps target is provisional; acceptance requires an agreed threshold and measured results.
