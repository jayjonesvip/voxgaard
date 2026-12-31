import * as T from "three";
import { supplyModels, fishModel } from "./supplies";
import { maxCatch } from "./economy.mjs";

// All coordinates are in the boat's frame. Both piers use the same pose.
export function ferryProps(mesh, boat, man) {
  const catchPile = new T.Group();
  catchPile.name = "Jayvox’s catch";
  boat.add(catchPile);
  catchPile.position.set(0.54, 0.69, -0.82);
  // A raised catch box behind the rower, clear of the oars and mooring posts.
  mesh(
    [
      [0, -0.28, 0, 0.54, 0.53, 0.66, 0x704124],
      ...[-0.45, -0.16].map((y) => [0, y, 0, 0.56, 0.056, 0.68, 0x39353b]),
      [0, 0, 0, 0.59, 0.06, 0.71, 0x985331],
      ...[-1, 1].flatMap((s) => [
        [s * 0.294, 0.073, 0, 0.04, 0.18, 0.75, 0x673518],
        [0, 0.073, s * 0.354, 0.59, 0.17, 0.034, 0xb1773f],
        [s * 0.27, 0.16, 0.35, 0.064, 0.028, 0.064, 0xcb9549],
      ]),
    ],
    catchPile,
    false,
  );
  const fish = Array.from({ length: maxCatch }, (_, i) => {
    const f = mesh(fishModel, catchPile, false);
    f.name = "Caught fish";
    f.scale.setScalar(0.038);
    f.rotation.set(-Math.PI / 2, 0, (i % 2 ? -1 : 1) * (1.39 + 0.09 * (i % 3)));
    f.position.set(
      i % 2 ? 0.11 : -0.11,
      0.095 + Math.floor(i / 2) * 0.117,
      ((i % 3) - 1) * 0.043,
    );
    return f;
  });
  function catchCount(count) {
    catchPile.visible = count > 0;
    for (let i = 0; i < fish.length; i++) fish[i].visible = i < count;
  }

  // Leather coin pouch with a brass clasp at the ferryman's hip.
  mesh(
    [
      [0.365, 0.545, 0.49, 0.226, 0.225, 0.133, 0x62341e],
      [0.365, 0.587, 0.56, 0.218, 0.106, 0.056, 0x945025],
      [0.365, 0.543, 0.598, 0.058, 0.054, 0.019, 0xe2a74a],
    ],
    boat,
  );
  const palm = mesh(
    [
      [0, 0, 0, 0.262, 0.125, 0.258, 0x905336],
      ...[-0.099, -0.033, 0.033, 0.099].flatMap((x) => [
        [x, 0.019, -0.152, 0.061, 0.102, 0.116, 0xac6842],
        [x, 0.056, -0.21, 0.062, 0.093, 0.072, 0xbe7c50],
      ]),
      [-0.134, 0.068, 0.023, 0.086, 0.102, 0.164, 0xbb734b, 0.26],
      [0, -0.022, 0.19, 0.235, 0.17, 0.21, 0x693826],
      [0, -0.025, 0.224, 0.249, 0.185, 0.044, 0xbd873a],
      [0, -0.034, 0.376, 0.249, 0.194, 0.223, 0x834023],
      [0, -0.04, 0.49, 0.286, 0.22, 0.066, 0x606976],
      [0, -0.048, 1.27, 0.286, 0.225, 1.5, 0x463840],
    ],
    boat,
    false,
  );
  const silver = mesh(supplyModels.hacksilver, boat, false);
  silver.name = "Ferry payment";
  palm.rotation.set(0.37, 0.42, 0);
  const target = new T.Vector3(),
    grip = new T.Vector3();
  const arm = man.parts.off;
  function reset() {
    palm.visible = silver.visible = false;
    arm.rotation.y = arm.rotation.z = 0;
    man.parts.body.rotation.x = 0;
  }
  reset();
  catchCount(0);
  function exchange(camera, t, u) {
    const ramp = (a, b) => T.MathUtils.smoothstep(u, a, b);
    const offer = ramp(0, 0.41) - ramp(0.76, 1.28),
      take = ramp(0.52, 0.73);
    const reach = ramp(0.15, 0.65) - ramp(0.79, 1.27);
    const nod = ramp(1.13, 1.43) - ramp(1.47, 1.82);
    const pocket = ramp(0.8, 1.28);
    man.face.show("welcome", t, 1);
    man.parts.body.rotation.x = 0.07 * reach + 0.17 * nod;
    arm.rotation.set(
      -0.46 - 0.54 * reach - 0.19 * (1 - ramp(0, 0.2)) - 0.19 * ramp(1.5, 1.9),
      -0.19 * reach,
      -0.08 * pocket * (1 - ramp(1.4, 1.87)),
    );
    palm.visible = offer > 0;
    palm.position.set(
      0.34 + 0.31 * (1 - offer),
      0.724 - 0.57 * (1 - offer),
      0.904 + 0.55 * (1 - offer),
    );
    silver.visible = u > 0 && u < 1.32;
    silver.scale.setScalar(0.016 * (1 - ramp(1.12, 1.32)));
    silver.position.copy(palm.position);
    silver.position.y += 0.136;
    silver.position.z -= 0.045;
    // Attach the silver to the reaching hand, then tuck it into the pouch.
    grip
      .set(0, -4.76, 2.7)
      .applyEuler(arm.rotation)
      .add(arm.position)
      .multiplyScalar(man.g.scale.x)
      .add(man.g.position);
    grip.z += 0.113;
    grip.y -= 0.08;
    grip.lerp(target.set(0.365, 0.643, 0.55), pocket);
    silver.position.lerp(grip, take);
    silver.rotation.set(0.22 + 0.57 * pocket, 0.42 + 0.9 * take, 0.1);
    camera.position.copy(
      boat.localToWorld(target.set(0.16, 1.57, 1.97 - 0.11 * reach)),
    );
    camera.lookAt(
      boat.localToWorld(target.set(0.06, 1.045 - 0.084 * reach, 0.54)),
    );
    camera.updateMatrixWorld();
  }
  return { catchCount, exchange, reset };
}
