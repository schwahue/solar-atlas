# Initial feature specification review

**Stage 5 · 18 November 2026 · One major finding, one minor finding, zero blockers**

A fresh reviewer read the full [design draft](./design_draft.md), lines 1–70, against the EGM zoom-out standard. The [concept brief](./concepts_brief.md) was the only additional project reading. The workspace contains these design documents and has no application code to assess for reuse.

## Major finding — the orbit check can pass with an empty opening sky

Draft lines 7, 15, 41 and 61 describe twilight, recognizable planets and a full-orbit inspection. A planet could enter the frame late in the orbit and satisfy that inspection even if the opening view gives visitors little sense of the solar system. The brief specifically names the Sun, Jupiter’s bands and Saturn’s rings as visual cues.

**Proposed change.** Add a separate first-frame check at wide and narrow viewport sizes. Inspect whether the day–night boundary is visible, the Sun is in view, and Jupiter’s bands and Saturn’s rings are recognizable at their displayed sizes. Keep the full-orbit check for visibility over time. Simultaneous visibility of every named body is the reviewer’s proposed interpretation of the brief and needs author confirmation before becoming a requirement.

## Minor finding — file names can wait until implementation planning

Draft lines 41, 43 and 51 assign responsibilities to specific TypeScript files. Preserve the responsibilities and the order of operations, especially updating Earth’s orientation before looking up the country beneath the pointer. Defer the file names to the implementation plan.

This stage reviewed the design on paper. Visual feasibility and frame times still require a prototype.
