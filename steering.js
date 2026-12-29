// Vikings normally walk straight ahead. If the next strides aren't clear,
// search a half-metre grid around the hunter, then follow visible waypoints.
// One scratch grid serves both hunters and villagers. No search data goes in the save.
const { abs, round, hypot, min, max, atan2 } = Math;
const span = 193,
  radius = (span - 1) / 2,
  center = radius * span + radius,
  cells = span * span;
const moves = [1, -1, span, -span, span + 1, span - 1, 1 - span, -span - 1];

export function vikingSteering({
  halls,
  can,
  ground,
  actors,
  player,
  move,
  spacing,
  clear,
}) {
  const terrain = new Uint8Array(cells),
    cost = new Float32Array(cells),
    priority = new Float32Array(cells),
    prev = new Uint16Array(cells),
    heap = new Uint16Array(cells + 1),
    slot = new Uint16Array(cells);
  let length = 0;
  // Indexed min-heap. Updating an existing entry doesn't allocate another node.
  function offer(id, score) {
    priority[id] = score;
    let i = slot[id] || ++length;
    while (i > 1 && priority[heap[i >> 1]] > score) {
      heap[i] = heap[i >> 1];
      slot[heap[i]] = i;
      i >>= 1;
    }
    heap[i] = id;
    slot[id] = i;
  }
  function pop() {
    const first = heap[1],
      last = heap[length--];
    let i = 1;
    while (2 * i <= length) {
      let k = 2 * i;
      if (k < length && priority[heap[k + 1]] < priority[heap[k]]) k++;
      if (priority[heap[k]] >= priority[last]) break;
      heap[i] = heap[k];
      slot[heap[i]] = i;
      i = k;
    }
    heap[i] = last;
    slot[last] = i;
    return first;
  }
  // While running to shelter, leave room for an axe swing. If a Viking
  // already stands closer, a sideways or outward step is still possible.
  const buffer = (a, b) =>
    a.evacuating && !b.friend
      ? max(1.025, min(4.45, hypot(a.x - b.x, a.z - b.z) - 0.015))
      : 1.025;
  // Test the whole corridor, including the approach to a corner. Ray visibility
  // alone can miss a post that will catch a shoulder or a step that's too high.
  function passage(a, x, z, tx, tz, width, gap = spacing(a)) {
    const u = tx - x,
      v = tz - z,
      n = Math.ceil(hypot(u, v) * 8);
    let y = ground(x, z);
    for (let i = 1; i <= n; i++) {
      const px = x + (u * i) / n,
        pz = z + (v * i) / n,
        h = ground(px, pz);
      if (
        abs(h - y) > 0.55 ||
        !can(px, pz, width) ||
        (a.allowed && !a.allowed(px, pz))
      )
        return false;
      y = h;
    }
    const denom = u * u + v * v || 1;
    for (let i = -1; i < actors.length; i++) {
      const b = i < 0 ? player : actors[i];
      if (b === a || b.boarding || b.life <= 0) continue;
      const dx = b.x - x,
        dz = b.z - z;
      const t = min(1, max(0, (dx * u + dz * v) / denom));
      if (t === 0) continue;
      const r = i < 0 ? gap : buffer(a, b);
      if ((dx - u * t) ** 2 + (dz - v * t) ** 2 < r * r) return false;
    }
    return true;
  }

  function plan(a, gx, gz, reach, chasing, gap) {
    const ox = (round(a.x * 2) - radius) / 2,
      oz = (round(a.z * 2) - radius) / 2;
    const xOf = (id) => ox + (id % span) * 0.5,
      zOf = (id) => oz + Math.floor(id / span) * 0.5;
    const preferred = spacing(a);
    // 0 unknown, 1 open, 2 narrow, 3 blocked, 4 visited.
    terrain.fill(0);
    slot.fill(0);
    length = 0;
    function cell(id) {
      if (terrain[id]) return terrain[id];
      const x = xOf(id),
        z = zOf(id);
      if (
        !can(x, z, 0.335) ||
        (a.allowed && !a.allowed(x, z)) ||
        (x - player.x) ** 2 + (z - player.z) ** 2 < (gap + 0.017) ** 2
      )
        return (terrain[id] = 3);
      let tight = !can(x, z, 0.52);
      for (const b of actors) {
        const limit = a.evacuating && !b.friend ? 4.8 : 1.35;
        if (
          b === a ||
          b.boarding ||
          b.life <= 0 ||
          abs(x - b.x) > limit ||
          abs(z - b.z) > limit
        )
          continue;
        const d2 = (x - b.x) ** 2 + (z - b.z) ** 2;
        if (
          d2 < 1.08 ** 2 ||
          (a.evacuating && !b.friend && d2 < buffer(a, b) ** 2)
        )
          return (terrain[id] = 3);
        if (d2 < 1.33 ** 2) tight = true;
      }
      return (terrain[id] = tight ? 2 : 1);
    }
    // The start may lie against a wall or round into a blocked cell. Use
    // the actor's real position for the first step out.
    offer(center, 0);
    cost[center] = 0;
    // If the target is sealed off, make progress only to a materially
    // closer spot. Don't alternate between two equally blocked corners.
    let end = center,
      closest = hypot(gx - a.x, gz - a.z) - 0.35;
    for (let budget = 2400; length && budget > 0; budget--) {
      const id = pop(),
        x = id === center ? a.x : xOf(id),
        z = id === center ? a.z : zOf(id);
      terrain[id] = 4;
      const d = hypot(gx - x, gz - z);
      if (d < closest && (!chasing || d >= preferred)) {
        closest = d;
        end = id;
      }
      // End the chase on the accessible side of the player's melee range.
      // This lets a Viking circle a post even when already close to the player.
      if (
        id !== center &&
        d <= reach + 0.45 &&
        (!chasing || clear({ x, z }, 0.06))
      ) {
        const f = max(0, d - reach + 0.06) / (d || 1);
        if (passage(a, x, z, x + (gx - x) * f, z + (gz - z) * f, 0.31, gap)) {
          end = id;
          break;
        }
      }
      if (
        id < span ||
        id >= cells - span ||
        id % span === 0 ||
        id % span === span - 1
      )
        continue;
      const h = ground(x, z);
      for (let k = 0; k < moves.length; k++) {
        const offset = moves[k],
          next = id + offset;
        if (cell(next) >= 3) continue;
        const nx = xOf(next),
          nz = zOf(next);
        if (abs(h - ground(nx, nz)) > 0.55) continue;
        if (id === center) {
          if (!passage(a, x, z, nx, nz, 0.3, gap)) continue;
        } else if (k >= 4) {
          const side = offset === span + 1 || offset === 1 - span ? 1 : -1;
          const along = offset - side;
          if (
            cell(id + side) === 3 ||
            cell(id + along) === 3 ||
            abs(h - ground(x + side * 0.5, z)) > 0.55 ||
            abs(h - ground(x, z + (along / span) * 0.5)) > 0.55
          )
            continue;
        }
        // A player just inside a doorway can have an entire entrance
        // inside the normal combat buffer. Prefer a wide flank whenever
        // possible, but allow a close turn if the wall hides the player.
        const close =
          chasing && (nx - gx) ** 2 + (nz - gz) ** 2 < preferred ** 2;
        const g =
          cost[id] +
          (close ? (gap < 2 ? 0.55 : 9) : 0) +
          (k < 4 ? 0.5 : 0.7071) +
          (terrain[next] === 2 ? 0.28 : 0);
        if (slot[next] && cost[next] <= g + 0.0001) continue;
        cost[next] = g;
        prev[next] = id;
        offer(next, g + 1.12 * hypot(nx - gx, nz - gz));
      }
    }
    const path = [];
    for (let id = end; id !== center; id = prev[id])
      path.push({ x: xOf(id), z: zOf(id) });
    return path;
  }

  // Follow a consistent side around an obstacle. Skip intermediate grid
  // points only when the entire shortcut remains wide enough to walk.
  function steer(a, gx, gz, dt, speed, reach, seen) {
    if (!dt) return false;
    const chasing = seen !== undefined;
    let nav = a.navigation;
    if (
      nav &&
      (nav.chasing !== chasing || hypot(nav.x - gx, nav.z - gz) > 0.95)
    )
      nav = a.navigation = null;
    const d = hypot(gx - a.x, gz - a.z);
    const f = min(1.7, max(0, d - reach + 0.06)) / (d || 1);
    let tx = gx,
      tz = gz;
    // Use the same clearance for the final short stride as the goal test.
    // Otherwise a valid doorway endpoint can send the hunter back and forth.
    const width = d <= reach + 0.46 ? 0.31 : 0.5;
    if (
      !nav &&
      (seen === false ||
        !passage(
          a,
          a.x,
          a.z,
          a.x + (gx - a.x) * f,
          a.z + (gz - a.z) * f,
          width,
        ))
    ) {
      // The side aisles only leave one grid cell beside the hearth.
      // A hidden player at the far end needs a tighter last turn in here.
      const nearHall =
        seen === false &&
        halls.some(([x, z]) => abs(x - gx) < 3.3 && abs(z - gz) < 4.9);
      const gap = nearHall ? 1.13 : seen === false ? 2.05 : spacing(a);
      const path = plan(a, gx, gz, reach, chasing, gap);
      nav = a.navigation = {
        x: gx,
        z: gz,
        chasing,
        gap,
        path,
        wait: 0.46,
        waypoint: null,
        check: 0,
      };
    }
    if (nav) {
      if (!nav.waypoint) {
        const path = nav.path;
        if (!path.length) {
          // A completely occupied doorway or bridge can clear as others move.
          if ((nav.wait -= dt) <= 0) a.navigation = null;
          return false;
        }
        let i = max(0, path.length - 9);
        while (
          i < path.length - 1 &&
          !passage(a, a.x, a.z, path[i].x, path[i].z, 0.46, nav.gap)
        )
          i++;
        nav.waypoint = path[i];
        path.length = i;
        nav.check = 0.14;
      }
      tx = nav.waypoint.x;
      tz = nav.waypoint.z;
      // Another actor can walk onto a previously safe shortcut.
      if ((nav.check -= dt) <= 0) {
        nav.check = 0.14;
        const ahead = min(1, 1.1 / (hypot(tx - a.x, tz - a.z) || 1));
        if (
          !passage(
            a,
            a.x,
            a.z,
            a.x + (tx - a.x) * ahead,
            a.z + (tz - a.z) * ahead,
            0.3,
            nav.gap,
          )
        ) {
          a.navigation = null;
          return false;
        }
      }
    }
    const x = a.x,
      z = a.z,
      u = tx - x,
      v = tz - z,
      n = hypot(u, v);
    const scale = min(dt * speed, n) / (n || 1);
    const distance = move(a, u * scale, v * scale, nav?.gap);
    if (distance > 0.00001) a.facing = atan2(a.x - x, a.z - z);
    if (nav) {
      if (hypot(tx - a.x, tz - a.z) < 0.045) {
        nav.waypoint = null;
        if (!nav.path.length) a.navigation = null;
      } else if (distance < 0.45 * speed * dt) {
        a.navigation = null;
      }
    }
    return distance > 0.00001;
  }
  return steer;
}
