import {
  CanvasTexture,
  Group,
  LinearFilter,
  Vector3,
  Vector4,
  type Camera,
  type Matrix4,
  type Vector2,
} from "three";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";

export function countryId(
  data: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  u: number,
  v: number,
) {
  const x = Math.floor((((u % 1) + 1) % 1) * width);
  const y = Math.min(height - 1, Math.max(0, Math.floor((1 - v) * height)));
  const offset = 4 * (y * width + x);
  return data[offset] + 256 * data[offset + 1];
}
type Country = { name: string; rings: [number, number][][] };
// For compact countries, the land may cover only a fraction of a screen pixel.
export function smallCountryTargets(countries: (Country | null)[]) {
  const targets: {
    id: number;
    center: Vector3;
    u: number;
    v: number;
    span: number;
  }[] = [];
  countries.forEach((country, id) => {
    if (!country) return;
    const islands: typeof targets = [];
    for (const ring of country.rings) {
      let west = Infinity,
        east = -Infinity,
        south = Infinity,
        north = -Infinity;
      let clockwiseArea = 0;
      for (let i = 0; i < ring.length; i++) {
        const [lon, lat] = ring[i];
        west = Math.min(west, lon);
        east = Math.max(east, lon);
        north = Math.max(north, lat);
        south = Math.min(south, lat);
        // Keep assistance for countries made up entirely of small landmasses.
        if (east - west > 1.5 || north - south > 1.5) return;
        if (i) clockwiseArea += lon * ring[i - 1][1] - lat * ring[i - 1][0];
      }
      if (clockwiseArea <= 0) continue; // Interior holes in the bundled dataset.
      const longitude = (west + east) / 2,
        latitude = (south + north) / 2;
      const lon = (longitude * Math.PI) / 180,
        lat = (latitude * Math.PI) / 180;
      islands.push({
        id,
        u: (longitude + 180) / 360,
        v: (latitude + 90) / 180,
        span: Math.max(east - west, north - south),
        center: new Vector3(
          Math.cos(lat) * Math.cos(lon),
          Math.sin(lat),
          -Math.cos(lat) * Math.sin(lon),
        ),
      });
    }
    targets.push(...islands);
  });
  return targets;
}

function containsPoint(country: Country, uv: Vector2) {
  const lon = uv.x * 360 - 180, lat = uv.y * 180 - 90;
  let inside = false;
  for (const ring of country.rings) {
    for (let i = 1; i < ring.length; i++) {
      const [x1, y1] = ring[i - 1], [x2, y2] = ring[i];
      if ((y1 > lat) === (y2 > lat)) continue;
      if (lon < x1 + (lat - y1) * (x2 - x1) / (y2 - y1)) inside = !inside;
    }
  }
  return inside;
}

