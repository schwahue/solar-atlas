# Solar Atlas browser runtime

## Overview

The browser entry point advances the satellite, updates world transforms, resolves the current hover and renders once per visible frame. Camera movement can carry a new country beneath a stationary pointer. Picking therefore runs after the camera and Earth have their current transforms.

## Interface

| Module | Contract |
| --- | --- |
| [anthems.ts](./anthems.ts) | Maps countries to local recordings, displays the anthem dialog and stops playback when it closes. |
| [controls.ts](./controls.ts) | `GlobeControls` distinguishes taps from drags and updates longitude and tilt for pointer movement, arrow keys, coasting and the return to the equator. |
| [main.ts](./main.ts) | Starts the renderer on page load. Connects pointer drag, arrow keys, wheel input and window sizing to the scene. Applies the locator’s screen coordinates and opacity to the page. |
| [orbits.ts](./orbits.ts) | `positionAt(body, time, out?)` returns an Earth-relative orbital position and mutates the optional output vector. Earth stays at the origin. The renderer uses the Moon’s orbital position directly, projects the seven other planets into the sky and uses the Sun’s direction for lighting. `createSatelliteCamera()`, `placeSatellite(rig, seconds)` and `zoomSatellite(camera, pixels)` control framing and drift. |
| [earth.ts](./earth.ts) | `createEarth()` builds the globe with day and night imagery, atmospheric rim and selected-country fill. `createEarthPicker()` uses a sphere to narrow the search to nearby latitude rows, then tests the rendered triangles. It restores the full drawing range and falls back to the full mesh if the narrow search misses. |
| [countries.ts](./countries.ts) | `loadCountries()` loads the map and creates the highlight. `createCountryPicker()` works directly on the raster and border records. `at` picks an ID using the previous selection to limit flicker. `locate` independently projects the nearest visible island and returns its position and ring strength. `select` applies that strength to the outline and returns the country name. |

## Invariants

- The perspective camera starts 1.44 Earth radii from the center. Wheel input adjusts altitude within 0.14–3 Earth radii above the surface and adjusts pitch to follow the horizon. At full speed the rig drifts at 0.01 radians per visible second around Earth’s resting polar axis, keeping geographic north at a constant bearing.
- A drag starts when the primary pointer presses its main button on Earth. The canvas captures that pointer. Horizontal drags spin Earth around its polar axis and coast briefly on release. An upward pull brings the South Pole toward the lower center of the view. A downward pull brings the North Pole there. After a vertical drag, the tilt holds for three seconds and then eases back with a small overshoot until the geographic equator crosses the same lower-center terrain focus. The opening orientation uses a 23.44° axial inclination to the modeled orbital plane. Grabbing the surface pauses satellite drift until release. It then eases toward 20% speed over a country or full speed elsewhere. Horizontal drag sensitivity uses the camera depth of the terrain where the drag begins.
- The renderer caps its pixel ratio at 1.5. Hover distances and locator coordinates use CSS pixels at every display density. Picking converts the last pointer position to the current canvas size, even after a resize with no mouse movement.
- Keyboard navigation holds the orbital drift and equator return while the focus ring stays at the lower-center terrain point. Shift reduces the arrow step from 0.1 to 0.005 radians. Enter or Space opens an available anthem. Escape on the canvas, moving the pointer or leaving focus exits keyboard navigation.
- The hidden Sun supplies a world-space light direction. Sky motion uses 0.025 times the elapsed visible time. The Moon follows an ellipse with a semimajor axis of 60.3 Earth radii, eccentricity 0.0549 and mean inclination of 5.145° to the ecliptic. Its spin axis tilts 1.54° from ecliptic north and it turns once per orbit. The satellite opens at dusk. The Moon comes into view as the satellite and Moon move along their orbits. All seven planet points appear at 55 radii. The picker only tests Earth because the Moon is farther away than every Earth hit at all supported altitudes.
- Country lookup wraps longitude and clamps latitude. A country qualifies for hover assistance only if every ring spans at most 1.5° in both longitude and latitude. Over a zero-ID pixel, a visible eligible island can win within 16 CSS pixels of its projected center. A hit inside an eligible island’s boundary takes priority over a near miss.
- When another country owns a target’s center pixel, targets smaller than one raster pixel (360° / 4096, about 0.088°) get 6 CSS pixels of assistance. The active country gets 2 extra CSS pixels for near misses. Larger shared targets such as Saint Martin require a hit inside their vector boundary to override the raster.
- On a new selection, `select` builds outlines and rasterizes the vector rings into a 1024 × 1024 mask fitted to that country’s bounds. Even–odd filling preserves holes. The coarse picking raster can select a different ID near a coastline. The fill always uses the selected country’s vector geometry.
- A small island’s locator follows its projected center. It has full strength at estimated spans up to 18 CSS pixels and fades to zero at 32. At 32 and above, the ring disappears while the selected country keeps its name, outline and fill. The same strength adjusts outline contrast and fill opacity, from 25% on a regular selection to 60% for the smallest targets. Clearing selection hides the outlines, locator and tooltip and sets fill opacity to zero.

## Side Effects

The runtime fetches local textures, the ID raster and border JSON. It creates WebGL resources, replaces outline geometry on selection changes and updates the page’s hover label, locator and cursor. A hidden tab cancels its pending animation frame and resets the time baseline when it resumes.

Earth image and graphics startup failures display distinct messages. A country-data failure updates the interaction hint while leaving the orbital scene and globe controls available.

## Verification

Run `npm test` and `npm run build` from the project root. The [controls tests](../tests/controls.test.ts) cover the three-second hold, input timing, zoom limits and tap cancellation. The [picker tests](../tests/earth.test.ts) compare hits with the full globe, including the poles, longitude seam and horizon. Rerun them when changing the sphere geometry or upgrading Three.js because the optimization depends on triangle order. The [player test](../tests/anthems.test.ts) exercises retry and cleanup after reopening. The [Moon orbit test](../tests/orbits.test.ts) checks inclination, closest and farthest distances, and return after one orbit.

With Singapore in view, hover its mapped land → its name appears and the mint fill follows the island. At a zoom and viewport size where its estimated span is below 32 CSS pixels, the locator also appears. Move onto Malaysia → the fill follows Malaysia. Move over open water beyond the assistance radius → the selection clears.

### National anthems

Click or tap a country on the globe. If a recording is available, the dialog opens with the country name as its heading, followed by the anthem title and audio controls. The map calls Timor-Leste “East Timor” internally.

The satellite holds position while the dialog is open. Opening the dialog loads the recording’s metadata. Press Play to listen. Close, Escape or tapping the backdrop stops playback and returns to exploration. A drag beyond 8 CSS pixels or a cancelled gesture leaves the player closed. [Recording credits](../public/assets/sources.md)

**Interaction check.** Click and release over Laos → the dialog stays open with **Laos** as the heading and *Pheng Xat Lao* ready to play. Start playback and press Escape → the sound stops and the globe accepts keyboard input again. Drag away from Laos and back before releasing → the dialog stays closed.
