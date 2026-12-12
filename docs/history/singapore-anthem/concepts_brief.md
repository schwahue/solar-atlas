# Singapore’s anthem on the globe

**Author** Henry · **Date** 2026-11-18

## Overview

A visitor exploring the globe can click Singapore, or tap it once on a touchscreen, to open a video of its national anthem. Singapore stays highlighted and the satellite holds its position while the player is open. When the anthem ends, the visitor can replay it or close the player to continue exploring.

## Analysis

The globe [picks a country every frame](../../../src/main.ts) and [assists small-island hits](../../../src/README.md). Activation should use the same result as the highlight. A touch can begin and end between frames, so resolve the country at the touch location even if no hover label has appeared. On desktop, a Singapore-only “Play national anthem” hint would distinguish the action from ordinary globe dragging.

The canvas captures the primary pointer for rotation. Treat a press and release on Singapore as activation only if the pointer stayed within tap tolerance throughout the gesture. Crossing that threshold permanently makes the gesture a drag, even if it ends where it began. Cancellation or loss of capture discards the pending tap.

The satellite and sky currently share one elapsed-time value. Freeze the satellite’s time while continuing to render and update the sky. Keep the existing hidden-tab timing behavior. The open player owns Singapore’s highlight, so pointer movement over the video and playback events cannot replace it. On close, discard the old hover until fresh pointer input arrives.

## Goals and non-goals

| Visitor action | Expected result |
| --- | --- |
| Click or tap Singapore, including its assisted island target | One player opens, Singapore stays highlighted, and satellite drift pauses. |
| Hover another country or drag across Singapore while exploring | Ordinary hover and rotation continue. No player opens. |
| Finish or replay the anthem, or switch tabs and return | The same player stays open, with Singapore highlighted and the satellite at its paused position. |
| Close during loading, playback, an error, or after the end | Playback stops, the player disappears, selection clears, focus returns to the globe, and drift resumes from the paused point. |

This concept covers one country and one recording. A country media catalogue, custom playback controls and a change to celestial motion are outside scope.

## Alternatives weighed

- **Use a regular YouTube embed.** Preferred because the player supplies Play and Replay. Create it on activation and remove it on close. A custom playback API would only be necessary if a later requirement depends on observing playback events.
- **Open YouTube in another tab.** This would separate the recording from the globe and leave the globe without its own dependable close action.
- **Pause the whole render loop.** This would also freeze the sky and prevent normal resizing and redraws while the visitor watches.

## Decisions and next steps

Opening and closing the player govern selection and satellite motion. Keep a visible, keyboard-accessible Close control outside the embedded content. If playback requires a second gesture, the visitor can press Play without losing the selection.

Choose a recording and verify that its actual YouTube embed permits playback and replay on the intended site. Check the layout on a phone so the player leaves the highlighted island visible and Close within reach. Then exercise the scenarios above with a mouse and touch, including a drag out and back, a cancelled touch, and closure with the pointer still over Singapore.

This is a source-based concept review. The recording, embed and runtime interactions await validation.
