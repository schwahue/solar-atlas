# Earth in the solar system — Stage 7 critic review

Three fresh reviewers completed one round on lines 1–70 of the [design draft](./design_draft.md). The [concept brief](./concepts_brief.md) was their only additional project reading. The design and structure reviewers used the feature specification standard. The style reviewer checked clarity and whether the proposed tests support the claims.

**Verdict.** Two issues need a design decision: what must be visible at launch, and what hover should do when the Moon crosses Earth. The remaining findings concern how the prototype checks are written. No reviewer reported a blocker. The structure reviewer found the headings, tables, diagram fence and alternatives evaluation sound.

| ID and severity | Draft lines | Finding and proposed action |
| --- | --- | --- |
| design-1-1 · Major (design, structure) | 7, 15, 41, 61 | A full orbit can pass inspection even if the sky is empty at launch. Agree which visual cues must appear together on the first frame, then check Earth’s twilight and the agreed bodies at wide and narrow sizes. The brief names the Sun, Jupiter’s bands and Saturn’s rings. Requiring all three simultaneously needs author confirmation. |
| design-1-2 · Major (design) | 41, 49–51 | If the Moon passes in front of a country, the Earth-only hit test can highlight land behind it. Decide whether the Moon may transit Earth. If it may, compare the visible hits and clear the highlight when the Moon is closer. Test a transit across a highlighted country, including restoration when the Moon moves away. |
| style-1-1 · Major (style), minor (structure) | 18, 57–62 | The Singapore check shares a row with the frame-time test and cannot establish a minimum hover size. Give Singapore a separate scenario and report its apparent size and repeatable selection result. To estimate a lower limit, test several target sizes against an agreed reliability criterion. |
| style-1-2 · Major (style) | 15, 61 | The orbit check does not define “extended periods.” Record Earth’s on-screen center and diameter, and how long Jupiter’s bands and Saturn’s rings are visible at each viewport. Treat this as an observation until a visibility threshold is agreed. |
| design-1-3 · Minor (design) | 18, 55, 62 | The 16.7 ms frame budget alone does not say how to judge a 30-second trace. Record the device and actual render resolution and agree which frame-time percentile must meet the budget before measuring. |
| style-1-3 · Minor (style) | 7, 41 | “Remain part of the same view” implies continuous visibility, while the technical plan explicitly allows the Sun to move offscreen. Describe the bodies as sharing a scene and passing through the background. |
| style-1-4 · Minor (style) | 60 | Moving from land to water tests clearing at the coast. Add a separate action for multipart countries: hover one island while another belonging to the same country is visible, then check both outlines. |

This was a document review. The findings describe possible behavior and gaps in the proposed checks. No prototype measurements were available.
