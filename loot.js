import * as T from "three";
import { carvings } from "./treasure-models";
import { items, grades, tints, recipes, specialDrop } from "./treasures.mjs";
import { miniature, gradeColor } from "./treasure-ui";
import { icon } from "./icons";
import { maxDrops } from "./saves.mjs";

// Dimensions are in small voxel units. Local +Z faces the player.
import { supplyModels } from "./supplies";
import { label, rollSilver, silverRange } from "./economy.mjs";
const models = {
  ...supplyModels,
  ...carvings,
  iron: [
    [0, -2, 0, 15, 3, 8, 0x455769],
    [0, -1, 0, 15.1, 1, 8.1, 0x829caf],
    [0, 0.5, 0, 13, 2, 7, 0xa6c1d2],
    [0, 2, 0, 11, 1.5, 6, 0xd2e5eb],
    [0, 2.65, 2.7, 11, 0.45, 0.75, 0xf8feff],
    [-5, 0.5, 3.53, 1, 2, 0.14, 0xecfcff],
    [4, 0.5, 3.53, 1.5, 2, 0.14, 0x758d9c],
    [-4, -2.5, 4.05, 3, 0.55, 0.15, 0x6b859b],
    [3, -2.5, 4.05, 1, 0.55, 0.15, 0x314557],
    // A stamped diamond on the upper face.
    [0, 2.81, 0, 3, 0.2, 3, 0x668295, Math.PI / 4],
    [0, 2.96, 0, 1.3, 0.2, 1.3, 0xc3e0ee, Math.PI / 4],
  ],
  bread: [
    [0, -2, 0, 13, 3, 7, 0xa94d1c],
    [0, -0.5, 0, 15, 3, 7.5, 0xdc7421],
    [0, 1, 0, 13, 3, 8, 0xf7a13d],
    [0, 2.4, 0, 11, 2, 6, 0xffba4d],
    [-5.5, 1.8, 3.85, 1.8, 0.65, 0.5, 0xffde83],
    [4.3, -0.6, 3.86, 2, 0.48, 0.3, 0xbd581f],
    ...[-4, 0, 4].flatMap((x) => [
      [x, 3.4, 0, 1.5, 0.42, 5.8, 0xffeb9b, -0.24],
      [x - 0.62, 2.85, 3, 1.5, 1.15, 0.5, 0xffdb79],
      [x - 1, 1.9, 4, 1.5, 1.28, 0.41, 0xffd368],
      [x - 1, 1.1, 4, 1.5, 0.46, 0.4, 0xc9752c],
    ]),
  ],
  tonic: [
    [2, 4, 0, 9, 2.6, 8, 0x8396ad],
    [2, 5.35, 0, 9.4, 1, 8.4, 0xe2f4f9],
    [2, 5.89, 0, 7.7, 0.32, 6.7, 0xce153d],
    [0.5, 6.08, 1, 3, 0.18, 1, 0xff8990],
    [2, 2.4, 0, 8.6, 0.85, 7.5, 0xf1ae43],
    [2, 1, 0, 7.8, 2.45, 6.9, 0xffe8af],
    [1, -1, 0, 7, 2.4, 6, 0xedc282],
    [0, -2.8, 0, 6, 2, 5, 0xd68a42],
    [-2, -4, 0, 5, 1.8, 4, 0xce7331],
    [-3.9, -4, 0, 1.5, 3, 4.4, 0xffc658],
    [-5.4, -4, 0, 2, 2, 3, 0x8799aa],
    [-6.5, -3, 0, 1.7, 2, 2.6, 0xcde4ed],
    [2, 2.8, 4, 3.5, 3.7, 1, 0xffc247],
    [2, 2.8, 4.5, 2.15, 2.45, 0.6, 0xc31033],
    [1.5, 3.4, 4.84, 0.85, 0.85, 0.2, 0xff967a],
    [-0.5, 0.25, 3.45, 1, 1.9, 0.3, 0xfff6d9],
  ],
  fish: [
    [1, 0, 0, 11, 4, 3, 0x6da9bb],
    [1, 2, 0, 8, 1.5, 2.6, 0x365679],
    [1, -1.8, 0, 8, 1.65, 2.8, 0xe1ebe1],
    [-1, 0.4, 1.5, 4, 1, 0.3, 0xb6e7ef],
    [-1, -0.6, 1.5, 2, 1, 0.3, 0x4b7887],
    [4, 1, 1.6, 1, 1, 0.35, 0x172536],
    [6, 0, 0, 2, 2, 2.5, 0x94c8ce],
    [-5, 0, 0, 3, 2, 2, 0x477687],
    [-7, 0, 0, 2, 5, 2, 0x6497a5],
  ],
};
const runeForms = [
  [
    [0, 1.9, 0.8, 0.8],
    [-0.72, 1.18, 0.8, 0.8],
    [0.72, 1.18, 0.8, 0.8],
    [-1.44, 0.46, 0.8, 0.8],
    [1.44, 0.46, 0.8, 0.8],
    [-0.72, -0.26, 0.8, 0.8],
    [0.72, -0.26, 0.8, 0.8],
    [0, -0.98, 0.8, 0.8],
    [-0.75, -1.68, 0.8, 0.8],
    [0.75, -1.68, 0.8, 0.8],
  ],
  [
    [0, 0, 0.7, 4],
    [-0.9, 1, 0.7, 1.3],
    [0.9, -1, 0.7, 1.3],
    [-1.6, 1.7, 0.7, 0.9],
    [1.6, -1.7, 0.7, 0.9],
  ],
  [
    [0, 0, 0.7, 4],
    [-1, 0.6, 1.6, 0.65],
    [1, 0.6, 1.6, 0.65],
    [-1.7, 1.45, 0.65, 1.5],
    [1.7, 1.45, 0.65, 1.5],
  ],
];
const { sin, cos, min, abs } = Math;

