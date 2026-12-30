import * as T from "three";

// One metre per texel. A channel stores the index of a fire whose light
// reaches this square. Slot zero means empty. Nothing here tracks the camera.
const reach = 4.75;
export function lightGrid(fires) {
  const left = Math.floor(Math.min(...fires.map((f) => f.x)) - reach) - 1;
  const back = Math.floor(Math.min(...fires.map((f) => f.z)) - reach) - 1;
  const width =
    Math.ceil(Math.max(...fires.map((f) => f.x)) + reach) - left + 1;
  const height =
    Math.ceil(Math.max(...fires.map((f) => f.z)) + reach) - back + 1;
  const data = new Uint8Array(width * height * 4);
  fires.forEach(({ x, z }, i) => {
    for (let u = Math.floor(x - reach); u <= x + reach; u++)
      for (let v = Math.floor(z - reach); v <= z + reach; v++) {
        const dx = Math.max(0, Math.abs(u + 0.5 - x) - 0.5),
          dz = Math.max(0, Math.abs(v + 0.5 - z) - 0.5);
        if (dx * dx + dz * dz >= reach * reach) continue;
        const start = ((v - back) * width + u - left) * 4;
        let slot = 0;
        while (slot < 4 && data[start + slot]) slot++;
        if (slot === 4)
          throw Error("More than four overlapping lights at " + u + "," + v);
        data[start + slot] = i + 1;
      }
  });
  const grid = new T.DataTexture(data, width, height);
  grid.needsUpdate = true;
  return { grid, origin: new T.Vector2(left, back) };
}

// The light direction and radius are evaluated at the actual surface. The
// empty one-texel border also covers samples outside the populated area.
export const lightShader = `
uniform sampler2D fireGrid;
uniform vec2 gridOrigin;
uniform vec4 fireSource[FIRE_COUNT];
vec3 firelight(vec3 point, vec3 n){
  ivec2 cell=ivec2(floor(point.xz-gridOrigin));
  ivec2 extent=textureSize(fireGrid,0);
  ivec4 ids=ivec4(texelFetch(fireGrid,clamp(cell,ivec2(0),extent-1),0)*255.+.5);
  float irradiance=0.;
  for(int i=0;i<4;i++){
    if(ids[i]==0)break;
    vec4 site=fireSource[ids[i]-1];
    vec3 ray=site.xyz-point;
    float r2=dot(ray,ray);
    float cosine=max(0.,dot(n,ray)*inversesqrt(r2+.001));
    float falloff=1.-smoothstep(.23,1.,r2/${reach * reach});
    irradiance+=site.w*(.034+.966*cosine)*falloff/(r2+.82);
  }
  return vec3(1.,.295,.047)*irradiance;
}
`;

