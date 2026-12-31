import * as T from "three";
import { scatter } from "./terrain.js";
const { sin, cos, floor, abs, PI } = Math;
const { smoothstep } = T.MathUtils;
// Sky, horizon and direct light sampled from the existing 24-hour clock.
// The first and last samples match, including at midnight on a saved game.
const stops = [
  [0, 0x091531, 0x416182, 0xa9c6ee],
  [4.4, 0x101e3e, 0x455578, 0x9ebce6],
  [5.45, 0x343f77, 0xb17480, 0xd6a0a2],
  [6.12, 0x6876ae, 0xffb077, 0xff9252],
  [7.25, 0x4a8bba, 0xf6ca96, 0xffc286],
  [9, 0x1c6096, 0xa8dbdf, 0xffdfad],
  [12.7, 0x11558f, 0x91d5df, 0xffefcf],
  [15.45, 0x23598b, 0xb3d8e0, 0xffdfae],
  [17.1, 0x465f91, 0xffbe84, 0xffad60],
  [17.96, 0x43497d, 0xff915a, 0xff914d],
  [18.54, 0x303c6d, 0xbe7963, 0xb3a2bc],
  [19.36, 0x172657, 0x635e91, 0x99b9f8],
  [20.92, 0x0a1739, 0x385679, 0x96b4f0],
  [24, 0x091531, 0x416182, 0xa9c6ee],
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
  // Build each cloud around a broad shaded shelf. The brighter stepped
  // lobes share its drift, so the silhouette stays intact as the wind turns.
  for (let i = 0; i < clusters.length; i += 6) {
    const [x, y, z] = clusters[i];
    const id = i / 6, layer = id % 2, seed = scatter(id, 9);
    const size = (0.76 + seed * 0.64) * (layer ? 0.76 : 1);
    const height = 23 + (y - 16) * 0.81 + layer * 15;
    const cx = x * 1.68 - 25, cz = z * 1.73 - 3;
    const flip = scatter(id, 4) > 0.5 ? -1 : 1;
    const lift = size * (layer ? 0.48 : 0.84 + scatter(id, 7) * 0.76);
    const add = (dx, dy, dz, w, h, d, shade) => groups[layer].push([
      cx + dx * size * flip, height + dy * lift, cz + dz * size,
      w * size, h * lift, d * size, 0xfffbf1, 0, 0, shade,
    ]);
    add(0, 0, 0, 20 + seed * 6, 1.57, 8, 0.83);
    add(1, 1.3, -0.8, 13.4, 2.9, 10.24, 0.91);
    add(-5, 1.96, 1.56, 8.19, 3.7, 7.7, 0.98);
    if (seed > 0.3) {
      add(2, 3.63, -0.28, 9.54, 4.13, 8.2, 1.03);
      add(3.8, 5.47, -0.84, 5.9, 1.4 + seed * 3, 6.53, 1.11);
      add(7, 2.55, 1.79, 5.27, 3.84, 6.1, 1.01);
    }
    add(10, 0.76, 0.88, 9.61, 2.4, 5.68, 0.94);
    if (seed > 0.54) add(-13, -0.21, 2, 6.7, 1.02, 3.88, 0.88);
    if (layer) add(19, -0.25, 3, 8.3, 0.94, 4.6, 0.86);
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
        float lit=max(0.,dot(normal,direction));
        float bright=.35+.64*lit+.41*position.y+.16*normal.y;
        float rim=pow(max(0.,dot(normalize(p-cameraPosition),direction)),6.);
        vec3 c=(base*(vec3(.76,.9,1.04)+.14*normal.y)+light*(bright+.58*rim))*instanceColor;
        float fade=1.-smoothstep(84.,146.,length(delta));
        cloud=vec4(mix(base,c,fade),smoothstep(0.,.34,fade));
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
      .multiplyScalar(0.52 + 0.2 * warm + 0.16 * daylight);
    u.light.value
      .copy(lamp)
      .multiplyScalar(0.039 + daylight * 1.24 + warm * 0.42);
  }
}
