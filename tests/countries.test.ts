import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { PNG } from "pngjs";
import { Matrix4, PerspectiveCamera, Vector2 } from "three";
import { countryId, createCountryPicker, smallCountryTargets } from "../src/countries.ts";

const raster = PNG.sync.read(readFileSync("public/assets/country-ids.png"));
const borders = JSON.parse(
  readFileSync("public/assets/country-borders.json", "utf8"),
);
function at(lon: number, lat: number) {
  return countryId(
    raster.data,
    raster.width,
    raster.height,
    (lon + 180) / 360,
    (90 + lat) / 180,
  );
}
test("water, mainland and separate Indonesian islands map to the correct borders", () => {
  assert.equal(at(-140, 0), 0);
  assert.equal(borders[at(2.35, 48.85)].name, "France");
  assert.equal(borders[at(110, -7)].name, "Indonesia");
  assert.equal(at(110, -7), at(101, 0));
});
test("country map wraps at the longitude seam and each ID has geometry", () => {
  assert.equal(at(-180, -82), at(180, -82));
  const ids = new Set<number>();
  for (let i = 0; i < raster.data.length; i += 4)
    ids.add(raster.data[i] + 256 * raster.data[i + 1]);
  for (const id of ids) if (id) assert.ok(borders[id].rings.length);
});

test("compact country targets include Singapore and exclude its larger neighbors", () => {
  const targets = smallCountryTargets(borders);
  const names = targets.map(({ id }) => borders[id].name);
  assert.ok(names.includes("Singapore"));
  assert.ok(!names.includes("Malaysia") && !names.includes("Indonesia"));
  const singapore = targets.find(({ id }) => borders[id].name === "Singapore")!;
  assert.ok(Math.abs(singapore.center.length() - 1) < 1e-9);
});

test("dispersed small islands have independent targets and Vatican has an Italian host pixel", () => {
  const targets = smallCountryTargets(borders);
  const islands = targets.filter(
    (t) => borders[t.id].name === "Marshall Islands",
  );
  assert.equal(islands.length, 5);
  assert.ok(islands[0].center.distanceTo(islands[1].center) > 0.01);
  const vatican = targets.find((t) => borders[t.id].name === "Vatican")!;
  assert.ok(vatican.span < 360 / raster.width);
  assert.equal(
    borders[
      countryId(raster.data, raster.width, raster.height, vatican.u, vatican.v)
    ].name,
    "Italy",
  );
});

test("shared pixels respect the island border and still assist tiny countries", () => {
  const countries = createCountryPicker(borders, raster);
  const camera = new PerspectiveCamera(54, 1);
  const globe = new Matrix4();
  function pick(lon: number, lat: number, last = 0) {
    const uv = new Vector2((lon + 180) / 360, (lat + 90) / 180);
    camera.position.setFromSphericalCoords(
      1.44, (1 - uv.y) * Math.PI, Math.PI / 2 + lon * Math.PI / 180,
    );
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    return borders[countries.at(uv, new Vector2(), camera, globe, 720, 720, last)]?.name;
  }
  assert.equal(at(-63.066, 18.092), at(-63.066, 18.044));
  assert.equal(pick(-63.066, 18.092), "Saint Martin");
  assert.equal(pick(-63.066, 18.044), "Sint Maarten");
  assert.equal(at(-63.04, 18.11), 0);
  assert.equal(pick(-63.04, 18.11, at(-63.066, 18.044)), "Saint Martin");
  assert.equal(pick(12.4335, 41.902), "Vatican");
  assert.equal(pick(12.85, 41.902), "Italy");
  assert.equal(at(166.93, -0.52), 0);
  assert.equal(pick(166.93, -0.52), "Nauru");
  assert.equal(pick(103.823, 1.356), "Singapore");
});

test("Singapore's locator follows the camera and fades at the documented screen sizes", () => {
  const picker = createCountryPicker(borders, raster);
  const island = smallCountryTargets(borders).find(t => borders[t.id].name === "Singapore")!;
  const camera = new PerspectiveCamera(54, 1);
  const locate = () => picker.locate(island.id, new Vector2(), camera, new Matrix4(), 720, 720);
  for (const pixels of [17, 25, 33]) {
    const depth = island.span * Math.PI / 180 * 360 * camera.projectionMatrix.elements[5] / pixels;
    camera.position.copy(island.center).multiplyScalar(1 + depth);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const mark = locate();
    if (pixels === 33) assert.equal(mark, null);
    else {
      assert.ok(mark && Math.hypot(mark.x - 360, mark.y - 360) < 1e-8);
      assert.ok(Math.abs(mark.strength - (pixels === 17 ? 1 : 0.5)) < 1e-8);
    }
  }
  camera.position.negate();
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  assert.equal(locate(), null);
});

test("each local anthem matches a country on the globe", async () => {
  const { anthems, countryLabel } = await import("../src/anthems.ts");
  const recordings = readdirSync("public/assets/anthems").filter(file => file.endsWith(".mp3"));
  assert.deepEqual([...anthems.values()].map(({ code }) => code + ".mp3").sort(), recordings.sort());
  assert.equal(countryLabel("East Timor"), "Timor-Leste");
  for (const [name, { title, code }] of anthems) {
    assert.ok(borders.some((entry: { name: string } | null) => entry?.name === name), name);
    assert.ok(title);
    assert.ok(readFileSync(`public/assets/anthems/${code}.mp3`).length > 0, name);
  }
});
