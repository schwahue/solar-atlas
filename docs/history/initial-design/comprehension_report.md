## What this proposes

A visitor can turn a twilight Earth with a mouse or trackpad and hover over a country to see its border, including its visible islands. The camera keeps Earth in place while the Moon and planets move independently. Sunlight follows the displayed Sun, so dragging the globe changes which terrain is illuminated.

## How the existing system works, per this document

The draft describes the proposed app in future tense and identifies no existing implementation. Its starting point is a viewing constraint. At true scale, a view wide enough to show the solar system makes countries too small to explore.

- **Major · Overview and Scene and motion, lines 7 and 41.** The opening promises visible daylight terrain and night-side city lights, but the initial Sun direction relative to the camera is unspecified. The orbital calculation could place the Sun directly behind the camera and leave the entire visible globe in daylight. An opening-view check would make the promise testable.
- **Nit · Prototype checks, lines 18 and 62.** Hovering over Singapore can establish whether Singapore is selectable at the opening scale. That single observation cannot establish the smallest reliably selectable country. Define what counts as a reliable selection and compare targets of different apparent sizes.
- **Nit · Prototype checks, lines 15 and 61.** A tester can record how long Jupiter and Saturn remain outside the frame, but “extended periods” gives them no basis to judge the result. State whether this first run gathers observations or must meet a visibility threshold.

This review covers the draft alone. Implementation and prototype results were outside scope.
