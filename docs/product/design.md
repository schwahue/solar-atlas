# Interaction design

[Solar Atlas](../../README.md) · [Documentation](../README.md) · [Architecture](../architecture/overview.md)

The globe is the main control. A visitor can follow the line between day and night, trace a border or listen to a recording without leaving Earth. The map works the same way in every region.

## From a country to its anthem

| Find Cambodia | Open the player |
| --- | --- |
| [![Cambodia highlighted on the globe with an Open anthem hint](../assets/cambodia.jpg)](../assets/cambodia.jpg) | [![Cambodia dialog showing Nokor Reach, paused at the start of the recording](../assets/anthem.jpg)](../assets/anthem.jpg) |
| The label names the country and offers **Open anthem**. | The player keeps the country in view. Press **Play** to hear *Nokor Reach*. |

*Earth textures adapted from Solar System Scope under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [Map and recording credits](../../public/assets/sources.md).*

A country with no recording still gets a name, outline and fill. The [recording list](../../src/anthems.ts) determines which selections can open the player. On touch screens, a tap opens an available recording directly. Keyboard users see **Enter for anthem**.

The player opens paused. If the audio fails, **Retry** reloads the same recording.

```mermaid
stateDiagram-v2
    [*] --> Paused : Open
    Paused --> Playing : Play
    Playing --> Paused : Pause or end
    Paused --> Failed : Load error
    Playing --> Failed : Playback error
    Failed --> Paused : Retry
```

**Close**, **Esc** or a tap on the backdrop stops the recording and releases the audio source. A drag never starts playback. To open the player, a pointer press and release must land on the same eligible country, stay within 8 CSS pixels of the start and complete a click.

## Motion and focus

The view opens over Earth’s curved horizon at twilight. The Sun lights the terrain, the Moon moves independently and the other planets appear as points. Orbital positions and distances are illustrative.

| Action | What changes |
| --- | --- |
| Hover over land | The camera slows to one fifth of its normal drift speed. If a border passes beneath the pointer, the name and highlight follow the new country. |
| Drag Earth | The camera holds position. A horizontal turn can coast after release. After a vertical pull, the tilt holds for three seconds of unpaused motion before easing back toward the equator. |
| Navigate with the keyboard | **Tab** focuses the globe. The ring stays in the lower center while arrow keys move land underneath it. **Esc** or pointer movement leaves this mode. |
| Use the player | Camera drift, coasting and tilt return pause. The sky continues to move. |

## Visual cues

The large serif **Earth** label and the short control hint sit along the bottom edge. At widths of 570 CSS pixels or less they stack. Country labels sit near the pointer, leaving the rest of the surface clear.

Mint marks the selected country. On a small island such as Singapore, a locator makes the target easier to see. It fades as the island grows from 18 to 32 CSS pixels across. The fill follows the coastline at every zoom. The keyboard ring stays visible regardless of the island’s size.

## Browser checks

[Run the app locally](../../README.md#run-locally) and check these scenarios alongside the [automated tests](../../README.md#develop-and-verify).

| Try | Expected result |
| --- | --- |
| Hover over Namibia, then the open Atlantic. | The outline, fill and label appear together and clear together. No playback action appears. |
| Hover over Singapore, zoom in and move to Malaysia. | The locator fades with size. The highlight follows the selected country. |
| Drag away from Cambodia and back before releasing. Then tap it. | The drag leaves the player closed. The tap opens *Nokor Reach* without starting playback. |
| Use **Tab**, arrows and **Shift** for fine steps. Press **Enter** on an available recording, play it and press **Esc**. | The player closes, sound stops and the globe accepts arrow keys again. |
| Block the recording request, open the player, unblock it and choose **Retry**. | The error clears and the same recording can play. |

See [failure boundaries](../architecture/overview.md#failure-boundaries) for the separate effects of missing country data and graphics failures.
