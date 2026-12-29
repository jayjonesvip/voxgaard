const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  es = require("esbuild");
const probe = `
window.indoor=(x,z,angle,tilt,hour)=>{
  player.x=x;player.z=z;eye=ground(x,z)+1.65;yaw=angle;pitch=tilt;
  t=1.1;timeOfDay=hour;elapsedDay=(hour-8)*hourSeconds;nextPatrolCheck=Infinity;
  life.restore({...life.snapshot(),raid:null,next:5000},hour);
  update(.05);renderGame();
  return [can(x,z),r.getContext().getError()];
};
window.safety=hz=>{
  const assert=(v,msg)=>{if(!v)throw Error(msg)};
  const friend=actors.find(a=>a.friend && a.id===0),b=patrol[0],other=patrol[1];
  Object.assign(player,{x:0,z:0});
  for (const a of actors) a.life=a.full;
  const older=snapshot();
  older.layout=4;older.brokenCrates=13;older.pests[2]=1.75;
  older.x=-8.05;older.z=-23.25;
  const restored=openStore(actors,can,canRestore).parse(JSON.stringify(older));
  assert(restored && can(restored.x,restored.z,.3) && restored.brokenCrates===13 &&
      restored.pests[2]===1.75 && hypot(older.x-restored.x,older.z-restored.z)<1.5,"save on bed");
  let rooms=0;
  for(const [x,z] of hearths) {
    for(const side of [-1,1]) {
      assert(!can(x+2*side,z-2),"bed collision");
      for(let k=-3.25;k<=2;k+=.125)assert(can(x+side,z+k,.37),"blocked aisle");
    }
    rooms++;
  }
  const before=life.snapshot();
  for(const a of actors)a.life=0;
  const reset=(x,z,u,v)=>{
    life.restore(before,8);
    other.life=0;
    Object.assign(friend,{x,z,life:42,heading:0});
    Object.assign(b,{x:u,z:v,life:62,awake:false,raiding:false});
  };
  const step=(n,check=()=>{})=>{
    for(let i=0;i<n;i++){
      const hazard=life.threat(friend,1/hz);
      const walking=life.routine(friend,1/hz,8,i/hz,hazard,false);
      pose(friend,walking,friend.heading,1/hz);
      life.work(friend,i/hz);
      assert(can(friend.x,friend.z),"ran through furniture");
      check(hazard);
    }
  };
  const distTo=b=>hypot(friend.x-b.x,friend.z-b.z);
  reset(-4.15,-7.2,-2,-7.2);
  step(hz,()=>assert(friend.activity==="taking shelter" &&
    friend.gear.every(item=>!item.visible),"kept working near sentry"));
  const initialGain=distTo(b)-2.15;
  assert(initialGain>1.1,"loom trapped worker "+initialGain);
  step(hz*8,()=>assert(distTo(b)>3.2,"turned into sentry"));
  assert(friend.activity==="taking shelter","forgot sentry at loom");
  b.life=0;step(15*hz);
  assert(friend.activity==="weaving" && friend.gear[0].visible,"didn't resume "+[friend.x,friend.z,friend.activity]);
  reset(-7.15,-19.1,-9.45,-19.1);
  assert(!life.threat(friend,.05),"saw through wall");
  reset(-6,-18.39,-6,-16.3);
  assert(life.threat(friend,.05)===b,"missed open door");
  step(hz);
  assert(distTo(b)>3.25,"failed to get away from doorway "+distTo(b));
  reset(0,-11,0,-8.4);
  Object.assign(other,{life:80,x:0,z:-12.8});
  assert(life.threat(friend,.05)===other,"missed closest attacker");
  step(hz,()=>{
    assert(distTo(b)>=1.7 && distTo(other)>=1.7,"ran into a second attacker");
  });
  assert(min(distTo(b),distTo(other))>3.2,"caught between two Vikings");
  reset(.13,-13.6,-3.83,-14.12);
  b.raiding=true;
  let minGap=Infinity;
  step(7*hz,()=>{minGap=min(minGap,distTo(b))});
  assert(friend.alarm.shelter[1]===5.35,"failed to choose other door");
  assert(minGap>3.6,"crossed blocked route "+minGap);
  const shelter=[friend.x,friend.z];b.x=-30;
  step(25*hz);
  assert(friend.activity==="weaving","failed to resume after retreat "+[shelter,friend.x,friend.z,friend.activity]);
  reset(-4.15,-7.2,-2.6,-7.2);
  step(4);
  life.restore(before,8);
  assert(!friend.alarm&&!friend.fleeing&&!friend.navigation,"stale danger");
  return {rooms,initialGain,minGap};
};
window.overlaps=()=>{
  const obstructions=[],matrix=new T.Matrix4(),p=new T.Vector3(),s=new T.Vector3(),q=new T.Quaternion();
  for(const obj of scene.children){
    if(!obj.isInstancedMesh||!obj.geometry.attributes.finish)continue;
    for(let j=0;j<obj.count;j++){
      if(obj.geometry.attributes.finish.getZ(j)!==3)continue;
      obj.getMatrixAt(j,matrix);
      matrix.decompose(p,q,s);
      for(const [x,z] of hearths)
        if(abs(p.x-x)<2.55+s.x/2 && abs(p.z-z)<3.99+s.z/2 && p.y-s.y/2<ground(x,z)+4.8)
          obstructions.push([x,z,...p.toArray(),...s.toArray()].map(v=>+v.toFixed(2)));
    }
  }
  return obstructions;
};
`;
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      offline: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.setContent(
      fs.readFileSync("index.html", "utf8").split("<script>")[0],
    );
    const js = es.buildSync({
      stdin: {
        resolveDir: process.cwd(),
        contents:
          fs
            .readFileSync("game.js", "utf8")
            .replace(/requestAnimationFrame\(frame\);?\s*$/, "") + probe,
      },
      bundle: true,
      write: false,
      loader: { ".mp3": "base64" },
    }).outputFiles[0].text;
    await p.addScriptTag({ content: js });

    assert.deepEqual(await p.evaluate(() => window.overlaps()), []);
    const model = JSON.parse(fs.readFileSync("models/Woman.bbmodel", "utf8"));
    const worker = require("./models.mjs").figure(
      true,
      undefined,
      undefined,
      null,
      0,
    );
    assert.equal(model.elements.length, Object.values(worker).flat().length);
    assert.equal(model.outliner.length, 5);
    assert(model.textures[0].source.startsWith("data:image/png"));
    fs.mkdirSync("views", { recursive: true });
    for (const [id, w, ...args] of [
      ["voxinga", 390, -3.81, 1.14, -0.179, -0.254, 9.4],
      ["astravox", 390, -2.19, -5.08, -0.811, -0.237, 8.26],
      ["bed", 390, -6.95, -21.83, -0.46, -0.236, 11],
      ["pot", 390, -6, -18.7, 0.005, -0.244, 21],
      ["hall", 1060, -6.26, -18.36, 0.084, -0.179, 18],
      ["peak", 1060, 7.96, -124.27, -0.272, -0.14, 10],
    ]) {
      await p.setViewportSize({ width: w, height: w === 390 ? 844 : 640 });
      await p.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
      const test = await p.evaluate((args) => window.indoor(...args), args);
      assert.deepEqual(test, [true, 0]);
      await p.screenshot({ path: "views/home-" + id + ".png" });
    }
    for (const hz of [20, 60])
      console.log(hz, await p.evaluate((hz) => window.safety(hz), hz));
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
