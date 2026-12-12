# Stage 8 · Intermediate Zoom Out Review

**No architectural blocker.** A static site, fixed camera and single animation loop support the intended experience. Separate control of Earth’s rotation and orbital motion gives dragging the agreed effect. Two user-visible decisions remain open in the [design draft](./design_draft.md).

| Priority | Draft lines | Decision and verification |
| --- | --- | --- |
| Major | 7, 15, 41, 61 | **Opening composition.** The full-orbit check can pass with an empty sky or a fully daylit Earth at launch. Check the first frame at wide and narrow window sizes for visible daylight terrain and night-side city lights. The brief names the Sun, Jupiter’s bands and Saturn’s rings. The author still needs to decide which must be recognizable together at launch. |
| Major if the Moon can cross in front of Earth | 41, 49–51 | **Hover during a lunar crossing.** Earth-only picking can highlight a country hidden by the Moon. If the orbit permits crossings, verify that the nearer Moon clears the highlight under a stationary pointer and that it returns to the visible country as the Moon moves away. If the orbit prevents crossings, document that constraint. |
| Minor | 18, 41–43, 51, 57–62 | Move filenames to implementation planning. Give coastal clearing, multipart outlines, Singapore selection and frame timing separate checks. A successful hover over Singapore establishes its selectability at that scale. A general minimum requires multiple target sizes and a definition of reliable selection. |

## Changes since the initial review

Both initial findings remain open: the opening-frame check and the placement of filenames. The comprehension review identified the possibility of an entirely daylit opening. The critic review identified lunar occlusion. The earlier reports proposed checks; the author proceeded through the checkpoints without applying revisions. Planet visibility durations and frame-time measurements remain prototype observations until acceptance thresholds are agreed.

## Review scope

A fresh reviewer assessed the full 70-line draft with the [concept brief](./concepts_brief.md) as the only additional project source and compared the [initial review](./zoom_out_report.md), [comprehension test](./comprehension_report.md) and [critic review](./critic_report.md). The workspace contains design and review documents only. Visual composition, hover behavior and frame times await a prototype.
