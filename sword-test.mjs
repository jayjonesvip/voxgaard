import * as T from "three";
import assert from "node:assert/strict";
import {
  swordRig,
  contactTime,
  chainTime,
  attackDuration,
} from "./swordplay.js";

// Project the actual weapon hierarchy, independently of the world camera.
const rig = swordRig(new T.Scene(), (items, parent) => {
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial(),
    items.length,
  );
  if (parent.name.endsWith(" sleeve"))
    mesh.userData.cloth = items.find((box) => box[1] < -20);
  parent.add(mesh);
  return mesh;
});
for (const [width, height] of [
  [320, 704],
  [390, 844],
  [390, 712],
  [768, 1024],
  [1280, 760],
  [1920, 1080],
  [1774, 741],
  [3840, 1080],
]) {
  const ratio = width / height;
  const camera = new T.PerspectiveCamera(90, ratio, 0.02, 10);
  const sleeves = ["Sword sleeve", "Shield sleeve"].map((name) =>
    rig.root.getObjectByName(name),
  );
  // The shoulder end of each sleeve must stay outside the camera view.
  function checkSleeves() {
    for (const arm of sleeves) {
      const [, y, , w, h, d] = arm.children[0].userData.cloth;
      for (const x of [-w / 2, w / 2]) {
        for (const z of [-d / 2, d / 2]) {
          const tip = arm.localToWorld(new T.Vector3(x, y - h / 2, z));
          if (tip.z >= -camera.near) continue;
          tip.project(camera);
          assert(
            Math.abs(tip.x) > 1 || Math.abs(tip.y) > 1,
            arm.name + " ends on screen at " + width + "x" + height + " " + tip.toArray(),
          );
        }
      }
    }
  }
  const point = (y) =>
    rig.steel.localToWorld(new T.Vector3(0, y, 0)).project(camera);
  const pose = (
    t,
    side = 1,
    linked = false,
    landed = false,
    frame = 1 / 60,
  ) => {
    rig.animate(frame, t, ratio, side, linked, landed, 0, 0, 0, 0);
    checkSleeves();
    const p = point(16.5);
    assert(Number.isFinite(p.x + p.y + p.z) && Math.abs(p.z) < 1);
    return p;
  };
  const rest = pose(attackDuration);
  // Follow the shield grip with the actual left hand through every pose.
  const left=rig.root.getObjectByName("Shield hand");
  for(const raise of [0,.15,.5,.85,1]){
    for(const swing of [attackDuration,contactTime,chainTime]){
      rig.animate(1/60,swing,ratio,1,false,false,0,1.7,2,raise,raise===1?.26:0);
      checkSleeves();
      const handle=rig.shield.localToWorld(new T.Vector3(0,0,3));
      assert(handle.distanceTo(left.getWorldPosition(new T.Vector3()))<1e-6,"lost shield grip");
      assert(left.visible&&rig.shield.visible);
    }
  }
  const stridePose = (phase,run) => {
    rig.animate(1/60,attackDuration,ratio,1,false,false,0,phase,0,0,0,false,run);
    checkSleeves();
    return [rig.steel.parent.position.y,rig.shield.position.y];
  };
  const stride = run => {
    const a=stridePose(Math.PI/2,run),b=stridePose(-Math.PI/2,run);
    return [a[0]-b[0],b[1]-a[1]];
  };
  const walk=stride(0),run=stride(1);
  for(let i=0;i<2;i++)assert(run[i]>walk[i] && walk[i]>0,"opposing arm drive");
  const bracePose = (raise, recoil) => {
    rig.animate(1/60,attackDuration,ratio,1,false,false,0,0,0,raise,recoil);
    return [-5,0,5].map(y=>rig.shield.localToWorld(new T.Vector3(0,y,0)));
  };
  const idle = bracePose(0,0);
  const held = bracePose(1,0);
  const hit = bracePose(1,0.22);
  assert(held[0].z < held[2].z, "bottom rim should point toward the attacker");
  assert(held[0].y > idle[0].y && held[2].y > 0, "guard should cover the front");
  assert(Math.abs(held[1].clone().project(camera).x) < 0.2, "guard off centre");
  assert(hit[1].z > held[1].z && hit[0].y > held[0].y, "missing impact recoil");
  assert(held[1].distanceTo(bracePose(1,0)[1]) < 1e-6, "guard did not settle");
  pose(attackDuration);
  const horn = rig.root.getObjectByName("Tonic horn");
  rig.drink();
  for (let k = 1; k <= 98; k++) {
    assert(
      rest.distanceTo(pose(attackDuration)) < 0.00001,
      "Drinking moved the sword",
    );
    if (k < 29 || k > 65) continue;
    assert(horn.visible);
    // The lip, terminal and lowest bend should all fit on a portrait screen.
    for (const coords of [
      [0, 4.55, 0],
      [6.65, -0.61, 0],
      [3.52, -3.85, 0],
    ]) {
      const projected = horn
        .localToWorld(new T.Vector3(...coords))
        .project(camera);
      assert(
        projected.toArray().every((v) => Math.abs(v) < 1),
        "Horn cropped during sip",
      );
    }
  }
  assert(!horn.visible);
  for (const side of [1, -1]) {
    const linked = side === -1;
    pose(0.187, side, linked);
    assert(point(-4).y > 0.3, "The hand must rise before the swipe");
    assert(pose(contactTime - 0.045, side, linked).x * side > 0);
    const edge = pose(contactTime, side, linked, true);
    assert(
      Math.abs(edge.x) * width < 0.01 && Math.abs(edge.y) * height < 0.01,
      "Contact should cross the reticle",
    );
    assert(pose(contactTime + 0.065, side, linked, true).x * side < 0);
    const end = pose(chainTime, side, linked, true);
    assert(
      end.distanceTo(pose(0, -side, true)) < 0.00001,
      "Grip jumped between cuts",
    );
    assert(
      rest.distanceTo(pose(attackDuration, side, linked)) < 0.00001,
      "Recovery missed idle pose",
    );
    for (const fps of [20, 30, 60, 90]) {
      for (let n = 0; n <= Math.ceil(attackDuration * fps); n++) {
        const t = n / fps;
        pose(t, side, linked, t >= contactTime, 1 / fps);
        assert(point(36).toArray().every(Number.isFinite));
      }
    }
  }
}
console.log(
  "Tonic horn, sword lift, both cuts, center contact, chained swings, recovery and sleeve coverage passed at eight viewport sizes.",
);
