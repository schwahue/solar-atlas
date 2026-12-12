import {
  type Intersection,
  Mesh,
  type Raycaster,
  Sphere,
  type Texture,
  Vector4,
  ShaderMaterial,
  SphereGeometry,
  TextureLoader,
  Vector3,
} from "three";

import { restingEarthTilt } from "./orbits.ts";

export function createEarthPicker(mesh: Mesh<SphereGeometry>) {
  const { geometry } = mesh;
  const { radius, widthSegments, heightSegments } = geometry.parameters;
  const sphere = new Sphere(new Vector3(), radius);
  const north = new Vector3(0, 1, 0);
  const point = new Vector3();
  const hits: Intersection[] = [];
  const rowSize = 6 * widthSegments;

  return (ray: Raycaster): Intersection | undefined => {
    hits.length = 0;
    // Estimate the latitude band only. The rendered triangles supply the exact UV.
    if (ray.ray.intersectSphere(sphere, point)) {
      const row = Math.floor(mesh.worldToLocal(point).angleTo(north) * heightSegments / Math.PI);
      // SphereGeometry starts with a half-row at the pole. Include both neighbors.
      const first = Math.max(0, (row - 1.5) * rowSize);
      const { start, count } = geometry.drawRange;
      geometry.setDrawRange(first, 3 * rowSize);
      try {
        ray.intersectObject(mesh, false, hits);
        if (hits.length) return hits[0];
      } finally {
        geometry.setDrawRange(start, count);
      }
    }
    // Let the full mesh resolve grazing rays and reject sky against its bounding sphere.
    return ray.intersectObject(mesh, false, hits)[0];
  };
}

export async function createEarth() {
  const loader = new TextureLoader();
  const [day, night] = await Promise.all(
    ["day", "night"].map((type) =>
      loader.loadAsync("/assets/earth-" + type + ".jpg"),
    ),
  ).catch(() => {
    throw new DOMException("Earth images could not load. Reload the page to try again.", "NetworkError");
  });
  const sun = new Vector3();
  const surface = new ShaderMaterial({
    uniforms: {
      day: { value: day },
      night: { value: night },
      sun: { value: sun },
      fillMask: { value: null as Texture | null },
      fillBounds: { value: new Vector4(0, 0, 0, 0) },
      fillOpacity: { value: 0 },
    },
    vertexShader: `
      varying vec2 coords;
      varying vec3 n;
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        coords=uv; n=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D day,night,fillMask;
      uniform vec4 fillBounds;
      uniform float fillOpacity;
      uniform vec3 sun;
      varying vec2 coords;
      varying vec3 n;
      varying vec3 world;
      void main(){
        vec3 normal=normalize(n);
        float light=dot(normal,normalize(sun));
        vec3 terrain=texture2D(day,coords).rgb;
        vec3 cities=texture2D(night,coords).rgb;
        vec3 dark=terrain*vec3(.13,.18,.27)+cities*vec3(1.,.82,.64);
        vec3 lit=terrain*(.68+.42*max(light,0.));
        vec3 color=mix(dark,lit,smoothstep(-.15,.25,light));
        float rim=pow(1.-clamp(dot(normal,normalize(cameraPosition-world)),0.,1.),4.);
        color+=vec3(.22,.51,.78)*rim*(.25+.75*smoothstep(-.6,.4,light));
        if (fillOpacity > 0.) {
          vec2 local=(coords-fillBounds.xy)*fillBounds.zw;
          if (all(greaterThanEqual(local,vec2(0.))) && all(lessThanEqual(local,vec2(1.)))) {
            float coverage=texture2D(fillMask,local).a;
            color=mix(color,vec3(.47,.99,.82),fillOpacity*coverage);
          }
        }
        gl_FragColor=vec4(color,1.);
      }`,
  });
  const mesh = new Mesh(new SphereGeometry(1, 192, 112), surface);
  mesh.rotation.order = "XYZ";
  mesh.rotation.set(restingEarthTilt, -1.92, 0);
  return { mesh, sun };
}
