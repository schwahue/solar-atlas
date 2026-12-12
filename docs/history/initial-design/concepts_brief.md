# Earth in the solar system

**Author** Henry · **Date** 18 November 2026 · **Status** Concept for review

## Overview

Open on a sunlit Earth large enough to explore with a mouse. Start with the day–night boundary in view so the visitor can see both terrain and city lights. Behind Earth, leave enough open sky to recognize the Sun, the banding on Jupiter, and Saturn’s rings. The Moon passes near Earth. A drag turns the globe under the pointer. Hovering traces one country in light, then clears as the pointer moves over water or leaves the globe.

## Goals and boundaries

- Keep Earth at a fixed position and apparent size. Track its orbit around the Sun by expressing the other bodies’ positions relative to Earth. Compress distances and enlarge distant planets for visibility. Positions and speeds are illustrative.
- Rotate the surface and its borders together. Dragging temporarily takes over the globe’s spin. On release, resume from that orientation. The Moon and the planets keep moving throughout.
- Make the hovered border readable on both land and the night side. Use a fine luminous stroke with a subdued dark edge. Keep the rest of the map quiet. V1 targets mouse and trackpad use. Country profiles, click actions and travel between planets fall outside this release.

## Analysis and proposed stack

Use **Three.js, TypeScript and Vite**, delivered as a static site. Use one canvas, one fixed camera and one animation loop. Keep the globe’s drag rotation separate from the clock that advances the orbits. Light Earth from the displayed Sun’s direction. Blend the day image into city lights across a soft twilight band. Give the background planets simpler materials, with most of the image detail reserved for Earth. [Vite’s vanilla TypeScript starter](https://vite.dev/guide/)

For hover, intersect the pointer with the Earth mesh alone. Its texture coordinates identify a pixel in a small, locally held country-ID image. Prepare that image and the border artwork from the same Natural Earth polygons, using the same projection and longitude seam as the globe texture. Read IDs without blending neighboring pixels. Draw only the selected border, attached to Earth so it disappears behind the horizon. Refresh the hit while Earth spins under a stationary pointer. [Three.js raycasting](https://threejs.org/docs/pages/Raycaster.html) · [Natural Earth country boundaries](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/)

Load country data independently so a missing boundary asset leaves rotation, lighting and orbits usable.

Small islands are the hardest case. At the opening scale, Singapore may occupy less than a screen pixel even if the boundary data includes it. Check that case before promising every country is individually hoverable. Natural Earth’s default dataset uses de facto boundaries. Record the dataset version and boundary convention with the prepared assets.

## Alternatives weighed

A shared camera orbit would move the planets on screen whenever the visitor drags. A fixed camera gives the drag one clear meaning. True-to-scale sizes and distances would make the planets difficult to see in this composition. A stylized view preserves the requested background. A separate interactive mesh per country would add geometry and picking work for a feature that needs only one country ID at a time.

## Key decisions and staging

1. **Prove the interaction.** Build Earth, sunlight, one orbiting Moon and the country outline. Drag through half a turn → Earth turns, the lit side still faces the Sun and the Moon follows the same path it would have followed without input. Hold the pointer still → the highlight follows the country moving beneath it.
2. **Compose the sky.** Add the Sun and remaining planets, then inspect a full accelerated orbit. Check that the layout gives recognizable bodies time in view and that Earth remains the visual focus.
3. **Measure before adding effects.** Start with a 2K Earth day map, cap rendering resolution on dense displays, batch the stars into one draw and pause rendering in hidden tabs. Use a local border glow to avoid a full-screen effects pass. Proposed desktop target: 60 fps during a 30-second drag and hover sequence at 1080p on an integrated-GPU laptop. Record the test device, frame times and initial download size. Performance remains unmeasured until a prototype exists.
