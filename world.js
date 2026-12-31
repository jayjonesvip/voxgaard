import * as T from "three";
import { weather, driftClouds, litter } from "./atmosphere";
import { firelight } from "./firelight";
import { CSM } from "three/addons/csm/CSM.js";
import { skyFS, screenVS, composite } from "./shaders";
import { decorate, surfaceTexture } from "./surfaces";
import { inDeepwood } from "./wilds.mjs";

// A metre per texel, with a clear border for clamped samples. The red
// channel carries the floor and green fades mist at the edge of the woods.
function forestField(ground) {
  const data = new Uint8Array(72 * 40 * 2);
  for (let z = 0; z < 40; z++) {
    for (let x = 0; x < 72; x++) {
      const u = x - 150, v = z - 53, i = (x + 72 * z) * 2;
      data[i] = Math.max(0, ground(u, v) * 16);
      let cover = 0;
      for (let j = -2; j <= 2; j++)
        for (let k = -2; k <= 2; k++) cover += +inDeepwood(u+j, v+k);
      data[i + 1] = Math.round(cover * 255 / 25);
    }
  }
  const map = new T.DataTexture(data, 72, 40, T.RGFormat);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export const profiles = ["Low", "Medium", "High", "Ultra"];
export function environment({
  r,
  scene,
  camera,
  view,
  vc,
  hearths,
  fires,
  grove,
  actors,
  ground,
  clouds,
}) {
  const { sin, cos, PI, min, max, hypot } = Math;
  const { smoothstep, clamp } = T.MathUtils;
  const col = (v) => new T.Color(v),
    V = T.Vector3,
    u = (value) => ({ value });
  const hdr = r.extensions.has("EXT_color_buffer_float");
  let level = -1,
    csm,
    target,
    lens = false,
    indoor = 0,
    turn = new T.Vector2(),
    lastAngle = null;
  const uniforms = {
    clockTime: u(0),
    wind: u(new T.Vector4(0.8, 0.25, 0, 0)),
    morning: u(0),
    quality: u(1),
    daylight: u(1),
    grain: u(surfaceTexture()),
    forest: u(forestField(ground)),
    mistAmount: u(0),
    solar: u(new V()),
    sunDir: u(new V()),
    horizon: u(col(0xffd9a5)),
    zenith: u(col(0x419be1)),
    eye: u(camera.position),
    texel: u(new T.Vector2()),
    orientation: u(new T.Matrix3()),
    tanHalf: u(new T.Vector2()),
    farClip: u(camera.far),
    film: u(null),
    zbuf: u(null),
    reflection: u(null),
    hasMirror: u(0),
    exposure: u(1),
    lens: u(0),
    pan: u(turn),
    lightUV: u(new T.Vector2()),
    glare: u(0),
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(183, 32, 18),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: skyFS,
    }),
  );
  sky.renderOrder = -3;
  const hemi = new T.HemisphereLight();
  scene.add(sky, hemi);
  const morningGlow = col(0xffcca4),
    moonSky = col(0x95b9ea),
    moonShade = col(0x736693);
  const lamp = col(0xffeed1),
    updateLeaves = litter(scene, grove, ground);
  const updateFire = firelight(scene, fires, uniforms);
  scene.fog = new T.FogExp2(0xb8d1e0, 0.015);
  const screen = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: screenVS,
      fragmentShader: composite,
      depthTest: false,
      depthWrite: false,
    }),
  );
  quad.frustumCulled = false;
  screen.add(quad);
  const mirror = new T.PerspectiveCamera(),
    reflected = new T.WebGLRenderTarget(384, 256);
  uniforms.reflection.value = reflected.texture;
  const materials = new Set(),
    hands = new Set(),
    grounded = [],
    detail = [],
    scenery = [],
    animals = scene.children.filter((g) => g.userData.footprint);
  scene.traverse((m) => {
    if (m.userData.silhouette != null) {
      if (!m.userData.silhouette) m.layers.set(1);
      else {
        m.computeBoundingSphere();
        scenery.push(m);
      }
    }
    if (m.userData.grounded) grounded.push(m);
    if (m.userData.detail) {
      detail.push(m);
      m.layers.set(1);
    }
  });
  scene.traverse((m) => {
    if (m.material?.isMeshStandardMaterial) materials.add(m.material);
  });
  view.traverse((m) => {
    if (m.material?.isMeshStandardMaterial) hands.add(m.material);
  });
  camera.layers.enable(1);
  vc.layers.enable(1);
  // An instanced contact patch supplements the directional shadows at the feet.
  const shade = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    opacity: 0.56,
    color: 0x161922,
  });
  const mask = new Uint8Array(32 * 32 * 4);
  for (let i = 0; i < 32 * 32; i++) {
    let d = hypot((i % 32) - 15.5, Math.floor(i / 32) - 15.5) / 16;
    mask.set([255, 255, 255, 255 * max(0, 1 - d * d) ** 2], i * 4);
  }
  shade.map = new T.DataTexture(mask, 32, 32);
  shade.map.magFilter = T.LinearFilter;
  shade.map.needsUpdate = true;
  const blobs = new T.InstancedMesh(new T.PlaneGeometry(1, 1), shade, 128),
    obj = new T.Object3D();
  blobs.frustumCulled = false;
  scene.add(blobs);
  // Light motes and drifting hearth smoke.
  const motes = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    }),
    104,
  );
  motes.frustumCulled = false;
  motes.layers.set(1);
  scene.add(motes);
  const smoke = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({
      color: 0xc0c4bb,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
    }),
    hearths.length * 6,
  );
  smoke.frustumCulled = false;
  scene.add(smoke);
  function setLevel(q) {
    q = clamp(q, 0, 3);
    if (q === level) return;
    if (csm) {
      for (const l of csm.lights) l.shadow.dispose();
      csm.remove();
      csm.dispose();
    }
    target?.dispose();
    level = q;
    uniforms.quality.value = q;
    const depth = new T.DepthTexture(1, 1, T.UnsignedIntType);
    target = new T.WebGLRenderTarget(1, 1, {
      type: hdr && q > 0 ? T.HalfFloatType : T.UnsignedByteType,
      depthTexture: depth,
    });
    uniforms.film.value = target.texture;
    uniforms.zbuf.value = depth;
    r.shadowMap.type = q > 0 ? T.PCFSoftShadowMap : T.PCFShadowMap;
    csm = new CSM({
      camera,
      parent: scene,
      cascades: [1, 1, 2, 3][q],
      shadowMapSize: [768, 1536, 1536, 2048][q],
      maxFar: [14, 21, 46, 72][q],
      lightFar: 240,
      lightMargin: 66,
      lightNear: 0.1,
      shadowBias: -0.000095,
    });
    csm.fade = true;
    for (const l of csm.lights) {
      l.shadow.normalBias = 0.018;
      l.shadow.radius = 1.8;
    }
    for (const m of materials) decorate(m, uniforms, csm);
    for (const m of hands) decorate(m, uniforms, null, true);
    resize();
  }
  function resize() {
    const w = innerWidth,
      h = innerHeight,
      limit = [600000, 1200000, 2100000, 3400000][level];
    const ratio = min(
      max(devicePixelRatio, level >= 2 ? 1.18 : 1),
      [1, 1.45, 1.75, 2][level],
      Math.sqrt(limit / (w * h)),
    );
    r.setPixelRatio(ratio);
    r.setSize(w, h);
    const v = r.getDrawingBufferSize(new T.Vector2());
    target.setSize(v.x, v.y);
    reflected.setSize(Math.floor(v.x * 0.45), Math.floor(v.y * 0.45));
    uniforms.texel.value.set(1 / v.x, 1 / v.y);
    camera.far = [192, 216, 240, 280][level];
    uniforms.farClip.value = camera.far;
    camera.updateProjectionMatrix();
    const f = Math.tan((camera.fov * PI) / 360);
    uniforms.tanHalf.value.set(f * camera.aspect, f);
    csm.updateFrustums();
  }
  function update(t, h, dt, nightstone = false) {
    const { x, y, z } = camera.position;
    for (const m of detail)
      m.visible =
        m.boundingSphere.center.distanceTo(camera.position) <
        m.boundingSphere.radius + 24 + 12 * level;
    // Beyond the shader's fade radius these instances have zero area.
    for (const m of scenery) {
      const sphere = m.boundingSphere;
      const far = sphere.center.distanceTo(camera.position) > sphere.radius + 24 + 12 * level;
      m.count = far ? m.userData.silhouette : m.instanceMatrix.count;
      m.userData.visibleCount = m.count;
    }
    const { daylight, warm, alt, dir } = weather(uniforms, t, h, lamp);
    const horizon = uniforms.horizon.value,
      wind = uniforms.wind.value;
    const edge = max(0, Math.abs(x + 114) - 31, Math.abs(z + 33) - 15);
    uniforms.mistAmount.value = (1 - smoothstep(edge, 15, 26)) *
      (0.54 + 0.42 * (1 - daylight) + 0.15 * uniforms.morning.value);
    scene.fog.color.copy(horizon);
    scene.fog.density =
      [0.0144, 0.0119, 0.0109, 0.0102][level] +
      0.00145 * warm +
      0.00145 * smoothstep(x, 82, 165);
    sky.position.copy(camera.position);
    driftClouds(clouds, wind, horizon, daylight, warm, dir, lamp);
    updateLeaves(t, wind, x, z, level);
    hemi.color
      .setHex(0xabcff5)
      .lerp(morningGlow, 0.29 * warm)
      .lerp(moonSky, 1 - daylight);
    hemi.groundColor.setHex(0xc39f80).lerp(moonShade, 1 - daylight);
    let inside = false;
    for (let [a, b] of hearths)
      if (Math.abs(x - a) < 2.6 && Math.abs(z - b) < 4) inside = true;
    indoor = T.MathUtils.damp(indoor, inside ? 1 : 0, 4, dt);
    hemi.intensity = (0.94 + daylight * 0.93) * (1 - 0.42 * indoor);
    if (nightstone) hemi.intensity += 0.62 * (1 - daylight);
    uniforms.exposure.value = 0.84 + indoor * 0.22 + 0.22 * (1 - daylight);
    uniforms.lens.value = +lens;
    csm.lightDirection.copy(dir).negate();
    for (let l of csm.lights) {
      l.color.copy(lamp);
      l.intensity = (0.96 + daylight * (2.51 + 0.83 * alt)) * (1 - 0.56 * warm);
    }
    csm.update();
    updateFire(t, daylight);
    for (const l of view.children)
      if (l.isLight) {
        l.color.copy(l.isHemisphereLight ? hemi.color : lamp);
        l.intensity = l.isHemisphereLight
          ? hemi.intensity + 0.36
          : 1.12 + 1.22 * daylight;
      }
    const sun = uniforms.solar.value
      .clone()
      .multiplyScalar(90)
      .add(camera.position)
      .project(camera);
    uniforms.lightUV.value.set(0.5 + 0.5 * sun.x, 0.5 + 0.5 * sun.y);
    uniforms.glare.value = sun.z < 1 ? smoothstep(alt, -0.01, 0.21) : 0;
    const rot = camera.rotation;
    if (lastAngle)
      turn.set(
        clamp(lastAngle.x - rot.y, -0.13, 0.13),
        clamp(lastAngle.y - rot.x, -0.13, 0.13),
      );
    else lastAngle = new T.Vector2();
    lastAngle.set(rot.y, rot.x);
    uniforms.orientation.value.setFromMatrix4(camera.matrixWorld);
    let count = 0;
    function shadow(a, b, w, d, h = 0) {
      if (count >= blobs.instanceMatrix.count || hypot(a - x, b - z) > 24)
        return;
      obj.position.set(a, ground(a, b) + 0.026 + h, b);
      obj.rotation.set(-PI / 2, 0, 0);
      obj.scale.set(w, d, 1);
      obj.updateMatrix();
      blobs.setMatrixAt(count++, obj.matrix);
    }
    for (const a of actors) {
      if (a.life <= 0 || a.boarding) continue;
      shadow(a.x, a.z, 1.38, 1);
      if (hypot(a.x - x, a.z - z) > 10 || a.drop > 0.1 || a.duty === "nap")
        continue;
      const angle = a.group.rotation.y,
        c = cos(angle),
        s = sin(angle);
      for (const foot of [a.parts.left, a.parts.right]) {
        const side = foot.position.x * a.size * 0.1;
        const forward = (0.55 - 5 * sin(foot.rotation.x)) * 0.1 * a.size;
        shadow(
          a.x + c * side + s * forward,
          a.z - s * side + c * forward,
          0.52 * a.size,
          0.6 * a.size,
          0.003,
        );
      }
    }
    for (const g of grounded) {
      if (g.visible && g.parent.visible && g.position.y >= -0.1)
        shadow(
          g.position.x,
          g.position.z,
          g.userData.fauna ? 0.83 : 1.29,
          0.88,
        );
    }
    for (const a of animals)
      if (a.visible)
        shadow(
          a.position.x,
          a.position.z,
          a.userData.footprint,
          a.userData.footprint,
        );
    // Ground the trunks with the existing contact batch, including low quality.
    for (const tree of grove) {
      const dx = tree.x-x, dz = tree.z-z;
      if (dx*dx+dz*dz>196 || tree.y<0) continue;
      const w = (tree.birch ? 1.54 : 2.05)*(1-smoothstep(dx*dx+dz*dz,100,196));
      shadow(tree.x,tree.z,w,w);
    }
    for (let [a, b] of hearths) shadow(a, b, 7.9, 10.8);
    blobs.count = count;
    blobs.instanceMatrix.needsUpdate = true;
    count = 0;
    for (let [a, b, fire] of hearths)
      if ((!fire || fire.lit) && hypot(a - x, b - z) < 55) {
        if(fire){a=fire.x;b=fire.z+.52;}
        for (let i = 0; i < 6; i++) {
          let f =
            (i / 6 +
              t * (0.135 + 0.018 * sin(a + b)) +
              (sin(a * 7 + b) * 0.5 + 0.5)) %
            1;
          obj.position.set(
            a + wind.x * f * f * 3.4 + f * 0.19 * sin(t + b + f * 9),
            ground(a, b) + (fire?5.4:4.75) + f * 5,
            b + wind.y * f * f * 3 + sin(f * 6 + a) * 0.42,
          );
          obj.rotation.set(0.08, f * 2, 0.16);
          obj.scale.setScalar(
            (1 - smoothstep(hypot(a - x, b - z), 42, 55)) *
              (0.48 + f * 1.56) *
              (1 - smoothstep(f, 0.72, 1)),
          );
          obj.updateMatrix();
          smoke.setMatrixAt(count++, obj.matrix);
        }
      }
    smoke.count = count;
    smoke.instanceMatrix.needsUpdate = true;
    smoke.material.opacity = 0.047 + 0.092 * daylight;
    motes.count = [14, 38, 66, 92][level];
    for (let i = 0; i < motes.count; i++) {
      const px =
          x +
          ((i * 73.27 + wind.z + 0.44 * sin(t * 0.88 + i) - x + 4800) % 16) -
          8,
        pz =
          z +
          ((i * 39.41 + wind.w + 0.43 * sin(i * 3 + t * 0.55) - z + 4800) %
            16) -
          8;
      obj.position.set(
        px,
        ground(px, pz) +
          1.75 +
          0.52 * cos(i * 0.84) +
          sin(i * 4.31 + t * 0.57) * 1.09,
        pz,
      );
      obj.scale.setScalar(
        (0.022 - 0.006 * indoor) *
          (0.6 + 0.4 * sin(t * 2 + i)) *
          (1 - smoothstep(hypot(x - px, z - pz), 5, 8)),
      );
      obj.updateMatrix();
      motes.setMatrixAt(i, obj.matrix);
    }
    motes.material.color.setRGB(1.52, 1.24, 0.52 + daylight * 0.19);
    motes.material.opacity = 0.51 + 0.26 * daylight - 0.13 * indoor;
    motes.instanceMatrix.needsUpdate = true;
  }
  function render() {
    // The water surface is composited from depth, so the reflection camera never sees itself.
    const rotation = uniforms.orientation.value.elements;
    const half = uniforms.tanHalf.value;
    // The lowest camera ray must point below the horizon to see the sea.
    const useMirror =
      level >= 2 &&
      -rotation[7] < Math.abs(rotation[1]) * half.x + Math.abs(rotation[4]) * half.y &&
      (camera.position.x > -19 ||
        hypot(camera.position.x + 45, camera.position.z + 4) > 50);
    uniforms.hasMirror.value = +useMirror;
    if (useMirror) {
      mirror.copy(camera);
      // Subpixel ground clutter and floating dust have no readable reflection.
      mirror.layers.disable(1);
      mirror.position.y = -2.56 - camera.position.y;
      mirror.rotation.x = -camera.rotation.x;
      mirror.rotation.z = -camera.rotation.z;
      sky.position.copy(mirror.position);
      r.shadowMap.autoUpdate = false;
      r.setRenderTarget(reflected);
      r.clear();
      for (const m of scenery) m.count = m.userData.silhouette;
      r.render(scene, mirror);
      for (const m of scenery) m.count = m.userData.visibleCount;
      sky.position.copy(camera.position);
      r.shadowMap.autoUpdate = true;
    }
    r.setRenderTarget(target);
    r.clear();
    r.render(scene, camera);
    r.setRenderTarget(null);
    r.clear();
    r.render(screen, ortho);
    r.clearDepth();
    r.render(view, vc);
  }
  setLevel(innerWidth <= 740 ? 1 : 2);
  return {
    update,
    render,
    resize,
    setLevel,
    get level() {
      return level;
    },
    get lens() {
      return lens;
    },
    toggleLens() {
      lens = !lens;
    },
  };
}
