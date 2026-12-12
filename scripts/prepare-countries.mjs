// Regenerate both assets from the same Natural Earth release. Pixel centers
// use the even–odd fill rule so inland holes and shared borders match.
import { readFileSync, writeFileSync } from "node:fs";
import { PNG } from "pngjs";

const features = JSON.parse(readFileSync(process.argv[2], "utf8")).features;
features.sort((a, b) =>
  a.properties.ADM0_A3.localeCompare(b.properties.ADM0_A3, "en"),
);
const width = 4096,
  height = width / 2;
const png = new PNG({ width, height });
for (let i = 3; i < png.data.length; i += 4) png.data[i] = 255;
const borders = [null];
for (const { properties, geometry } of features) {
  const id = borders.length;
  const rings = [];
  const polygons =
    geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  for (const polygon of polygons) {
    const rows = new Map();
    for (const ring of polygon) {
      rings.push(
        ring.map(([x, y]) => [
          Math.round(x * 1000) / 1000,
          Math.round(y * 1000) / 1000,
        ]),
      );
      for (let i = 1; i < ring.length; i++) {
        const [a, b] = ring[i - 1],
          [c, d] = ring[i];
        const x = ((a + 180) * width) / 360,
          y = ((90 - b) * height) / 180;
        const dx = ((c - a) * width) / 360,
          dy = ((b - d) * height) / 180;
        for (
          let row = Math.max(0, Math.ceil(Math.min(y, y + dy) - 0.5));
          row < Math.min(height, Math.max(y, y + dy) - 0.5);
          row++
        ) {
          if (!rows.has(row)) rows.set(row, []);
          rows.get(row).push(x + ((row + 0.5 - y) * dx) / dy);
        }
      }
    }
    for (const [row, xs] of rows) {
      xs.sort((a, b) => a - b);
      for (let i = 0; i < xs.length; i += 2) {
        for (
          let x = Math.max(0, Math.ceil(xs[i] - 0.5));
          x < Math.min(width, xs[i + 1] - 0.5);
          x++
        ) {
          const offset = 4 * (row * width + x);
          png.data[offset] = id & 255;
          png.data[offset + 1] = id >> 8;
        }
      }
    }
  }
  borders.push({ name: properties.ADMIN, rings });
}
writeFileSync("public/assets/country-ids.png", PNG.sync.write(png));
writeFileSync("public/assets/country-borders.json", JSON.stringify(borders));
