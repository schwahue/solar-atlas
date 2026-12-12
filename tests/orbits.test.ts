import assert from "node:assert/strict";
import test from "node:test";
import { lunarPeriod, orientEarth, positionAt, restingEarthTilt, SatelliteDrift } from "../src/orbits.ts";

test("Earth's resting north axis is 23.44 degrees from orbital north", () => {
  const normal = positionAt("Sun", 0).cross(positionAt("Sun", 1)).normalize();
  const alignment = normal.y * Math.cos(restingEarthTilt) + normal.z * Math.sin(restingEarthTilt);
  assert.ok(Math.abs(Math.acos(alignment) * 180 / Math.PI - 23.44) < 1e-8);
});

test("Earth stays centered and orbital positions replay independently of frame history", () => {
  for (const t of [0, 4, 90, 600]) {
    assert.equal(positionAt("Earth", t).length(), 0);
    for (const body of ["Sun", "Moon", "Jupiter", "Saturn"] as const) {
      const first = positionAt(body, t);
      assert.ok(first.distanceTo(positionAt(body, t + 1)) > 0);
      assert.deepEqual(positionAt(body, t), first);
    }
  }
});
test("Moon follows a prograde inclined ellipse once per lunar month", () => {
  const perigeeTime = lunarPeriod * 52 / 360;
  const perigee = positionAt("Moon", perigeeTime);
  const apogee = positionAt("Moon", perigeeTime + lunarPeriod / 2);
  assert.ok(Math.abs(perigee.length() - 60.3 * (1 - 0.0549)) < 1e-9);
  assert.ok(Math.abs(apogee.length() - 60.3 * (1 + 0.0549)) < 1e-9);
  assert.ok(positionAt("Moon", perigeeTime + lunarPeriod).distanceTo(perigee) < 1e-9);
  const lunarNorth = perigee.cross(positionAt("Moon", perigeeTime + 1));
  const orbitalNorth = positionAt("Sun", 0).cross(positionAt("Sun", 1));
  assert.ok(Math.abs(lunarNorth.angleTo(orbitalNorth) * 180 / Math.PI - 5.145) < 1e-8);
});

test("satellite drifts at a constant altitude with sky above and land below", async () => {
  const { Group, Raycaster, Sphere, Vector2, Vector3 } =
    await import("three");
  const { createSatelliteCamera, placeSatellite } = await import("../src/orbits.ts");
  const rig = new Group();
  const camera = createSatelliteCamera();
  camera.aspect = 1.6;
  camera.updateProjectionMatrix();
  rig.add(camera);
  const ray = new Raycaster();
  const earth = new Sphere(new Vector3(), 1);
  for (const time of [0, 30, 240, 600]) {
    placeSatellite(rig, time);
    rig.updateMatrixWorld();
    const position = camera.getWorldPosition(new Vector3());
    assert.ok(Math.abs(position.length() - 1.44) < 1e-9);
    if (time === 30)
      assert.ok(position.distanceTo(new Vector3(0, 0, 1.44)) > 0.2);
    for (const [y, hits] of [
      [0.9, false],
      [0, true],
      [-0.8, true],
    ] as const) {
      ray.setFromCamera(new Vector2(0, y), camera);
      assert.equal(ray.ray.intersectsSphere(earth), hits);
    }
  }
});

test("scroll zoom reverses to the opening view and clamps at both limits", async () => {
  const { createSatelliteCamera, zoomSatellite } = await import("../src/orbits.ts");
  const camera = createSatelliteCamera();
  zoomSatellite(camera, -200);
  assert.ok(camera.position.z < 1.44);
  zoomSatellite(camera, 200);
  assert.ok(Math.abs(camera.position.z - 1.44) < 1e-12);
  assert.ok(Math.abs(camera.rotation.x - 0.56) < 1e-12);
  zoomSatellite(camera, -100000);
  assert.ok(Math.abs(camera.position.z - 1.14) < 1e-12);
  zoomSatellite(camera, 100000);
  assert.equal(camera.position.z, 4);
});