// One instanced batch for all nearby items, another for depth-tested halos.
// No light sources or postprocessing. Build these only on the first drop.
export function lootRenderer(scene) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, alpha] of [
    [0, 0.94],
    [0.33, 0.53],
    [0.61, 0.18],
    [1, 0],
  ])
    gradient.addColorStop(at, "rgba(255,255,255," + alpha + ")");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const cube = new T.BoxGeometry(),
    shades = [];
  for (const light of [0.71, 0.56, 1, 0.34, 0.89, 0.62])
    for (let i = 0; i < 4; i++) shades.push(light, light, light);
  cube.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
  const boxes = new T.InstancedMesh(
    cube,
    new T.MeshBasicMaterial({ vertexColors: true }),
    maxDrops *
      (Math.max(...Object.values(models).map((parts) => parts.length)) + 40),
  );
  const glows = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    maxDrops,
  );
  for (const batch of [boxes, glows]) {
    batch.frustumCulled = false;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(batch);
  }
  const basis = new T.Object3D(),
    part = new T.Object3D(),
    color = new T.Color();
  function box(x, y, z, w, h, d, tint, turn = 0) {
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    part.rotation.set(0, turn, 0);
    part.updateMatrix();
    boxes.setMatrixAt(boxes.count, part.matrix.premultiply(basis.matrix));
    boxes.setColorAt(boxes.count++, color.set(tint));
  }
  return {
    begin() {
      boxes.count = glows.count = 0;
    },
    draw(kind, x, y, z, phase, scale, angle, camera) {
      const grade = items[kind]?.grade ?? 0;
      const pulse = sin(phase);
      scale *= 1 + grade * 0.045;
      basis.position.set(x, y, z);
      basis.quaternion.copy(camera.quaternion);
      // Set the glow behind the silhouette so the nearer facets stay crisp.
      basis.translateZ(-0.17 * scale);
      basis.scale.setScalar((1.25 + 0.09 * pulse) * scale);
      basis.updateMatrix();
      glows.setMatrixAt(glows.count, basis.matrix);
      glows.setColorAt(
        glows.count++,
        color
          .set(kind === "hacksilver" ? 0xafdeff : tints[grade])
          .multiplyScalar((grade ? 0.93 : 0.48) + 0.14 * pulse),
      );
      basis.position.set(x, y, z);
      basis.rotation.set(
        -0.12,
        angle + 0.46 * sin(phase * 0.47),
        0.09 * cos(phase * 0.63),
        "YXZ",
      );
      basis.scale.setScalar(0.033 * scale);
      basis.updateMatrix();
      for (const piece of models[kind]) box(...piece);
      if (grade >= 3) {
        for (let j = 0; j < 3; j++) {
          const a = phase * 0.59 + (2 * Math.PI * j) / 3;
          const x = 9 * cos(a),
            y = 2.1 * sin(2 * a) + 1,
            z = 8 * sin(a);
          box(x, y, z, 0.88, 1.14, 0.84, grade === 4 ? 0xffdb5a : 0xf5abff);
          box(x, y, z, 2.25, 0.42, 0.45, 0xfffceb);
          if (grade === 4)
            for (const [u, v, w, h] of runeForms[j])
              box(x + u, 8.9 + y * 0.5 + v, z, w, h, 0.52, 0xffdb61);
        }
      }
      const stars = grade >= 2 ? 5 : grade === 1 ? 3 : 2;
      for (let j = 0; j < stars; j++) {
        const cycle = (phase * 0.28 + j / stars) % 1,
          size = sin(cycle * Math.PI);
        const u = (j % 2 ? -1 : 1) * (7 + sin(phase + j) * 2),
          v = cycle * 13 - 4;
        box(
          u,
          v,
          0,
          0.73 * size,
          2.5 * size,
          0.7 * size,
          kind === "hacksilver" ? 0xdcfaff : grade ? tints[grade] : 0xfff5c7,
        );
        box(u, v, 0, 1.9 * size, 0.65 * size, 0.69 * size, 0xffeb99);
      }
    },
    end() {
      for (const batch of [boxes, glows]) {
        batch.visible = batch.count > 0;
        if (!batch.visible) continue;
        for (const attr of [batch.instanceMatrix, batch.instanceColor]) {
          attr.clearUpdateRanges();
          attr.addUpdateRange(0, batch.count * attr.itemSize);
          attr.needsUpdate = true;
        }
      }
    },
  };
}

