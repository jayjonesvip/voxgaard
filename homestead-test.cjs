const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const go=(x,z)=>{Object.assign(player,{x,z});yaw=Math.PI;pitch=-.12;eye=1.65;start();update(0)};
const button=text=>[...$("panel").querySelectorAll('button')].find(b=>b.textContent.includes(text));
const tap=text=>{const b=button(text);check(b&&!b.disabled,text+" unavailable");b.click()};
const reload=()=>{const saved=store.parse(JSON.stringify(store.current));check(saved,"autosave");enterGame(saved)};
window.auditCottage=()=>{
 const old=structuredClone(initial);delete old.homestead;old.layout=10;old.x=3;old.z=14;old.trust=72;
 old.drops=[{kind:"iron",count:2,x:3,z:14}];
 const migrated=store.parse(JSON.stringify(old));check(migrated&&migrated.trust===72&&can(migrated.x,migrated.z)&&can(migrated.drops[0].x,migrated.drops[0].z),"old save");
 for(const bad of [null,{...home,built:2},{...home,built:9,garden:-1},{...home,stock:[2,2,2,2]}])check(!store.parse(JSON.stringify({...initial,homestead:bad})),"reject invalid home");
 flood(0,0);
 for(const [x,z] of [[5,10],[5,13],[5,15],[1,15],[9,14],[12,14]])check(steps[idx(x,z)]>0,"route "+x+","+z);
 go(4.8,15);rest();check(!bedside()&&!paused&&$("rest").hidden,"ruined bed");
 go(5.5,10);check($("talk").textContent.includes("abandoned"),"inspect prompt");
 interact();check(button("Restore").disabled&&!button("Build ·"),"only restoration available");close();
 iron=4;Object.assign(cargo,{timber:20,fieldstone:10,seeds:1,hacksilver:5});interact();tap("Restore");check(iron===3&&home.built===1&&homeFires[1].lit&&!homeFires[2].lit,"roof");
 check($("panel").textContent.includes("At last, a place to call home."),"ownership message");
 check([...$("panel").querySelectorAll("button")].filter(b=>b.textContent.startsWith("Build ·")&&!b.disabled).length===6,"six independent projects");
 close();reload();go(4.8,15);check(bedside()&&!$("rest").hidden,"first repair unlocks rest");interact();
 tap("Build · 4 stone");check(home.built===65&&homeFires[2].lit,"independent path");close();reload();
 check(iron===3&&home.built===65,"path save");interact();
 for(const price of ["3 timber + 1 iron","6 stone","2 timber + 1 seed","3 timber + 5 hacksilver","4 timber + 2 iron"])tap("Build · "+price);
 check(home.built===127&&iron===0&&Object.values(cargo).every(n=>!n)&&homeFires.every(f=>f.lit),"all projects");
 tap("Open storage");const loaves=bread;
 $("panel").querySelectorAll(".storeRow")[1].querySelector("button").click();
 check(bread===loaves-1&&home.stock[1]===1,"deposit");
 close();reload();interact();tap("Open storage");$("panel").querySelectorAll(".storeRow")[1].querySelectorAll("button")[1].click();
 check(bread===loaves&&!home.stock[1],"withdraw");close();
 go(4.8,15);hp=12;check(bedside(),"bed");wake();check(hp===maxHealth(level)&&timeOfDay===6,"rest");
 interact();check(button("Harvest").disabled&&button("Collect").disabled,"no fast forward");close();
 home.garden-=7*3600000;home.trap-=3*86400000;persist();reload();
 go(1,14.5);interact();tap("Harvest");check(bread===loaves+1&&button("Harvest").disabled&&Date.now()-home.garden>=3600000,"garden remainder");
 const bottles=tonic;tap("Collect");check(fish===3&&button("Collect").disabled,"fish cap");
 tap("Brew");check(fish===1&&tonic===bottles+1,"brew");close();reload();interact();check(button("Collect").disabled&&fish===1,"no double collection");close();
 enterGame(initial);check(!home.built&&!homeFires.some(f=>f.lit)&&!bedside(),"new game reset");
};window.viewHome=(mask,x,z,angle,pitchA,hour=11,ui=false)=>{
 if(paused)close();
 enterGame(initial);
 home.built=mask;home.garden=mask&8?Date.now()-86500000:0;home.trap=mask&16?Date.now()-86500000:0;
 showCottage(home);iron=15;fish=3;Object.assign(cargo,{timber:7,fieldstone:5,seeds:1,hacksilver:12});
 Object.assign(player,{x,z});yaw=angle;pitch=pitchA;eye=ground(x,z)+1.65;elapsedDay=((hour+16)%24)*hourSeconds;
 start();update(.016);renderGame();$("hud").hidden=!ui;
 if(!ui){view.visible=false;renderGame();view.visible=true}
};`;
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

    await p.evaluate(() => auditCottage());
    console.log(
      "Homestead upgrades, costs, storage, sleep, offline production, cooking, routes and saves passed",
    );
    const shot = async (name, ...q) => {
      await p.evaluate((args) => viewHome(...args), q);
      await p.screenshot({ path: "views/cottage-" + name + ".png" });
    };
    await shot("before", 0, 3, 5.3, 2.82, 0.075);
    await shot("after", 127, 3, 5.3, 2.82, 0.075, 11);
    await shot("trail-old", 1, -0.1, 8.4, 2.14, -0.12, 16);
    await shot("trail-new", 65, -0.1, 8.4, 2.14, -0.12, 16);
    await shot("hearth", 127, 5.5, 11.07, Math.PI, -0.145, 18);
    await shot("garden", 127, 1, 9.5, 2.93, -0.16, 9);
    await shot("evening", 127, 4.15, 4.78, 2.99, 0.058, 18.9);
    await shot("in", 127, 5.5, 11.97, Math.PI, -0.14, 19);
    await shot("path", 127, 0.17, 7.7, 2.1, -0.13, 18);
    await shot("menu", 1, 5.5, 10.3, Math.PI, 0, 10, true);
    await p.tap("#talk");
    await p.screenshot({ path: "views/cottage-upgrades.png" });

    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
