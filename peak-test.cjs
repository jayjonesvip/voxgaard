const { chromium } = require("playwright-core"),
  es = require("esbuild"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);
const first=snapshot();
const step=n=>{for(let i=0;i<n;i++)update(1/60)};
const at=(x,z,tilt=0,angle=0)=>{
  player.x=x;player.z=z;yaw=angle;pitch=tilt;eye=ground(x,z)+1.65;
  update(0);renderGame();
};
window.peakCheck=()=>{
  const bad=[],crossings=[],access=[];
  start();nextPatrolCheck=Infinity;
  for(let x=-2;x<=2;x++){
    player.x=x;player.z=-82;
    for(let n=0;n<280;n++)move(player,0,-.115);
    crossings.push(+player.z.toFixed(1));
    for(let n=0;n<280;n++)move(player,0,.115);
    crossings.push(+player.z.toFixed(1));
  }
  player.x=0;player.z=0;flood(0,0);
  for(let x=-2;x<=2;x++)for(let z=-83;z>=-106;z--){
    if(!can(x,z,.3)||steps[idx(x,z)]<0||Math.abs(ground(x,z)-ground(x,z-1))>.5)bad.push([x,z]);
  }
  const dens=pests.animals.map(a=>[a.x,a.z]);
  for(let [x,z] of dens){
    if(!can(x,z,.35)||steps[idx(Math.round(x),Math.round(z))]<0)access.push([x,z]);
  }
  const migrated=store.parse(JSON.stringify({...first,layout:3,x:0,z:-63,xp:105,level:2,trust:61,actors:first.actors.slice(0,17),pests:undefined}));
  return {bad,crossings,access,migrated:migrated?.actors.length===actors.length&&migrated.xp===105&&migrated.z===-63&&migrated.trust===61};
};
window.axe=(guarded,tier)=>{
  enterGame(first);start();guard=guarded;armor=tier;
  at(0,-31.2,-.12);
  const foe=actors[0];
  foe.wait=0;
  for(let i=0;i<120&&hp===100&&!parried;i++)step(1);
  step(5);renderGame();
  return [hp,!!parried,$("flash").classList.contains("struck"),$("lostAmount").textContent,camera.rotation.z];
};
window.recover=()=>{
  step(59);renderGame();
  return [yaw,pitch,$("flash").classList.contains("struck"),camera.rotation.z];
};
window.stage=(i)=>{
  enterGame(first);const a=pests.animals[i];
  const angle=.38;
  at(a.x-sin(angle)*1.98,a.z+cos(angle)*1.98,-.57,angle);
  return [a.name,$("quarry").textContent,!$("quarry").hidden];
};
window.sweep=(i,cap)=>{
  const a=pests.animals[i];
  if(cap)trust=99;
  const villager=actors[3];villager.x=a.x;villager.z=a.z-.23;
  strike();step(16);
  if(a.returnAt)throw Error("Hit too soon");
  step(6);renderGame();
  const k=a.returnAt;
  const result=[trust,k>elapsedDay,kills,xp,iron,villager.life];
  const saved=store.parse(JSON.stringify(snapshot()));
  if(!saved)throw Error("Save rejected");
  enterGame(saved);
  step(60);
  strike();step(34);
  const restored=a.returnAt===k && !a.group.visible && trust===result[0] && villager.life===42;
  elapsedDay=k+1;step(1);
  const cooldown=!a.group.visible;
  player.z=10;player.x=-30;step(1);
  return {result,restored,cooldown,respawn:a.returnAt===0};
};
window.roam=()=>{
  const positions=pests.animals.map(a=>[a.x,a.z]);
  for(const a of pests.animals){
    player.x=a.x;player.z=a.z+4;
    for(let f=0;f<75;f++)pests.tick(.04,f*.04,elapsedDay,0,0);
  }
  return pests.animals.map((a,i)=>[i,dist(a.x,a.z,...positions[i]),can(a.x,a.z,.25)]);
};
window.saveOnMountain=()=>{
 enterGame(first); at(0,-117,-.15);const state=store.parse(JSON.stringify(snapshot()));
 enterGame(state);
 return [player.z,eye,$("place").textContent,actors.filter(a=>a.town===3&&a.life>0).length,r.getContext().getError()];
};
`;
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 800 },
      isMobile: true,
      hasTouch: true,
      offline: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("http://voxgaard.test/", (r) =>
      r.fulfill({
        contentType: "text/html",
        body: fs.readFileSync("index.html", "utf8").split("<script>")[0],
      }),
    );
    await p.goto("http://voxgaard.test/");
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
    const snap = (id) => p.screenshot({ path: "views/peak-" + id + ".png" });
    const walk = await p.evaluate(() => window.peakCheck());
    console.log(walk);
    const injury = await p.evaluate(() => window.axe(false, 0));
    await snap("hit");
    const recover = await p.evaluate(() => window.recover());
    const block = await p.evaluate(() => window.axe(true, 0));
    await snap("block");
    const armor = await p.evaluate(() => window.axe(false, 2));
    const roaming = await p.evaluate(() => window.roam());
    console.log({
      injury,
      recover,
      block,
      armor,
      still: roaming.filter(([, d, c]) => d < 0.01 || !c),
    });
    for (const [id, name, expected] of [
      [0, "Rat", 52],
      [12, "Snake", 53],
      [12, "Snake", 100],
    ]) {
      const [type, raw, visible] = await p.evaluate((i) => window.stage(i), id);
      console.log(type, raw, visible);
      if (expected !== 100) await snap(name.toLowerCase());
      const outcome = await p.evaluate(
        ([i, cap]) => window.sweep(i, cap),
        [id, expected === 100],
      );
      console.log(outcome);
      assert.equal(type, name);
      assert(visible);
      assert.deepEqual(outcome.result, [expected, true, 0, 0, 0, 42]);
      assert(outcome.restored && outcome.cooldown && outcome.respawn);
    }
    const restored = await p.evaluate(() => window.saveOnMountain());
    assert.deepEqual(restored, [-117, 19.15, "Eagle’s Peak", 3, 0]);
    assert.deepEqual(walk.bad, []);
    assert.deepEqual(walk.access, []);
    assert(
      walk.migrated &&
        walk.crossings.every((z, i) => (i % 2 ? z === -82 : z < -113)),
    );
    assert(roaming.every(([, d, c]) => d > 0.01 && c));
    assert.deepEqual(injury.slice(0, 4), [87, false, true, "−13"]);
    assert(Math.abs(injury[4]) > 0.02);
    assert.deepEqual(recover, [0, -0.12, false, 0]);
    assert.deepEqual(block.slice(0, 3), [100, true, false]);
    assert.deepEqual(armor.slice(0, 4), [92, false, true, "−8"]);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
