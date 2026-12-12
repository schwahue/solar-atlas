import assert from "node:assert/strict";
import test from "node:test";
import { Raycaster, Texture, TextureLoader } from "three";
import { createEarth, createEarthPicker } from "../src/earth.ts";

test("Earth picks match the full mesh at the poles, longitude seam and horizon", async (t) => {
  t.mock.method(TextureLoader.prototype, "loadAsync", async () => new Texture());
  const { mesh } = await createEarth();
  const pick = createEarthPicker(mesh);
  const ray = new Raycaster();
  const range = { ...mesh.geometry.drawRange };
  for (const tilt of [-Math.PI / 2, -0.7, 0, 0.35, Math.PI / 2]) {
    for (const longitude of [-1.92, Math.PI / 2]) {
      mesh.rotation.set(tilt, longitude, 0);
      mesh.updateMatrixWorld();
      for (const z of [1.14, 1.44, 4]) {
        ray.ray.origin.set(0, 0, z);
        // Distance from Earth's center to the ray. Values above one miss Earth.
        for (const d of [0, 0.001, 0.8, 0.999, 0.99999, 1.00001]) {
          ray.ray.direction.set(0, d, -Math.sqrt(z * z - d * d)).normalize();
          const expected = ray.intersectObject(mesh, false)[0];
          const actual = pick(ray);
          assert.equal(actual?.faceIndex, expected?.faceIndex);
          assert.deepEqual(actual?.uv, expected?.uv);
          assert.deepEqual(actual?.point, expected?.point);
          assert.deepEqual(mesh.geometry.drawRange, range);
        }
      }
    }
  }
});

test("a failed pick restores the globe's full drawing range", async (t) => {
  t.mock.method(TextureLoader.prototype, "loadAsync", async () => new Texture());
  const { mesh } = await createEarth();
  const pick = createEarthPicker(mesh);
  const ray = new Raycaster();
  ray.ray.origin.z = 1.44;
  const range = { ...mesh.geometry.drawRange };
  t.mock.method(mesh, "raycast", () => {
    assert.ok(mesh.geometry.drawRange.count < mesh.geometry.index!.count);
    throw new Error("Raycast failed");
  });
  assert.throws(() => pick(ray), /Raycast failed/);
  assert.deepEqual(mesh.geometry.drawRange, range);
});