export function groundLoot({
  scene,
  camera,
  player,
  ground,
  open,
  collect,
  audio,
  fx,
  receipt,
}) {
  let drops = [],
    view,
    notice = 0,
    silent = 0;
  const totals = new Map(),
    spark = new T.Vector3();
  function award(kind, count) {
    collect(kind, count);
    totals.set(kind, (totals.get(kind) || 0) + count);
    receipt.innerHTML = Array.from(totals, ([key, n]) =>
      items[key]
        ? '<span style="color:' +
          gradeColor(key) +
          '">' +
          miniature(key) +
          " " +
          grades[items[key].grade] +
          " · " +
          items[key].name +
          (n > 1 ? " × " + n : "") +
          "</span>"
        : (supplyModels[key]
            ? miniature(key)
            : icon(key === "tonic" ? "horn" : key)) +
          " +" +
          n +
          " " +
          (key === "fish" ? "salt fish" : label(key)),
    ).join(" ");
    notice = 1.55;
    const grade = items[kind]?.grade ?? 0;
    if (grade === 4 && silent <= 0.14) {
      audio.tone(529, 523, 1.3, 0.12);
      audio.tone(787, 784, 1.1, 0.088, 0.075);
      audio.tone(1052, 1047, 1.55, 0.064, 0.14);
      audio.tone(2118, 2100, 0.82, 0.028, 0.16);
      silent = 0.38;
    } else if (!silent) {
      // A quick, rising bell with a quieter metallic overtone.
      audio.tone(855, 880, 0.22, 0.081);
      audio.tone(1320, 1320, 0.44, 0.077, 0.068);
      audio.tone(2646, 2640, 0.21, 0.018, 0.071);
      silent = 0.14;
    }
  }
  function spawn(kind, count, source, taken = false) {
    const { x, z } = source;
    const floor = ground(x, z);
    const d = { kind, count, x, z, y: floor, age: 0, pull: 0 };
    if (taken) {
      // The player already pressed Take. Only the collection animation remains.
      award(kind, count);
      d.pull = 0.001;
      d.lift = source.y ?? floor + 1.3;
    } else if (!open(x, z, 0.1)) {
      // A defeated enemy can be pressed against a wall. Land on the near side.
      for (let k = 1; k <= 10; k++) {
        d.x = x + ((player.x - x) * k) / 10;
        d.z = z + ((player.z - z) * k) / 10;
        if (open(d.x, d.z, 0.1)) break;
      }
      d.y = ground(d.x, d.z);
    }
    if (drops.length >= maxDrops) {
      // Retire a pickup animation before removing any unclaimed loot.
      const animating = drops.findIndex((item) => item.pull > 0);
      if (animating >= 0) drops.splice(animating, 1);
      else if (taken) return;
      else drops.shift();
    }
    drops.push(d);
  }
  function reachable(d) {
    if (abs(d.y - ground(player.x, player.z)) > 1) return false;
    for (let i = 1; i < 8; i++) {
      const x = d.x + ((player.x - d.x) * i) / 8,
        z = d.z + ((player.z - d.z) * i) / 8;
      if (!open(x, z, 0.03) || ground(x, z) > d.y + 1) return false;
    }
    return true;
  }
  function tick(dt, t, canTake) {
    silent = Math.max(0, silent - dt);
    if (notice > 0 && (notice -= dt) <= 0) {
      receipt.textContent = "";
      totals.clear();
    }
    if (!drops.length) return;
    view ??= lootRenderer(scene);
    view.begin();
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i],
        dx = player.x - d.x,
        dz = player.z - d.z;
      d.age += dt;
      const dist2 = dx * dx + dz * dz;
      if (d.pull) {
        d.pull += dt / 0.24;
        if (d.pull >= 1) {
          drops.splice(i, 1);
          continue;
        }
      } else if (
        canTake &&
        dt > 0 &&
        d.age >= 0.58 &&
        dist2 <= 1.55 ** 2 &&
        reachable(d)
      ) {
        d.pull = 0.001;
        award(d.kind, d.count);
        fx.burst(spark.set(d.x, d.y + 0.41, d.z), "spark", 6);
      }
      if (dist2 > 24 * 24) continue;
      const phase = 2.8 * t + abs(d.x * 0.86 + d.z * 1.57);
      const pop = min(1, d.age / 0.52),
        pull = d.pull * d.pull;
      const base =
        d.lift ??
        d.y +
          0.4 +
          0.049 * sin(phase) +
          0.29 * (1 - pop) +
          0.57 * 4 * pop * (1 - pop);
      const y = base + (camera.position.y - 0.32 - base) * pull;
      const fade = 1 - T.MathUtils.smoothstep(dist2, 18 * 18, 24 * 24);
      view.draw(
        d.kind,
        d.x + dx * pull,
        y,
        d.z + dz * pull,
        phase,
        fade * (1 - pull) * (0.58 + 0.42 * pop),
        Math.atan2(dx, dz),
        camera,
      );
    }
    view.end();
  }
  return {
    spawn,
    money(source, range, random = Math.random) {
      const a = Math.atan2(player.z - source.z, player.x - source.x) - 0.83;
      const x = source.x + 0.74 * cos(a),
        z = source.z + 0.74 * sin(a);
      spawn(
        "hacksilver",
        rollSilver(range, random),
        open(x, z, 0.16) &&
          abs(ground(x, z) - ground(source.x, source.z)) <= 0.5
          ? { x, z }
          : source,
      );
    },
    // Keep the special item clear of the guaranteed iron pile.
    roll(source, level, troll, gear, random = Math.random) {
      // Only Viking kills enter this branch. Keep the first ring on the
      // player's approach to the iron so one pass collects both.
      const first = !troll && !gear.viking;
      if (first) gear.viking = true;
      const kind = first
        ? "silver"
        : specialDrop(level,troll,gear,drops,random);
      this.money(source,silverRange(level,troll),random);
      if (!kind) return;
      let { x, z } = source;
      if (!troll) {
        const a = Math.atan2(player.z - z, player.x - x);
        for (const offset of first ? [0.65, -0.65, 0] : [1.35, -1.35, 0]) {
          const u = x + 0.83 * cos(a + offset),
            v = z + 0.83 * sin(a + offset);
          if (open(u, v, 0.23) && abs(ground(u, v) - ground(x, z)) <= 0.5) {
            x = u;
            z = v;
            break;
          }
        }
      }
      // One lifetime kill. Keep all three existing crafting paths available.
      if(troll) for(const [i,id] of ["hide","tooth","bone"].entries()){
        if(id===kind||gear.owned.includes(id)||gear.owned.includes(recipes[id])||drops.some(d=>d.kind===id))continue;
        const a=Math.atan2(player.z-z,player.x-x)+1.1+i*1.35,u=x+.75*cos(a),v=z+.75*sin(a);
        spawn(id,1,open(u,v,.16)&&abs(ground(u,v)-ground(x,z))<=.5?{x:u,z:v}:source);
      }
      spawn(kind, 1, { x, z });
      return kind;
    },
    tick,
    // Keep unclaimed drops accessible when the crate becomes solid again.
    clearSite(c,worker) {
      for(const d of drops){
        if(d.pull || abs(d.x-c.x)>.48 || abs(d.z-c.z)>.48) continue;
        d.x=worker.x;
        d.z=worker.z;
        d.y=ground(d.x,d.z);
      }
    },
    snapshot: () =>
      drops
        .filter((d) => !d.pull)
        .map(({ kind, count, x, z }) => ({ kind, count, x, z })),
    restore(rows = []) {
      drops = rows.map(({ kind, count, x, z }) => ({
        kind,
        count,
        x,
        z,
        y: ground(x, z),
        age: 1,
        pull: 0,
      }));
      if (view) {
        view.begin();
        view.end();
      }
      totals.clear();
      notice = silent = 0;
      receipt.textContent = "";
    },
  };
}
