const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
const host=actors.find(a=>a.friend&&a.id===0),foe=patrol[0];
window.faceChecks=()=>{
 const rig=host.faceRig,attr=host.parts.body.instanceMatrix;
 rig.show("calm",1,2);
 const initialVersion=attr.version;
 rig.show("calm",1,2);
 rig.show("angry",2,24);
 if(attr.version!==initialVersion)throw Error("unchanged or distant pose was uploaded");
 for(let j=0;j<180;j++)rig.show("welcome",j/30,2);
 if(attr.version<initialVersion+3)throw Error("missing blink");
 for(const a of [host,foe]){
  if(a.faceRig.brows.length!==2)throw Error("brow count");
  for(const name of ["angry","wary","hunt","chat","afraid","laugh","sleep","hurt","snarl","yell","calm","welcome"]){
   a.faceRig.show(name,5,2);
   if(!a.parts.body.instanceMatrix.array.every(Number.isFinite))throw Error(name);
  }
 }
};
window.pose=(name)=>{
 const house=name==="hall",enemy=["snarl","yell","hurt","laugh","sleep"].includes(name);
 Object.assign(player,{x:house?-.1:0,z:house?-10.5:-8.14}); yaw=house?-.69:0; pitch=house?.195:-.19;eye=ground(player.x,player.z)+1.65;
 t=6.33;timeOfDay=9.8;elapsedDay=22.5;trust=85;hud();
 Object.assign(host,{x:enemy||house?4:0,z:-10,y:0,heading:0,personalTrust:name==="angry"?85:100,fright:name==="afraid"?3:0});
 if(name==="snarl")spawn(0,-10,.94,-1,rankAt(2),foe);
 if(enemy){foe.wind=name==="snarl"?.57:name==="yell"?.22:0;foe.attackYaw=0;foe.hit=name==="hurt"?.23:0;foe.duty=name==="sleep"?"nap":name==="laugh"?"toast":null;foe.awake=name!=="sleep"&&name!=="laugh"}
 update(0);const a=enemy?foe:host;a.group.rotation.y=0;renderGame();
 if(r.getContext().getError())throw Error("GL");
 return house?hearths[0]:a.faceRig.mood;
}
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
    await p.goto(
      require("node:url").pathToFileURL(
        require("node:path").resolve("README.md"),
      ).href,
    );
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

    const shot = (name) =>
      p.screenshot({ path: "views/face-" + name + ".png" });

    for (const name of [
      "hall",
      "welcome",
      "angry",
      "afraid",
      "snarl",
      "yell",
      "hurt",
      "laugh",
      "sleep",
    ]) {
      const result = await p.evaluate((n) => pose(n), name);
      console.log(name, result);
      if (name !== "sleep") await shot(name);
      if (name !== "hall") assert.equal(result, name);
    }
    await p.evaluate(() => faceChecks());
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
