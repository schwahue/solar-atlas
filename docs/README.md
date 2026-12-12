# Solar Atlas documentation

[Project home](../README.md) · [Run locally](../README.md#run-locally) · [Controls](../README.md#controls)

## Explore the current app

| Question | Start here |
| --- | --- |
| What happens when I select a country? | [Interaction design](product/design.md) follows Cambodia from the globe to the player. |
| Why does the camera slow down or stop? | [Motion and focus](product/design.md#motion-and-focus) explains the behavior. [Frame timing](architecture/overview.md#frame-timing) shows how it works. |
| How do the scene and page fit together? | [Architecture](architecture/overview.md) traces the static build, country lookup and failure handling. |
| Why is there a ring around a small island? | [Country selection](architecture/overview.md#country-selection) explains how the map handles islands and shared pixels. |

## Work on the project

| Task | Guide |
| --- | --- |
| Change rendering or controls | [Runtime modules and invariants](../src/README.md) |
| Refresh country boundaries | [Regenerate the paired map files](../scripts/README.md) |
| Check a change | [Automated checks](../README.md#develop-and-verify) and [browser checks](product/design.md#browser-checks) |
| Check reuse terms | [Code license](../LICENSE), [third-party notices](../public/third-party-notices.txt) and [asset credits](../public/assets/sources.md) |
| Review upcoming work | [Development plan and open decisions](PLAN.md) |

## Design history

The [original Earth proposal](designs/earth-in-the-solar-system.md) and [initial reviews](history/initial-design/) explain the early camera and scale decisions. The [Singapore anthem brief](history/singapore-anthem/concepts_brief.md) explored a video experience. The current player uses local audio.
