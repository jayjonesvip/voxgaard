import * as T from "three";
import { scatter } from "./terrain.js";
const { sin, cos, floor, abs, PI } = Math;
const { smoothstep } = T.MathUtils;
// Sky, horizon and direct light sampled from the existing 24-hour clock.
// The first and last samples match, including at midnight on a saved game.
const stops = [
  [0, 0x08142e, 0x334967, 0xa5bcf2],
  [4.4, 0x101e3e, 0x455578, 0x9ebce6],
  [5.45, 0x343f77, 0xb17480, 0xd6a0a2],
  [6.12, 0x6876ae, 0xffb077, 0xff9252],
  [7.25, 0x4a8bba, 0xf6ca96, 0xffc286],
  [9, 0x297bb3, 0xb2d4df, 0xffe3bc],
  [12.7, 0x186ba9, 0xa5cfdf, 0xfff0d6],
  [15.45, 0x297ab3, 0xc1d3d5, 0xffdeae],
  [17.1, 0x586ba6, 0xffbf81, 0xffac63],
  [17.96, 0x574888, 0xff8353, 0xff884c],
  [18.54, 0x343670, 0xbf6374, 0xcc90a3],
  [19.36, 0x172657, 0x635e91, 0x99b9f8],
  [20.92, 0x0a1739, 0x385679, 0x96b4f0],
  [24, 0x08142e, 0x334967, 0xa5bcf2],
].map(([hour, ...colors]) => [hour, ...colors.map((c) => new T.Color(c))]);
export function weather(uniforms, t, h, lamp) {
  let k = 1;
  while (k < stops.length - 1 && h > stops[k][0]) k++;
  const a = stops[k - 1],
    b = stops[k],
    blend = smoothstep(h, a[0], b[0]);
  const sky = uniforms.zenith.value,
    fog = uniforms.horizon.value;
  sky.copy(a[1]).lerp(b[1], blend);
  fog.copy(a[2]).lerp(b[2], blend);
  lamp.copy(a[3]).lerp(b[3], blend);
  const angle = ((h - 6) * PI) / 12,
    alt = sin(angle);
  const daylight = smoothstep(alt, -0.22, 0.25),
    warm = Math.exp(-abs(alt) * 3.9);
  const sun = uniforms.solar.value,
    dir = uniforms.sunDir.value;
  sun.set(cos(angle), alt * 0.87, -alt * 0.48).normalize();
  // Rotate the shadow light through the northern horizon at twilight.
  // The visible sun and moon stay on their own uninterrupted paths.
  const turn = (1 - smoothstep(alt, -0.18, 0.18)) * PI;
  dir
    .set(
      sun.x * cos(turn) + sun.z * sin(turn),
      0.117 + 0.88 * abs(sun.y),
      sun.z * cos(turn) - sun.x * sin(turn),
    )
    .normalize();
  uniforms.daylight.value = daylight;
  uniforms.clockTime.value = t;
  uniforms.morning.value =
    smoothstep(h, 4.72, 6.14) * (1 - smoothstep(h, 6.95, 9.6));
  // XY is the local breeze vector. ZW is smooth displacement for drifting layers.
  uniforms.wind.value.set(
    0.82 + 0.25 * sin(t * 0.71) + 0.16 * cos(t * 0.32),
    0.25 + 0.35 * sin(t * 0.218),
    t * 0.4 - 0.39 * cos(t * 0.71) + 0.24 * sin(t * 0.32),
    t * 0.133 - 1.21 * cos(t * 0.218),
  );
  return { daylight, warm, alt, dir };
}

