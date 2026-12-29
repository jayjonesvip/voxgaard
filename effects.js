import * as T from "three";
const { sin, cos, PI, random, min, max } = Math;
const smooth = T.MathUtils.smoothstep;

// Connect successive blade positions with a short translucent ribbon.
export function trail(scene, tint, lifetime = 0.12, opacity = 0.8) {
  const length = 6,
    history = [];
  const geo = new T.BufferGeometry(),
    positions = new T.BufferAttribute(new Float32Array(6 * length), 3);
  const indices = [],
    colors = [],
    base = new T.Color(tint);
  for (let i = 0; i < length; i++) {
    if (i > 0)
      indices.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
    const c = base.clone().multiplyScalar((1 - i / length) ** 1.6);
    // Feather both the inner edge and the tail so the opponent stays visible.
    const alpha = 1 - i / (length - 1);
    colors.push(c.r * 0.12, c.g * 0.12, c.b * 0.12, 0, c.r, c.g, c.b, alpha);
  }
  geo.setIndex(indices);
  geo.setAttribute("position", positions);
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 4));
  const ribbon = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  ribbon.frustumCulled = false;
  ribbon.visible = false;
  scene.add(ribbon);
  return (part, active, from, to, dt) => {
    for (const mark of history) mark.age += dt;
    while (history.length && history.at(-1).age >= lifetime) history.pop();
    if (active) {
      part.updateWorldMatrix(true, false);
      history.unshift({
        age: 0,
        a: from.clone().applyMatrix4(part.matrixWorld),
        b: to.clone().applyMatrix4(part.matrixWorld),
      });
      if (history.length > length) history.pop();
    }
    ribbon.visible = history.length >= 2;
    if (!ribbon.visible) return;
    ribbon.material.opacity = opacity * (1 - history[0].age / lifetime);
    history.forEach(({ a, b }, i) => {
      positions.setXYZ(2 * i, a.x, a.y, a.z);
      positions.setXYZ(2 * i + 1, b.x, b.y, b.z);
    });
    geo.setDrawRange(0, (history.length - 1) * 6);
    positions.needsUpdate = true;
  };
}
export function effects(scene, ground, audio) {
  const maxCount = 160,
    particles = [],
    drops = [];
  const shards = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    maxCount,
  );
  const dummy = new T.Object3D(),
    c = new T.Color();
  shards.count = 0;
  shards.frustumCulled = false;
  scene.add(shards);
  const colors = {
    spark: [0xfff6bc, 0xffc758, 0xff8938, 0xffffff],
    block: [0xa9edff, 0xe7ffff, 0xffedbb],
    wood: [0x5c3019, 0xce8641, 0x95552d, 0xb0763c, 0x743b1c],
    dust: [0xceab84, 0xe4c99d, 0x996543],
    ember: [0xf68c30, 0xffce55, 0xfff5b0],
  };
  function burst(pos, kind, count) {
    let bright = kind === "block" || kind === "spark",
      lift = kind === "ember";
    for (let i = 0; i < count && particles.length < maxCount; i++) {
      const wood = kind === "wood";
      let angle = random() * PI * 2,
        v = (0.35 + random()) * (wood ? 1.85 : bright ? 2.8 : lift ? 0.6 : 1.5),
        life = 0.18 + random() * 0.28 + (wood ? 0.65 : lift ? 0.65 : 0);
      particles.push({
        wood,
        pos: pos.clone(),
        velocity: new T.Vector3(
          cos(angle) * v,
          wood
            ? 1.3 + random() * 2.3
            : lift
              ? 0.8 + random()
              : (random() - 0.12) * (bright ? 4 : 2.2),
          sin(angle) * v,
        ),
        gravity: wood ? 11 : lift ? 0.25 : bright ? 10 : 5,
        life,
        total: life,
        color: colors[kind][i % colors[kind].length],
        size: (bright ? 0.021 : lift ? 0.055 : 0.105) * (0.6 + random() * 0.8),
        bright,
      });
    }
  }
  function drop(a, gear, side) {
    scene.attach(gear);
    // Tumble once, then settle with the broad wooden or metal face up.
    const vel = new T.Vector3(
      side * (0.48 + random() * 0.32),
      1.73,
      -0.92,
    ).applyAxisAngle(new T.Vector3(0, 1, 0), a.group.rotation.y);
    const rest = new T.Quaternion().setFromEuler(
      new T.Euler(-PI / 2, side * 0.19 + a.group.rotation.y, 0, "YXZ"),
    );
    drops.push({
      a,
      gear,
      vel,
      rest,
      start: gear.quaternion.clone(),
      side,
      age: 0,
      bounces: 0,
    });
  }
  function hit(a) {
    const pos = a.group.localToWorld(new T.Vector3(-1, 12, 5.7));
    burst(pos, "spark", a.life > 0 ? 11 : 18);
    if (a.life <= 0 && !a.friend) {
      drop(a, a.parts.axe, -1);
      drop(a, a.parts.shield, 1);
    }
  }
  function fall(a, dt) {
    const { group, parts, skin, size } = a;
    let prev = a.fall;
    a.fall += dt;
    const age = a.fall;
    if (age >= 7) {
      group.visible = false;
      return;
    }
    const fall = Math.min(age / 0.61, 1),
      tilt = fall * fall,
      recoil = sin(PI * min(1, age / 0.23)),
      bounce = sin(PI * min(1, max(0, (age - 0.61) / 0.21)));
    group.rotation.x = -0.21 * recoil - PI * 0.5 * tilt + 0.12 * bounce;
    group.rotation.z = a.side * (0.14 * recoil + 0.24 * tilt);
    group.position.y = a.y + size * (0.42 * tilt + 0.07 * bounce);
    parts.left.rotation.x = -0.53 * sin(PI * fall) - 0.09 * tilt;
    parts.right.rotation.x = 0.31 * sin(PI * fall) + 0.06 * tilt;
    parts.arm.rotation.x = T.MathUtils.damp(parts.arm.rotation.x, -0.38, 8, dt);
    parts.off.rotation.x = T.MathUtils.damp(parts.off.rotation.x, -0.17, 8, dt);
    parts.arm.rotation.z = -0.96 * fall;
    parts.off.rotation.z = 0.73 * fall;
    if (prev < 0.61 && age >= 0.61) {
      audio.brush(490, 80, 0.4, 0.32);
      audio.tone(104, 30, 0.22, 0.16);
      burst(group.localToWorld(new T.Vector3(0, 13, -2.3)), "dust", 21);
    }
    if (prev < 5.9 && age >= 5.9) {
      skin.transparent = true;
      skin.depthWrite = false;
      skin.needsUpdate = true;
      for (let i = 0; i < 4; i++)
        burst(group.localToWorld(new T.Vector3(0, 4 + i * 5, 0)), "ember", 5);
    }
    skin.opacity = 1 - smooth(age, 5.9, 7);
  }
  function update(dt) {
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i],
        { gear, a, vel, side } = d;
      if (a.fall >= 7) {
        gear.visible = false;
        drops.splice(i, 1);
        continue;
      }
      if (d.bounces >= 2) continue;
      d.age += dt;
      vel.y -= 12 * dt;
      gear.position.addScaledVector(vel, dt);
      const h =
        ground(gear.position.x, gear.position.z) + (side < 0 ? 0.081 : 0.14);
      if (gear.position.y < h && vel.y < 0) {
        gear.position.y = h;
        vel.y *= -0.23;
        vel.x *= 0.45;
        vel.z *= 0.45;
        if (!d.bounces)
          audio.tone(side < 0 ? 670 : 180, side < 0 ? 430 : 90, 0.14, 0.055);
        d.bounces++;
      }
      const u = min(1, d.age / 0.56);
      gear.quaternion.slerpQuaternions(d.start, d.rest, u);
      gear.rotateZ(2 * PI * u * side);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.velocity.y -= p.gravity * dt;
      p.pos.addScaledVector(p.velocity, dt);
      if (p.wood) {
        const base = ground(p.pos.x, p.pos.z) + 0.036;
        if (p.pos.y < base) {
          p.pos.y = base;
          p.velocity.multiplyScalar(0.39);
          p.velocity.y = Math.max(0, -p.velocity.y * 0.72);
        }
      }
    }
    shards.count = particles.length;
    if (!shards.count) return;
    particles.forEach((p, i) => {
      dummy.position.copy(p.pos);
      if (p.bright) dummy.lookAt(p.pos.clone().add(p.velocity));
      else dummy.rotation.set(i, p.life * 6, p.life * 4);
      let w = p.size * Math.sqrt(p.life / p.total);
      if (p.wood) {
        const altitude = p.pos.y - ground(p.pos.x, p.pos.z);
        const spin = smooth(altitude, 0.036, 0.21);
        dummy.rotation.set(spin * p.life * 11, i * 3.71, spin * p.life * 8);
        dummy.scale.set(w * 2.68, w * 0.5, w * 0.89);
      } else dummy.scale.set(w, w, w * (p.bright ? 3.8 : 1));
      dummy.updateMatrix();
      shards.setMatrixAt(i, dummy.matrix);
      shards.setColorAt(i, c.set(p.color));
    });
    shards.instanceMatrix.needsUpdate = shards.instanceColor.needsUpdate = true;
  }
  function reset() {
    drops.length = 0;
    particles.length = 0;
    shards.count = 0;
  }
  return { hit, burst, fall, update, reset };
}
