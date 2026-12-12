import { MathUtils, PerspectiveCamera, Vector3, type Group, type Object3D, type Quaternion } from "three";

// Radii, initial phases and speeds are illustrative. Tilt the common
// orbital plane toward the camera so the sky has both depth and height.
const orbitalPlaneTilt = -Math.atan2(0.84, 0.543);
// Both the equator and the orbital plane are inclined about the scene's X axis.
export const restingEarthTilt = orbitalPlaneTilt + (23.44 * Math.PI) / 180;

// Fixed mean lunar elements. Both tilts use the ecliptic as their reference.
const lunarOrbitTilt = orbitalPlaneTilt + (5.145 * Math.PI) / 180;
export const lunarPoleTilt = orbitalPlaneTilt - (1.54 * Math.PI) / 180;
export const lunarPeriod = (2 * Math.PI / 0.038) * (27.322 / 365.256);
export function lunarMeanAngle(time: number) {
  return (52 * Math.PI) / 180 - (2 * Math.PI * time) / lunarPeriod;
}

const paths = {
  Mercury: [0.42, 1.9, 0.096],
  Venus: [0.72, -1, 0.073],
  Earth: [1, -0.48, 0.038],
  Mars: [1.52, 1.44, 0.03],
  Jupiter: [5.2, 0.27, 0.013],
  Saturn: [9.6, -0.58, 0.009],
  Uranus: [19, 2.96, 0.006],
  Neptune: [30, -2.5, 0.004],
} as const;
export type Body = keyof typeof paths | "Moon" | "Sun";

function heliocentric(body: keyof typeof paths, time: number, out: Vector3) {
  const [radius, phase, speed] = paths[body];
  // Advance prograde about the orbital north normal.
  const a = phase - time * speed;
  return out.set(
    radius * Math.cos(a),
    -radius * Math.sin(a) * Math.sin(orbitalPlaneTilt),
    radius * Math.sin(a) * Math.cos(orbitalPlaneTilt),
  );
}
const origin = new Vector3();
export function positionAt(body: Body, time: number, out = new Vector3()) {
  if (body === "Moon") {
    const mean = lunarMeanAngle(time);
    const eccentricity = 0.0549, semiMajor = 60.3; // Earth radii
    let anomaly = mean;
    for (let i = 0; i < 3; i++) {
      anomaly -= (anomaly - eccentricity * Math.sin(anomaly) - mean)
        / (1 - eccentricity * Math.cos(anomaly));
    }
    const inPlane = semiMajor * Math.sqrt(1 - eccentricity ** 2) * Math.sin(anomaly);
    return out.set(
      semiMajor * (Math.cos(anomaly) - eccentricity),
      -inPlane * Math.sin(lunarOrbitTilt),
      inPlane * Math.cos(lunarOrbitTilt),
    );
  }
  heliocentric("Earth", time, origin);
  if (body === "Sun") out.set(0, 0, 0);
  else heliocentric(body, time, out);
  return out.sub(origin);
}

export function createSatelliteCamera() {
  const camera = new PerspectiveCamera(54, 1, 0.01, 90);
  camera.position.z = 1.44;
  camera.rotation.set(0.56, 0, -0.045);
  return camera;
}

export function zoomSatellite(camera: PerspectiveCamera, pixels: number) {
  const altitude = Math.max(0.14, Math.min(3, (camera.position.z - 1) * Math.exp(pixels * 0.0015)));
  camera.position.z = 1 + altitude;
  // Follow the apparent horizon as the globe grows or shrinks.
  camera.rotation.x = 0.56 + Math.asin(1 / camera.position.z) - Math.asin(1 / 1.44);
  camera.updateMatrixWorld();
}

// Keep geographic north at a constant bearing in the drifting camera.
const polarAxis = new Vector3(0, Math.cos(restingEarthTilt), Math.sin(restingEarthTilt));

export class SatelliteDrift {
  private speed = 1;
  private seconds = 0;

  advance(dt: number, held: boolean, hovering: boolean) {
    if (held) {
      this.speed = 0;
    } else {
      this.speed = MathUtils.damp(this.speed, hovering ? 0.2 : 1, 3, dt);
      this.seconds += dt * this.speed;
    }
    return this.seconds;
  }
}

// The equator is a quarter turn from the tilt that puts the North Pole at the focus.
export function equatorTilt(northPoleTilt: number) {
  return northPoleTilt - Math.PI / 2;
}

export function orientEarth(mesh: Object3D, resting: Quaternion, longitude: number, tiltAxis: Vector3, tilt: number) {
  mesh.quaternion.copy(resting);
  mesh.rotateY(longitude);
  mesh.rotateOnWorldAxis(tiltAxis, tilt);
}

// Orbit above a unit-radius Earth. Pitch away from nadir to keep the
// horizon in the upper quarter of the picture through the whole pass.
export function placeSatellite(rig: Group, seconds: number) {
  rig.quaternion.setFromAxisAngle(polarAxis, seconds * 0.01);
}
