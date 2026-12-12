import assert from "node:assert/strict";
import test from "node:test";
import { GlobeControls } from "../src/controls.ts";

function pointer(type: string, clientX = 0, clientY = 0, timeStamp = 0) {
  return { type, clientX, clientY, timeStamp, pointerId: 1 };
}

test("a vertical drag holds for three free seconds then eases past the equator and settles", () => {
  const controls = new GlobeControls();
  controls.northPoleTilt = 1.4;
  controls.begin(pointer("pointerdown"), 0.001, 0);
  controls.move(pointer("pointermove", 0, 500, 100), 1000);
  controls.advance(10, controls.dragging);
  assert.equal(controls.tilt, 1.4);
  controls.release(pointer("pointerup", 0, 500, 100));
  controls.advance(1, false);
  controls.advance(20, true); // The anthem dialog pauses the remaining hold.
  controls.advance(2, false);
  assert.equal(controls.tilt, 1.4);
  controls.advance(0.5, false);
  const equator = 1.4 - Math.PI / 2;
  assert.ok(equator < controls.tilt && controls.tilt < 1.4);
  controls.advance(2.2, false);
  assert.ok(controls.tilt < equator);
  controls.advance(15, false);
  assert.ok(Math.abs(controls.tilt - equator) < 1e-9);
});

test("coasting and spring return match across frame rates, including a frame spanning the hold", () => {
  function play(frames: number) {
    const controls = new GlobeControls();
    controls.northPoleTilt = 1.4;
    controls.begin(pointer("pointerdown"), 0.001, 0);
    controls.move(pointer("pointermove", 100, -200, 100), 1000);
    controls.release(pointer("pointerup", 100, -200, 100));
    for (let i = 0; i < frames; i++) controls.advance(4 / frames, false);
    return controls;
  }
  const single = play(1), smooth = play(240);
  assert.ok(single.longitude > 0.1);
  assert.ok(Math.abs(single.longitude - smooth.longitude) < 1e-12);
  assert.ok(Math.abs(single.tilt - smooth.tilt) < 1e-12);
});

test("zoom updates pole bounds during the hold before the next sideways turn", () => {
  for (const [start, zoomed, direction] of [[2, 2.7, -1], [2.7, 2, 1]]) {
    const controls = new GlobeControls();
    controls.northPoleTilt = start;
    controls.begin(pointer("pointerdown"), 0.001, 0);
    controls.move(pointer("pointermove", 0, direction * 800, 100), 800);
    controls.release(pointer("pointerup", 0, direction * 800, 100));
    controls.northPoleTilt = zoomed;
    controls.advance(0.5, false);
    const pole = direction > 0 ? zoomed : zoomed - Math.PI;
    assert.equal(controls.tilt, pole);
    controls.nudge(1, 0);
    assert.equal(controls.tilt, pole);
  }
});

test("the same drag coasts equally at 60 and 240 pointer samples per second", () => {
  function coast(samples: number) {
    const controls = new GlobeControls();
    controls.begin(pointer("pointerdown"), 0.001, 0);
    for (let i = 1; i <= samples; i++) {
      const ms = i * 1000 / samples;
      controls.move(pointer("pointermove", ms, 0, ms), 800);
    }
    controls.release(pointer("pointerup", 1000, 0, 1000));
    controls.release(pointer("lostpointercapture", 1000, 0, 1000));
    controls.advance(1, false);
    return controls.longitude - 1;
  }
  const baseline = coast(60);
  assert.ok(baseline > 0);
  assert.ok(Math.abs(coast(240) - baseline) < 1e-12);
});

test("moves with identical timestamps turn the globe without inventing momentum", () => {
  const controls = new GlobeControls();
  controls.begin(pointer("pointerdown"), 0.001, 0);
  controls.move(pointer("pointermove"), 800);
  controls.move(pointer("pointermove", 100), 800);
  controls.release(pointer("pointerup", 100));
  controls.advance(1, false);
  assert.equal(controls.longitude, 0.1);
});

test("cancelling a drag or losing capture stops momentum at the last position", () => {
  for (const type of ["pointercancel", "lostpointercapture"]) {
    const controls = new GlobeControls();
    controls.begin(pointer("pointerdown"), 0.001, 0);
    controls.move(pointer("pointermove", 100, 0, 50), 800);
    controls.release(pointer(type, 100, 0, 50));
    controls.advance(1, false);
    assert.equal(controls.longitude, 0.1);
  }
});

test("Shift and arrow keys allow fine positioning while the focus ring holds steady", () => {
  const controls = new GlobeControls();
  controls.northPoleTilt = 1.4;
  controls.nudge(-1, 1);
  controls.nudge(1, -1, true);
  controls.advance(10, true);
  assert.equal(controls.longitude, -0.095);
  assert.equal(controls.tilt, 0.095);
});

test("only a completed anthem tap within eight pixels survives release", () => {
  const controls = new GlobeControls();
  controls.begin(pointer("pointerdown"), 0.001, 12);
  controls.move(pointer("pointermove", 8), 800);
  assert.equal(controls.longitude, 0);
  assert.equal(controls.release(pointer("pointerup", 8)), 12);
  controls.begin(pointer("pointerdown"), 0.001, 12);
  controls.move(pointer("pointermove", 9), 800);
  controls.move(pointer("pointermove", 0), 800);
  assert.equal(controls.release(pointer("pointerup")), 0);
  for (const type of ["pointercancel", "lostpointercapture"]) {
    controls.begin(pointer("pointerdown"), 0.001, 12);
    assert.equal(controls.release(pointer(type)), 0);
    assert.equal(controls.dragging, false);
  }
});
