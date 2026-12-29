import * as T from "three";

// A raid uses one of its actual participants as the landing party. The
// old land position remains valid in the save until the boots hit the pier.
export function longship({ mesh, ship, actors, player, can }) {
  const parts = [];
  ship(0, 0, (...b) => parts.push(b));
  const hull = new T.Group();
  const vessel = mesh(parts);
  vessel.parent.add(hull);
  hull.add(vessel);
  hull.name = "Raid longship";
  hull.visible = false;
  const { smoothstep } = T.MathUtils;
  function tick(raid) {
    hull.visible = false;
    if (!raid?.sea) return;
    const a = raid.raiders[0],
      age = raid.elapsed;
    if (age > 22) return;
    hull.visible = true;
    hull.position.set(
      15.5 + 32 * (1 - smoothstep(age, -1, 6.5) + smoothstep(age, 12, 24)),
      0.05 * Math.sin(2.4 * age),
      -16.07,
    );
    hull.rotation.x = 0.028 * Math.sin(1.92 * age);
    if (!a.boarding) return;
    const f = smoothstep(age, 6.1, 8.1);
    a.group.visible = true;
    a.tag.hidden = true;
    a.group.position.set(
      hull.position.x - 2.33 - 1.43 * f,
      hull.position.y - 0.2 * (1 - f) + Math.sin(f * Math.PI) * 0.52,
      hull.position.z + 1.88 * f,
    );
    a.group.rotation.set(0, -1.46 + 1.32 * f, hull.rotation.x);
    a.parts.left.rotation.x = 0.38 * Math.sin(f * 12);
    a.parts.right.rotation.x = -a.parts.left.rotation.x;
    a.parts.arm.rotation.set(-0.32, 0, -0.07);
    a.parts.off.rotation.set(0, 0, 0.14);
    if (age < 8.1) return;
    const free = (x) =>
      can(x, -14) &&
      Math.hypot(player.x - x, player.z + 14) > 1.12 &&
      !actors.some(
        (b) => b !== a && b.life > 0 && Math.hypot(b.x - x, b.z + 14) < 1.05,
      );
    const x = [11.74, 12.29, 10.58, 9.48, 8.33, 7.24].find(free) ?? 11.74;
    Object.assign(a, { boarding: false, x, z: -14, y: 0, navigation: null });
  }
  return { tick };
}
