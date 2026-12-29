const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  es = require("esbuild"),
  fs = require("node:fs");
const probe = `
const cup=view.getObjectByName("Tonic horn"),host=actors.find(a=>a.friend&&a.id===0),foe=patrol[0];
const position=(x,z,a,b,h)=>{
 noticeTime=0;$('notice').textContent='';player.x=x;player.z=z;yaw=a;pitch=b;eye=ground(x,z)+1.65;
 timeOfDay=h;elapsedDay=(h-8)*hourSeconds;nextPatrolCheck=Infinity;
 life.restore({...life.snapshot(),raid:null,next:5000},h);
};
window.prepare=()=>{
 position(0,-6.81,0,-.085,15.9);
 hp=21;tonic=2;t=3;hud();update(0);renderGame();
};
window.showSip=(n)=>{
 for(let k=0;k<n;k++)update(1/60);
 renderGame();
 return [hp,tonic,cup.visible,r.getContext().getError()];
};
window.feast=(phase)=>{
 position(-5.13,-18.05,-1.04,-.275,20.67);
 Object.assign(host,{x:-7.64,z:-19.15,y:0,heading:Math.PI/2});
 t=phase;
 for(let i=0;i<8;i++)update(.025);
 renderGame();
 const rim=host.horn.localToWorld(new T.Vector3(0,4.54,0));
 host.group.worldToLocal(rim);
 return [can(player.x,player.z),host.horn.visible,host.activity,rim.toArray(),r.getContext().getError()];
};
window.helmet=(n,attack)=>{
 position(0,-6.15,0,-.19,9.8);
 spawn(0,-9.23,.94,-1,rankAt(n),foe);
 t=6.33;foe.wind=attack?.34:0;
 update(0);renderGame();
 return [foe.rank.name,foe.rank.horns??null,foe.parts.body.count,r.getContext().getError()];
};

window.quickChecks=()=>{
 const check=(ok,why)=>{if(!ok)throw Error(why)};
 const reset=()=>{guard=false;raise=cool=0;rig.reset();hp=10;tonic=1;};
 reset();
 hp=maxHealth(level);use(2);window.showSip(24);
 check(!cup.visible&&tonic===1,"full health consumed tonic");
 hp=10;tonic=0;use(2);window.showSip(24);
 check(!cup.visible&&hp===10,"empty horn");
 reset();use(2);window.showSip(26);
 check(cup.visible,"no sip before guard");
 guard=true;window.showSip(2);
 check(shield.visible&&!cup.visible&&hp===65&&tonic===0,"block should interrupt without affecting healing");
 reset();use(2);window.showSip(36);strike();window.showSip(3);
 check(!cup.visible&&cool>0&&hp===65&&tonic===0,"attack should interrupt without affecting healing");
 reset();use(2);window.showSip(29);
 rig.reset();window.showSip(2);check(!cup.visible,"reset while drinking");
 started=false;
};
import {OBB} from "three/addons/math/OBB.js";
window.axeRoom=()=>{
 const m=new T.Matrix4();
 const bounds=(part,i)=>{
   part.getMatrixAt(i,m);
   m.premultiply(part.matrixWorld);
   return new OBB(new T.Vector3(),new T.Vector3(.5,.5,.5)).applyMatrix4(m);
 };
 let poses=0;
 for(const lvl of [2,5,8]){
   const rank=rankAt(lvl);
   spawn(0,-9.23,.94,-1,rank,foe);
   const boxes=figure(false,0xb64b18,rank.coat,rank).body;
   const first=boxes.findIndex(b=>b[0]===-4.13);
   if(first<0)throw Error("Missing horn socket");
   const {body,axe}=foe.parts;
   for(const hit of [0,.145])for(const step of [-pi/2,0,pi/2])for(let i=0;i<=144;i++){
     foe.wind=rank.wind*max(0,1-i/100);
     foe.recovery=i>100?(145-i)*.01:0;
     foe.hit=hit;foe.step=step;
     pose(foe,true,0,0);foe.group.updateMatrixWorld(true);
     const horns=[];
     for(let k=first;k<boxes.length&&boxes[k][0]<-4;k++)horns.push(bounds(body,k));
     if(horns.length<9)throw Error("Missing horn segments");
     for(let j=0;j<axe.count;j++){
       const tool=bounds(axe,j);
       if(horns.some(h=>h.intersectsOBB(tool)))throw Error("Axe hits helmet "+[lvl,hit,step,i,j]);
     }
     poses++;
   }
 }
 return poses;
};
window.villagerChecks=()=>{
 const look=(h,danger)=>{
   host.alarm=danger?{enemy:foe,shelter:[-7.64,-7.15,1]}:null;
   life.routine(host,0,h,t,null,false);
   life.work(host,t);
   return host.horn.visible;
 };
 return [look(21,true),look(9,false),look(21,false),host.gear.some(i=>i.visible)];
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

    await p.evaluate(() => window.prepare());
    await p.tap('[aria-label="Drink tonic"]');
    for (const [name, n] of [
      ["raise", 29],
      ["tip", 17],
      ["drink", 9],
      ["lower", 44],
    ]) {
      assert.deepEqual(await p.evaluate((n) => window.showSip(n), n), [
        76,
        1,
        name !== "lower",
        0,
      ]);
      await p.screenshot({ path: "views/horn-" + name + ".png" });
    }
    await p.evaluate(() => window.quickChecks());
    for (const [name, n] of [
      ["hall", 0.48],
      ["toast", 1.61],
      ["sip", 2.33],
    ]) {
      const [ok, visible, action, rim, err] = await p.evaluate(
        (n) => window.feast(n),
        n,
      );
      assert.deepEqual([ok, visible, action, err], [true, true, "resting", 0]);
      if (name === "sip")
        assert(Math.hypot(rim[0], rim[1] - 13.91, rim[2] - 3.25) < 0.9);
      await p.screenshot({ path: "views/horn-" + name + ".png" });
    }
    assert.deepEqual(await p.evaluate(() => window.villagerChecks()), [
      false,
      false,
      true,
      false,
    ]);
    for (const [name, lvl, a] of [
      ["raider", 2, false],
      ["jarl", 5, false],
      ["attack", 5, true],
    ]) {
      const [rank, horns, count, gl] = await p.evaluate(
        ([l, a]) => window.helmet(l, a),
        [lvl, a],
      );
      assert.deepEqual(
        [rank, horns, gl],
        lvl === 2 ? ["Raider", "iron", 0] : ["Jarl", "gilt", 0],
      );
      const model = JSON.parse(
        fs.readFileSync("models/" + rank + ".bbmodel", "utf8"),
      );
      assert.equal(
        model.outliner.find((g) => g.name === "body").children.length,
        count,
      );
      await p.screenshot({ path: "views/horn-" + name + ".png" });
    }
    for (const [lvl, style] of [
      [1, null],
      [3, null],
      [4, null],
      [6, null],
      [8, "gilt"],
    ])
      assert.equal(
        (await p.evaluate((l) => window.helmet(l, false), lvl))[1],
        style,
      );
    assert.equal(await p.evaluate(() => window.axeRoom()), 2610);
    assert.deepEqual(errors, []);
    console.log(
      "Tonic, combat interruption, evening horns, ranks and exported models passed",
    );
  } finally {
    await b.close();
  }
})();
