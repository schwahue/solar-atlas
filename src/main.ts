import { anthems, countryLabel, createAnthemPlayer } from "./anthems";
import * as T from "three";
import { createEarth, createEarthPicker } from "./earth";
import { loadCountries } from "./countries";
import { GlobeControls } from "./controls";
import { createSatelliteCamera, zoomSatellite, lunarMeanAngle, lunarPoleTilt, positionAt, SatelliteDrift, orientEarth, placeSatellite, type Body } from "./orbits";

const canvas = document.querySelector("canvas")!;
const tooltip = document.querySelector<HTMLElement>("#country")!;
const locator = document.querySelector<HTMLElement>("#country-locator")!;
const message = document.querySelector<HTMLElement>("#error")!;
const hint = document.querySelector<HTMLElement>("#hint")!;

const player = createAnthemPlayer();
const touch = matchMedia("(hover: none)").matches;
const exploreHint = touch ? "Drag to rotate · Tap a country for an available anthem" : hint.textContent;
hint.textContent = exploreHint;

async function start() {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setClearColor(0x050812);
  const scene = new T.Scene();
  const rig = new T.Group();
  const camera = createSatelliteCamera();
  rig.add(camera);
  scene.add(rig);
  const earth = await createEarth();
  const pickEarth = createEarthPicker(earth.mesh);
  scene.add(earth.mesh);
  let countries: Awaited<ReturnType<typeof loadCountries>> | undefined;
  loadCountries()
    .then((result) => {
      countries = result;
      earth.mesh.add(result.group);
      earth.mesh.material.uniforms.fillMask.value = result.fill.texture;
      earth.mesh.material.uniforms.fillBounds.value = result.fill.bounds;
    })
    .catch(() => {
      hint.textContent = touch ? "Drag to rotate · Country outlines unavailable"
        : "Drag to rotate · Scroll to zoom · Country outlines unavailable";
    });

  const moonTexture = new T.TextureLoader().load("/assets/moon.jpg");
  moonTexture.colorSpace = T.SRGBColorSpace;
  const moon = new T.Mesh(
    new T.SphereGeometry(0.273, 24, 16),
    new T.MeshLambertMaterial({ map: moonTexture }),
  );
  const sunlight = new T.DirectionalLight(0xfff0dc, 2);
  scene.add(moon, sunlight, new T.AmbientLight(0xaebed4, 0.26));

  const planets = [
    "Mercury",
    "Venus",
    "Mars",
    "Jupiter",
    "Saturn",
    "Uranus",
    "Neptune",
  ] as const satisfies readonly Body[];
  const skyGeometry = new T.BufferGeometry();
  const planetPositions = new T.Float32BufferAttribute(
    new Float32Array(planets.length * 3),
    3,
  );
  skyGeometry.setAttribute("position", planetPositions);
  const planetPoints = new T.Points(
    skyGeometry,
    new T.PointsMaterial({
      color: 0xcad4dd,
      size: 1.7,
      sizeAttenuation: false,
    }),
  );
  planetPoints.frustumCulled = false;
  scene.add(planetPoints);

  const stars = new Float32Array(3200 * 3);
  let seed = 314159;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < stars.length; i += 3) {
    const y = random() * 2 - 1;
    const angle = random() * 2 * Math.PI;
    const ring = Math.sqrt(1 - y * y);
    stars[i] = 65 * ring * Math.cos(angle);
    stars[i + 1] = 65 * y;
    stars[i + 2] = 65 * ring * Math.sin(angle);
  }
  const field = new T.BufferGeometry();
  field.setAttribute("position", new T.BufferAttribute(stars, 3));
  scene.add(
    new T.Points(
      field,
      new T.PointsMaterial({
        color: 0x99aec8,
        size: 1.1,
        sizeAttenuation: false,
      }),
    ),
  );

  let width = 0,
    height = 0;
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(width, height, false);
  }
  resize();
  window.addEventListener("resize", resize);
  const cursor = new T.Vector2(),
    pointer = new T.Vector2(),
    ray = new T.Raycaster();
  let input = canvas.matches(":focus-visible") ? "keyboard" : "";
  function remember(e: MouseEvent) {
    cursor.set(e.clientX, e.clientY);
    input = e instanceof PointerEvent ? e.pointerType || "mouse" : "mouse";
  }
  canvas.addEventListener("wheel", (event) => {
    if (!event.deltaY || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    remember(event);
    const mode = event.deltaMode;
    let pixels = event.deltaY;
    if (mode === WheelEvent.DOM_DELTA_LINE) pixels *= 16;
    if (mode === WheelEvent.DOM_DELTA_PAGE) pixels *= height;
    zoomSatellite(camera, pixels);
  }, { passive: false });
  function surfaceHit() {
    if (input === "keyboard") {
      pointer.copy(focusPoint);
      cursor.set(width / 2, (1 - focusPoint.y) * height / 2);
    } else {
      // The viewport can resize while the cursor stays still.
      pointer.set((cursor.x / width) * 2 - 1, 1 - (cursor.y / height) * 2);
      if (Math.abs(pointer.x) > 1 || Math.abs(pointer.y) > 1) return;
    }
    ray.setFromCamera(pointer, camera);
    return pickEarth(ray);
  }
  const restingRotation = earth.mesh.quaternion.clone();
  const restingNorth = new T.Vector3(0, 1, 0).applyQuaternion(restingRotation);
  const tiltAxis = new T.Vector3(1, 0, 0);
  const focus = new T.Vector3();
  const focusPoint = new T.Vector2(0, -0.4);
  const surface = new T.Sphere(new T.Vector3(), 1);
  const controls = new GlobeControls();
  const drift = new SatelliteDrift();
  let hovering = false;
  let selectedId = 0;
  let tappedId = 0;
  function countryAt(hit: T.Intersection | undefined) {
    return countries && hit?.uv
      ? countries.at(hit.uv, pointer, camera, earth.mesh.matrixWorld, width, height, selectedId) : 0;
  }
  function openAnthem(id: number) {
    const country = countries?.records[id];
    if (!country) return;
    selectedId = id;
    player.open(country.name);
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || controls.dragging) return;
    remember(e);
    tappedId = 0;
    const hit = surfaceHit();
    if (!hit) return;
    const id = countryAt(hit);
    const anthemId = anthems.has(countries?.records[id]?.name ?? "") ? id : 0;
    // Match the drag to the amount of terrain visible at the grabbed point.
    const depth = -camera.worldToLocal(hit.point.clone()).z;
    const radiansPerPixel = 2 * depth / (height * camera.projectionMatrix.elements[5]);
    controls.begin(e, radiansPerPixel, anthemId);
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!e.isPrimary) return;
    remember(e);
    controls.move(e, height);
  };
  canvas.onpointerleave = (e) => {
    if (e.isPrimary && input !== "keyboard") input = "";
  };
  function release(e: PointerEvent) {
    const id = controls.release(e);
    if (id) {
      remember(e);
      if (countryAt(surfaceHit()) === id) tappedId = id;
    }
  }
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      release;
  // Opening on pointerup lets that same release dismiss the new modal.
  canvas.onclick = () => {
    openAnthem(tappedId);
    tappedId = 0;
  };
  canvas.onfocus = () => {
    if (canvas.matches(":focus-visible")) input = "keyboard";
  };
  canvas.onblur = () => { input = ""; };
  canvas.onkeydown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || controls.dragging) return;
    if (e.key === "Escape") {
      input = "";
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!e.repeat && input) openAnthem(selectedId);
      return;
    }
    const dx = Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
    const dy = Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp");
    const zoom = Number(e.key === "-") - Number(e.key === "+" || e.key === "=");
    if (!dx && !dy && !zoom) return;
    e.preventDefault();
    input = "keyboard";
    if (zoom) zoomSatellite(camera, zoom * 100);
    else controls.nudge(dx, dy, e.shiftKey);
  };
  let elapsed = 0,
    previous = 0,
    request = 0;
  const direction = new T.Vector3();
  const north = new T.Vector3(0, 1, 0);
  function frame(now: number) {
    const dt = previous ? (now - previous) / 1000 : 0;
    previous = now;
    elapsed += dt;
    const exploring = !player.dialog.open;
    const keyboard = exploring && input === "keyboard";
    const held = controls.dragging || keyboard || !exploring;
    const orbitTime = drift.advance(dt, held, hovering);
    // Pull either pole toward a point on the visible terrain, even at close zoom.
    placeSatellite(rig, orbitTime);
    rig.updateMatrixWorld();
    ray.setFromCamera(focusPoint, camera);
    if (ray.ray.intersectSphere(surface, focus)) {
      controls.northPoleTilt = restingNorth.angleTo(focus);
      tiltAxis.crossVectors(restingNorth, focus).normalize();
    }
    controls.advance(dt, held);
    orientEarth(earth.mesh, restingRotation, controls.longitude, tiltAxis, controls.tilt);
    const skyTime = elapsed * 0.025;
    // Start the pass alongside the terminator, with sunlight grazing the horizon.
    positionAt("Sun", skyTime, earth.sun).applyAxisAngle(north, -0.46).normalize();
    sunlight.position.copy(earth.sun);
    positionAt("Moon", skyTime, moon.position);
    moon.rotation.set(lunarPoleTilt, Math.PI - lunarMeanAngle(skyTime), 0);
    planets.forEach((body, index) => {
      positionAt(body, skyTime, direction).setLength(55);
      planetPositions.setXYZ(index, direction.x, direction.y, direction.z);
    });
    planetPositions.needsUpdate = true;
    scene.updateMatrixWorld();
    const hit = input && exploring ? surfaceHit() : undefined;
    if (exploring) selectedId = countryAt(hit);
    hovering = exploring && Boolean(selectedId) && input !== "touch";
    const mark = countries?.locate(exploring ? selectedId : 0, pointer, camera, earth.mesh.matrixWorld, width, height);
    const name = countries?.select(selectedId, mark?.strength) ?? "";
    earth.mesh.material.uniforms.fillOpacity.value = selectedId ? 0.25 + 0.35 * (mark?.strength ?? 0) : 0;
    const target = keyboard ? cursor : mark;
    locator.hidden = !target;
    if (target) {
      locator.style.left = target.x + "px";
      locator.style.top = target.y + "px";
      locator.style.opacity = String(keyboard ? 1 : mark?.strength);
    }
    const help = keyboard ? "Arrows to rotate · Hold Shift for small steps · + / − to zoom" : exploreHint;
    if (countries && hint.textContent !== help) hint.textContent = help;
    tooltip.hidden = !name || !exploring;
    if (!tooltip.hidden) {
      const displayName = countryLabel(name);
      const action = keyboard ? " · Enter for anthem" : " · Open anthem";
      const label = anthems.has(name) && input !== "touch" ? displayName + action : displayName;
      if (tooltip.textContent !== label) tooltip.textContent = label;
      tooltip.style.left = Math.max(4, Math.min(width - tooltip.offsetWidth - 6, cursor.x + 14)) + "px";
      tooltip.style.top = Math.min(height - 32, cursor.y + 14) + "px";
    }
    canvas.style.cursor =
      controls.dragging ? "grabbing" : anthems.has(name) ? "pointer" : hit ? "grab" : "default";
    renderer.render(scene, camera);
    request = requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(request);
    previous = 0;
    if (!document.hidden) request = requestAnimationFrame(frame);
  });
  request = requestAnimationFrame(frame);
}
start().catch((error) => {
  console.error(error);
  hint.hidden = true;
  message.textContent = error instanceof DOMException && error.name === "NetworkError"
    ? error.message
    : "The globe could not start. Check graphics acceleration and reload.";
});