// Reuse one small pool. Falling leaves stay anchored to nearby actual trees.
// Smoke, pollen and leaves follow the same gusts as the crowns.
export function litter(scene, grove, ground) {
  const bins = new Map();
  for (const tree of grove) {
    if (tree.cold || tree.broken) continue;
    const id = floor(tree.x / 12) + 100 * floor(tree.z / 12);
    if (!bins.has(id)) bins.set(id, []);
    bins.get(id).push(tree);
  }
  const pool = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshLambertMaterial({ side: T.DoubleSide }),
    52,
  );
  pool.frustumCulled = false;
  pool.instanceMatrix.setUsage(T.DynamicDrawUsage);
  pool.setColorAt(0, new T.Color());
  pool.instanceColor.setUsage(T.DynamicDrawUsage);
  scene.add(pool);
  const obj = new T.Object3D(),
    color = new T.Color();
  return function animate(t, wind, x, z, level) {
    const limit = [12, 26, 40, 52][level];
    let count = 0;
    const u = floor(x / 12),
      v = floor(z / 12);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const nearby = bins.get(u + j + 100 * (v + i));
        if (!nearby) continue;
        for (const tree of nearby) {
          const dx = x - tree.x,
            dz = z - tree.z;
          const r2 = dx * dx + dz * dz;
          if (r2 > 144 || count >= limit) continue;
          const n = tree.birch ? 2 : 1;
          for (let m = 0; m < n && count < limit; m++) {
            const phase = tree.seed * 84.13 + m * 4.27;
            const cycle = (t * (0.108 + 0.037 * tree.seed) + phase) % 1;
            const f = cycle * (tree.birch ? 1.41 : 2.3);
            if (f > 1) continue;
            const a = phase + f * 11;
            const px =
              tree.x + sin(phase) * 0.82 + wind.x * f * 1.56 + 0.37 * sin(a);
            const pz =
              tree.z +
              cos(phase) * 0.87 +
              wind.y * f * 1.57 +
              0.39 * cos(a * 0.81);
            const y = tree.y + tree.height + 0.24,
              base = ground(px, pz);
            if (base < 0 || base > y - 0.4) continue;
            const scale =
              (tree.birch ? 0.116 : 0.087) *
              smoothstep(f, 0, 0.12) *
              (1 - smoothstep(f, 0.87, 1)) *
              (1 - smoothstep(r2, 72, 144));
            obj.position.set(
              px,
              y + (base - y) * f + 0.145 * sin(a * 1.63),
              pz,
            );
            obj.rotation.set(a * 0.93, a * 0.5, 0.84 * sin(a));
            obj.scale.set(scale, 0.17 * scale, scale * 0.68);
            obj.updateMatrix();
            pool.setMatrixAt(count, obj.matrix);
            pool.setColorAt(
              count++,
              color.setHex(tree.birch ? (m ? 0xe0a33b : 0xbaa642) : tree.color),
            );
          }
        }
      }
    pool.count = count;
    if (count) {
      pool.instanceMatrix.needsUpdate = true;
      pool.instanceColor.needsUpdate = true;
    }
  };
}

// Reuse the seeded cloud clusters, divided by height and lifted above the pass.
export function cloudBanks(clusters, mesh, scene) {
  const groups = [[], []];
  for (const [i, b] of clusters.entries()) {
    const layer = floor(i / 6) % 2;
    b[0] = b[0] * 1.44 - 32;
    b[1] = 35 + (b[1] - 16) * 0.62 + layer * 13;
    b[2] = b[2] * 1.52 - 15;
    const n = scatter(floor(i / 6), 9),
      k = i % 6;
    // Break up the straight banks into overlapping shelves and sunlit tops.
    b[0] += 5 * sin(k * 1.8 + n * 4);
    b[2] += 4.5 * cos(k * 0.95 + n * 6);
    b[1] += k === 2 || k === 4 ? 1.35 + n : 0;
    b[3] *= (layer ? 1.36 : 1) * (0.55 + n * 0.74);
    b[5] *= layer ? 1.24 : 1;
    b[4] *= 0.7 + 0.36 * n;
    b[9] = 0.74 + 0.29 * (k === 2 || k === 4 ? 1 : n * 0.56);
    groups[layer].push(b);
  }
  // These banks never cast shadows. Shade per vertex and wrap at a
  // distance where each shelf has completely faded into the sky.
  return groups.map((set, i) => {
    const material = new T.ShaderMaterial({
      uniforms: {
        offset: { value: new T.Vector2() },
        direction: { value: new T.Vector3() },
        base: { value: new T.Color() },
        light: { value: new T.Color() },
      },
      transparent: true,
      depthWrite: true,
      vertexShader: `
      uniform vec3 direction,base,light;
      uniform vec2 offset;
      varying vec4 cloud;
      void main(){
        vec3 center=instanceMatrix[3].xyz;
        vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
        vec2 delta=mod(center.xz+offset-cameraPosition.xz+160.,320.)-160.;
        p.xz+=delta+cameraPosition.xz-center.xz;
        float bright=.32+.46*max(0.,dot(normal,direction))+.47*position.y;
        vec3 c=(base+light*bright)*instanceColor;
        cloud=vec4(c,1.-smoothstep(92.,148.,length(delta)));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `varying vec4 cloud;void main(){if(cloud.a<.001)discard;gl_FragColor=cloud;}`,
    });
    const m = mesh(set, scene, false, material);
    m.frustumCulled = false;
    m.renderOrder = -2 + i;
    return m;
  });
}

export function driftClouds(clouds, wind, horizon, daylight, warm, dir, lamp) {
  for (let i = 0; i < clouds.length; i++) {
    const u = clouds[i].material.uniforms,
      speed = i ? 0.4 : 0.72;
    u.offset.value.set(speed * wind.z, speed * wind.w);
    u.direction.value.copy(dir);
    u.base.value
      .copy(horizon)
      .multiplyScalar(0.56 + 0.23 * warm + 0.13 * daylight);
    u.light.value
      .copy(lamp)
      .multiplyScalar(0.044 + daylight * 0.81 + warm * 0.26);
  }
}