test("a sideways grab follows the same screen path throughout satellite drift", async () => {
  const { Group, Raycaster, Sphere, Vector2, Vector3 } = await import("three");
  const { createSatelliteCamera, placeSatellite } = await import("../src/orbits.ts");
  const rig = new Group(), camera = createSatelliteCamera();
  rig.add(camera);
  const earth = new Sphere(new Vector3(), 1);
  const ray = new Raycaster();
  const globe = new Group();
  globe.rotation.set(restingEarthTilt, -1.92, 0);
  const resting = globe.quaternion.clone();
  const tiltAxis = new Vector3(1, 0, 0);
  for (const width of [390, 1100]) {
    camera.aspect = width / 800;
    camera.updateProjectionMatrix();
    let opening: Vector2 | undefined;
    for (let step = 0; step < 16; step++) {
      placeSatellite(rig, step * 2 * Math.PI / (16 * 0.01));
      rig.updateMatrixWorld();
      ray.setFromCamera(new Vector2(0, -0.4), camera);
      const grabbed = ray.ray.intersectSphere(earth, new Vector3())!;
      const local = grabbed.applyQuaternion(resting.clone().invert());
      orientEarth(globe, resting, 0.12, tiltAxis, 0);
      const turned = local.applyQuaternion(globe.quaternion).project(camera);
      const travel = new Vector2(turned.x * width / 2, -(turned.y + 0.4) * 400);
      assert.ok(travel.x > 150 && Math.abs(travel.y) < 2, `orbit step ${step}: ${travel.toArray()}`);
      opening ??= travel.clone();
      assert.ok(travel.distanceTo(opening) < 1e-6);
    }
  }
});

test("grabbing pauses drift and release eases back to hover or cruising speed", () => {
  for (const hovering of [false, true]) {
    const drift = new SatelliteDrift();
    const start = drift.advance(1, false, false);
    assert.equal(start, 1);
    assert.equal(drift.advance(4, true, hovering), start);
    const dt = 1 / 60;
    const targetSpeed = hovering ? 0.2 : 1;
    let elapsed = drift.advance(dt, false, hovering);
    const initialSpeed = (elapsed - start) / dt;
    assert.ok(initialSpeed > 0 && initialSpeed < targetSpeed / 10);
    for (let i = 0; i < 180; i++) elapsed = drift.advance(dt, false, hovering);
    const speed = (drift.advance(dt, false, hovering) - elapsed) / dt;
    assert.ok(Math.abs(speed - targetSpeed) < 0.001);
  }
});

test("drag return places the geographic equator at the terrain focus across zoom and drift", async () => {
  const { Group, Raycaster, Sphere, Vector2, Vector3 } = await import("three");
  const { createSatelliteCamera, equatorTilt, placeSatellite, zoomSatellite } = await import("../src/orbits.ts");
  const rig = new Group(), globe = new Group(), camera = createSatelliteCamera();
  rig.add(camera);
  globe.rotation.set(restingEarthTilt, -1.92, 0);
  const resting = globe.quaternion.clone();
  const north = new Vector3(0, 1, 0).applyQuaternion(resting);
  const ray = new Raycaster();
  for (const zoom of [0, -10000, 10000]) {
    zoomSatellite(camera, zoom);
    for (const seconds of [0, 150, 400]) {
      placeSatellite(rig, seconds);
      rig.updateMatrixWorld();
      ray.setFromCamera(new Vector2(0, -0.4), camera);
      const focus = ray.ray.intersectSphere(new Sphere(new Vector3(), 1), new Vector3())!;
      const axis = new Vector3().crossVectors(north, focus).normalize();
      orientEarth(globe, resting, 1.2, axis, equatorTilt(north.angleTo(focus)));
      assert.ok(Math.abs(globe.worldToLocal(focus).y) < 1e-9);
    }
  }
});