// Rasterize in the selected country's own bounds so subpixel countries in the
// global picking map still have a detailed silhouette. UVs face north.
function createCountryFill() {
  const canvas = document.createElement("canvas");
  const size = 1024;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const texture = new CanvasTexture(canvas);
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  const bounds = new Vector4();
  function draw(country: Country) {
    let west = Infinity,
      east = -Infinity,
      south = Infinity,
      north = -Infinity;
    for (const ring of country.rings)
      for (const [lon, lat] of ring) {
        west = Math.min(west, lon);
        east = Math.max(east, lon);
        south = Math.min(south, lat);
        north = Math.max(north, lat);
      }
    const dx = east - west,
      dy = north - south;
    ctx.clearRect(0, 0, size, size);
    if (dx > 0 && dy > 0) {
      bounds.set((west + 180) / 360, (south + 90) / 180, 360 / dx, 180 / dy);
      ctx.beginPath();
      for (const ring of country.rings) {
        ring.forEach(([lon, lat], i) => {
          const x = ((lon - west) * size) / dx,
            y = ((north - lat) * size) / dy;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
      }
      ctx.fill("evenodd");
    }
    texture.needsUpdate = true;
  }
  return { texture, bounds, draw };
}

export async function loadCountries() {
  // Bump both cache keys together whenever the country data is regenerated.
  const version = "5.1.2-1";
  const image = new Image();
  image.src = `/assets/country-ids.png?v=${version}`;
  const [countries] = await Promise.all([
    fetch(`/assets/country-borders.json?v=${version}`).then(async (response) => {
      if (!response.ok) throw Error("Country borders unavailable");
      return (await response.json()) as (Country | null)[];
    }),
    image.decode(),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(image, 0, 0);
  const picker = createCountryPicker(countries, ctx.getImageData(0, 0, image.width, image.height));
  const fill = createCountryFill();
  const group = new Group();
  const edge = new LineMaterial({
    color: 0x162a33,
    linewidth: 3.7,
    transparent: true,
    depthWrite: false,
  });
  const stroke = new LineMaterial({
    color: 0xc5fff1,
    linewidth: 1.45,
    transparent: true,
    depthWrite: false,
  });
  const outer = new LineSegments2(new LineSegmentsGeometry(), edge);
  const inner = new LineSegments2(outer.geometry, stroke);
  outer.renderOrder = 2;
  inner.renderOrder = 3;
  group.add(outer, inner);
  group.visible = false;
  let last = 0;
  function select(id: number, strength = 0) {
    // Keep the interior of tiny islands visible when their locator is showing.
    stroke.linewidth = 1.45 - 0.45 * strength;
    edge.linewidth = 3.7 - 2.1 * strength;
    stroke.opacity = 1 - 0.35 * strength;
    edge.opacity = 1 - 0.7 * strength;
    const country = countries[id];
    if (id !== last) {
      last = id;
      group.visible = !!country;
      if (country) {
        fill.draw(country);
        const points: number[] = [];
        const p = new Vector3();
        for (const ring of country.rings) {
          for (let i = 1; i < ring.length; i++) {
            const [lon, lat] = ring[i - 1],
              [endLon, endLat] = ring[i];
            if (Math.abs(endLon - lon) > 180) continue;
            const steps = Math.max(
              1,
              Math.ceil(
                Math.max(Math.abs(endLon - lon), Math.abs(endLat - lat)) / 2,
              ),
            );
            for (let j = 0; j < steps; j++)
              for (const t of [j / steps, (j + 1) / steps]) {
                const a = ((lon + (endLon - lon) * t) * Math.PI) / 180,
                  b = ((lat + (endLat - lat) * t) * Math.PI) / 180;
                p.set(
                  Math.cos(b) * Math.cos(a),
                  Math.sin(b),
                  -Math.cos(b) * Math.sin(a),
                ).multiplyScalar(1.001);
                points.push(p.x, p.y, p.z);
              }
          }
        }
        outer.geometry.dispose();
        outer.geometry = inner.geometry =
          new LineSegmentsGeometry().setPositions(points);
      }
    }
    return country?.name ?? "";
  }
  return { group, select, ...picker, fill, records: countries };
}

export function createCountryPicker(
  countries: (Country | null)[],
  raster: { data: Uint8Array | Uint8ClampedArray; width: number; height: number },
) {
  const targets = smallCountryTargets(countries);
  const byCountry = new Map<number, typeof targets>();
  const byHost = new Map<number, typeof targets>();
  for (const target of targets) {
    const islands = byCountry.get(target.id) ?? [];
    islands.push(target);
    byCountry.set(target.id, islands);
    const host = countryId(raster.data, raster.width, raster.height, target.u, target.v);
    if (host && host !== target.id) {
      const hosted = byHost.get(host) ?? [];
      hosted.push(target);
      byHost.set(host, hosted);
    }
  }
  const projected = new Vector3();
  const cameraWorld = new Vector3();
  function projectVisible(center: Vector3, camera: Camera, globe: Matrix4) {
    projected.copy(center).applyMatrix4(globe);
    // Earth is a unit sphere at the origin, so its surface point is its normal.
    if (projected.dot(cameraWorld) <= 1) return 0;
    const depth = -projected.applyMatrix4(camera.matrixWorldInverse).z;
    projected.applyMatrix4(camera.projectionMatrix);
    return Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1 ? depth : 0;
  }
  function at(
    uv: Vector2,
    pointer: Vector2,
    camera: Camera,
    globe: Matrix4,
    width: number,
    height: number,
    last = 0,
  ) {
    const direct = countryId(raster.data, raster.width, raster.height, uv.x, uv.y);
    const candidates = direct ? byHost.get(direct) : targets;
    if (!candidates) return direct;

    // Give a near miss over water more room than one over neighboring land.
    let closest = direct;
    let bestDistance = Infinity;
    const radius = direct ? 6 : 16;
    cameraWorld.setFromMatrixPosition(camera.matrixWorld);
    for (const target of candidates) {
      // A shared pixel can cover both sides of a border, as on Saint Martin.
      if (direct && target.span >= 360 / raster.width) {
        if (containsPoint(countries[target.id]!, uv)) return target.id;
        continue;
      }
      if (!projectVisible(target.center, camera, globe)) continue;
      const dx = ((projected.x - pointer.x) * width) / 2;
      const dy = ((projected.y - pointer.y) * height) / 2;
      // Two extra pixels for the active outline reduce flicker during drift.
      const distance = Math.hypot(dx, dy) - (target.id === last ? 2 : 0);
      if (distance > radius) continue;
      // A coarse water pixel can contain land on the other side of a border.
      if (!direct && containsPoint(countries[target.id]!, uv)) return target.id;
      if (distance < bestDistance) {
        closest = target.id;
        bestDistance = distance;
      }
    }
    return closest;
  }
  // The locator follows the selected island on the globe, including near misses
  // where the pointer and the island are at different screen positions.
  function locate(
    id: number,
    pointer: Vector2,
    camera: Camera,
    globe: Matrix4,
    width: number,
    height: number,
  ) {
    const islands = byCountry.get(id);
    if (!islands) return null;
    cameraWorld.setFromMatrixPosition(camera.matrixWorld);
    let closest = Infinity;
    let strength = 0;
    let x = 0,
      y = 0;
    for (const island of islands) {
      const depth = projectVisible(island.center, camera, globe);
      if (!depth) continue;
      const dx = ((projected.x - pointer.x) * width) / 2;
      const dy = ((projected.y - pointer.y) * height) / 2;
      const distance = dx * dx + dy * dy;
      if (distance >= closest) continue;
      closest = distance;
      x = ((projected.x + 1) * width) / 2;
      y = ((1 - projected.y) * height) / 2;
      const pixelsPerUnit = (height * camera.projectionMatrix.elements[5]) / (2 * depth);
      const spanPx = ((island.span * Math.PI) / 180) * pixelsPerUnit;
      strength = Math.min(1, Math.max(0, (32 - spanPx) / 14));
    }
    return strength > 0 ? { x, y, strength } : null;
  }
  return { at, locate };
}