// A depth-tested halo in world units lets a distant lantern read through
// the mist without drawing a flare over a wall or changing the exposure.
function halos(count) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { haze: { value: 0 } },
    vertexShader: `
      varying vec2 offset;
      varying float power;
      uniform float haze;
      void main(){
        vec4 center=modelViewMatrix*instanceMatrix[3];
        float d=-center.z*haze;
        power=instanceMatrix[2].z*exp(-d*d);
        offset=position.xy*2.;
        center.xy+=position.xy*instanceMatrix[0].x;
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader: `
      varying vec2 offset;
      varying float power;
      void main(){
        float r=length(offset);
        float falloff=max(0.,1.-r);
        gl_FragColor=vec4(vec3(1.,.248,.029),power*falloff*falloff*falloff);
      }`,
  });
  const glow = new T.InstancedMesh(new T.PlaneGeometry(), material, count);
  glow.frustumCulled = false;
  glow.instanceMatrix.setUsage(T.DynamicDrawUsage);
  glow.renderOrder = 2;
  return glow;
}

export function firelight(scene, fires, uniforms) {
  const { grid, origin } = lightGrid(fires);
  const sources = fires.map(
    ({ x, y, z, kind }) =>
      new T.Vector4(
        x,
        y +
          (kind === "hearth" || kind === "campfire"
            ? 0.5
            : kind === "brazier"
              ? 0.31
              : 0.18),
        z,
        0,
      ),
  );
  uniforms.fireGrid = { value: grid };
  uniforms.gridOrigin = { value: origin };
  uniforms.fireSource = { value: sources };

  const count = fires.reduce(
    (n, f) => n + (f.kind === "hearth" || f.kind === "campfire" ? 7 : 1),
    0,
  );
  const flames = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    count * 12,
  );
  flames.instanceMatrix.setUsage(T.DynamicDrawUsage);
  flames.frustumCulled = false;
  const glow = halos(count);
  scene.add(flames, glow);
  const { sin, cos } = Math;
  const matrix = new T.Matrix4(),
    color = new T.Color();
  let cube = 0,
    halo = 0,
    paint = true;
  // Fixed palette, moving cubes. Share two draw calls across the island.
  function voxel(x, y, z, w, h, depth, r, g, b) {
    matrix.makeScale(w, h, depth).setPosition(x, y, z);
    flames.setMatrixAt(cube, matrix);
    if (paint) flames.setColorAt(cube, color.setRGB(r, g, b));
    cube++;
  }
  function plume(x, y, z, w, h, phase, heat, gain, open) {
    const dx = sin(phase) * w * (open ? 0.28 : 0.18),
      dz = cos(phase * 0.77) * w * (open ? 0.19 : 0.14);
    voxel(x, y + h * 0.16, z, w, 0.29 * h, w, 2.2, 0.4, 0.018);
    voxel(
      x + dx * 0.28,
      y + h * 0.39,
      z + dz * 0.28,
      w * 0.8,
      h * 0.39,
      w * 0.8,
      3.25,
      0.735,
      0.019,
    );
    voxel(
      x + dx,
      y + h * 0.643,
      z + dz,
      w * 0.51,
      h * 0.25,
      w * 0.51,
      2.72,
      0.371,
      0.012,
    );
    voxel(
      x + dx * 1.7,
      y + h * 0.79,
      z + dz * 1.8,
      w * 0.28,
      h * 0.18,
      w * 0.29,
      2.22,
      0.254,
      0.005,
    );
    voxel(
      x + dx * 1.85,
      y + h * 0.905,
      z + dz * 2,
      w * 0.14,
      h * 0.12,
      w * 0.13,
      1.74,
      0.115,
      0.004,
    );
    // Bright inner tongue projects just beyond the four orange faces.
    voxel(
      x - dx * 0.19,
      y + h * 0.265,
      z,
      w * 0.51,
      h * 0.36,
      w * 1.04,
      4.8,
      2.69,
      0.57,
    );
    voxel(
      x,
      y + h * 0.26,
      z - dz * 0.19,
      w * 1.045,
      h * 0.35,
      w * 0.49,
      4.8,
      2.69,
      0.57,
    );
    for (const s of [-1, 1]) {
      const tip =
        h *
        (open
          ? 0.39 + 0.215 * sin(phase * 1.4 + s * 2)
          : 0.26 + 0.15 * sin(phase * 1.4 + s * 2));
      voxel(
        x + s * 0.47 * w,
        y + h * 0.29 + tip * 0.46,
        z + dz,
        w * 0.21,
        tip,
        w * 0.31,
        2.65,
        0.41,
        0.008,
      );
      voxel(
        x + dx,
        y + h * 0.25 + tip * 0.48,
        z + s * 0.43 * w,
        w * 0.29,
        tip,
        w * 0.214,
        2.48,
        0.345,
        0.01,
      );
    }
    const width = w * (open ? 6.2 : 7.3);
    matrix.makeScale(width, width, heat * gain).setPosition(x, y + h * 0.41, z);
    glow.setMatrixAt(halo++, matrix);
  }
  function update(t, daylight) {
    cube = halo = 0;
    for (const [i, f] of fires.entries()) {
      // The optional cottage fires are last. Repaint only on a stage change.
      if (f.lit !== undefined && f.lit !== f.wasLit) {
        paint = true;
        f.wasLit = f.lit;
      }
      if (f.lit === false) {sources[i].w=0;continue;}
      const { x, y, z, kind } = f;
      const camp = kind === "campfire",
        hearth = kind === "hearth" || camp,
        brazier = kind === "brazier",
        open = hearth || brazier;
      const phase = i * 5.367 + z * 0.73;
      const flicker = t * (9.4 + sin(phase) * 1.3) + phase;
      const heat =
        1 +
        0.092 * sin(flicker) +
        0.057 * cos(flicker * 1.67 + phase) +
        0.044 * sin(t * 4.3 + phase);
      const size = kind === "pendant" ? 0.86 : 1;
      sources[i].w =
        heat * (hearth ? 5.5 : (brazier ? 6.35 : 5.1) * (1 - 0.88 * daylight));
      const n = hearth ? 7 : 1;
      for (let k = 0; k < n; k++) {
        const wave = flicker + k * 2.33 + sin(phase + t * 2.1 + k);
        const lift = heat * (1 + sin(wave * 1.38) * (open ? 0.185 : 0.088));
        const h =
          (hearth
            ? 0.705 + 0.147 * cos(2.6 * k + phase)
            : brazier
              ? 0.78
              : 0.33 * size) * lift;
        const w = (open ? 0.34 : 0.188 * size) * (1 + 0.061 * cos(wave));
        const pz =
          z + (camp ? 0.35 * sin(k * 2.4) : hearth ? (k - 3) * 0.369 : 0);
        plume(
          camp ? x + 0.35 * cos(k * 2.4) : hearth ? x + 0.09 * sin(k * 4.9) : x,
          y,
          pz,
          w,
          h,
          wave,
          heat,
          hearth ? 0.164 : 0.55 - 0.29 * daylight,
          open,
        );
        if (open) {
          const a =
            (t * (0.85 + 0.26 * sin(phase + k)) + i * 0.43 + k * 0.74) % 1;
          const radius = 0.035 * sin(a * Math.PI);
          voxel(
            x + 0.25 * a * sin(wave * 0.45),
            y + 0.35 + a * 1.35,
            pz + 0.18 * a * cos(wave * 0.66),
            radius,
            radius * 1.6,
            radius,
            3.75,
            1.22,
            0.043,
          );
        }
      }
    }
    glow.count = halo;
    flames.count = cube;
    glow.material.uniforms.haze.value = scene.fog.density;
    flames.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true;
    if (paint) {
      flames.instanceColor.needsUpdate = true;
      paint = false;
    }
  }
  return update;
}
