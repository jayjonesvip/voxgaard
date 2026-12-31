const { chromium } = require("playwright-core"),
  es = require("esbuild"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);
initial=snapshot();
const check=(yes,msg)=>{if(!yes)throw Error(msg)};
const advance=(s)=>{for(let f=0;f<Math.round(s*20);f++)update(.05)};
window.elderCheck=(n,score)=>{
 enterGame(initial);
 const elder=actors.find(a=>a.id===n);
 for(const a of patrol)if(dist(elder.x,elder.z,a.x,a.z)<10)a.life=0;
 trust=score;
 player.x=elder.x+2.3;player.z=elder.z+.09;yaw=-Math.PI*.5;pitch=-.19;
 eye=ground(player.x,player.z)+1.65;hud();update(0);renderGame();
 return [near?.id,can(player.x,player.z),r.getContext().getError()];
};
window.longDay=()=>{
 enterGame(initial);start();
 life.restore({...life.snapshot(),next:1e6,raid:null},8);
 nextPatrolCheck=Infinity;
 const seen=new Set(),all=patrol.map(()=>new Set());
 const drinker=patrol[2];drinker.life-=30;
 for(let sec=0;sec<600;sec++){
  advance(1);
  for(const a of patrol){
    seen.add(a.duty);all[a.number].add(a.duty);
    check(can(a.x,a.z,0),"Blocked "+a.name+" "+a.duty);
    check(Number.isFinite(a.facing),"Invalid heading");
  }
  if(sec%10===9)check(store.parse(JSON.stringify(snapshot())),"Invalid save at "+sec);
  if(sec===36)check(drinker.tonicDay===0 && drinker.life===drinker.full-5,"Tonic "+drinker.life+"/"+drinker.full);
  if(sec===161)check(patrol.some(a=>a.duty==="game"&&a.kit?.board?.visible),"No game");
 }
 check(new Set(patrol.map(a=>a.name)).size===10 && all.every(s=>s.size>=9),"Missing routines");
 return [[...seen].sort(),all.map(s=>s.size),hp];
};
window.campCheck=()=>{
 enterGame(initial);start();nextPatrolCheck=Infinity;
 life.restore({...life.snapshot(),next:1e6,raid:null},8);
 advance(154);
 player.x=.6;player.z=-27.53;eye=ground(player.x,player.z)+1.65;
 yaw=.26;pitch=-.17;
 advance(.25);
 const a=patrol[0], b=patrol[1];
 const playing=()=>!a.awake&&!b.awake&&a.duty==="game"&&b.duty==="game"&&a.kit.board.visible;
 check(playing(),"No match at north camp");
 const saved=store.parse(JSON.stringify(snapshot()));
 enterGame(saved);
 advance(.15);renderGame();
 check(playing(),"Reload interrupted board game");
 check(!a.tag.hidden||!b.tag.hidden,"Missing caption");
 return a.name;
};
window.raidCheck=()=>{
 enterGame(initial);start();nextPatrolCheck=Infinity;
 check(life.launch()&&life.raid.sea,"Need longship");
 advance(3);
 const a=life.raid.raiders[0];
 check(a.boarding&&a.group.position.x>18&&a.tag.hidden,"Boarding");
 const saved=store.parse(JSON.stringify(snapshot()));
 check(saved.village.raid.sea,"Lost raid");
 enterGame(saved);
 check(a.boarding,"Resume at sea");
 advance(5.3);
 check(!a.boarding&&a.raiding&&can(a.x,a.z)&&a.x>7&&a.x<13,"No landing");
 advance(33);
 check(life.looted.has(0)&&a.plunder,"Lost supplies");
 return [a.name,a.duty];
};
window.reactions=()=>{
 enterGame(initial);
 const [a,b]=patrol,dt=.05;
 const moveTo=(a,x,z)=>Object.assign(a,{x,z,y:ground(x,z),navigation:null,plan:null});
 moveTo(player,0,-24.8);moveTo(b,2,-35);
 check(band.update(a,dt,1,9.2)&&a.duty==="horn"&&b.awake,"No horn");
 check(!band.update(a,dt,2,9.2)&&a.awake,"No pursuit");
 enterGame(initial);
 moveTo(b,1.45,-33.86);
 b.life=-1;b.fall=.33;
 band.update(a,.2,1,34);
 check(a.duty==="search","No search");
 band.update(a,.2,6,34);
 check(a.duty==="mourn","No mourning");
 enterGame(initial);
 moveTo(b,3.44,-33.78);moveTo(a,1.02,-33.78);
 spawn(a.x,a.z,.88,-1,rankAt(5),a);
 band.update(a,.1,138.5,34);band.update(b,.1,138.5,34);
 check(a.personality==="Jarl"&&b.duty==="salute","No Jarl greeting "+b.duty);
 enterGame(initial);
 const s=patrol[7];
 moveTo(player,-85,-51);
 moveTo(s,-65.12,-62.11);
 for(let i=0;i<60;i++)band.update(s,.05,26+.05*i,21);
 check(brokenCrates&&s.tributeDay===0,"Unbroken crate");
 check(trust===initial.trust,"Viking damage charged to player");
 const saved=store.parse(JSON.stringify(snapshot()));
 check(saved.watch[7][1]===0&&saved.brokenCrates===brokenCrates,"Loot reset");
 return true;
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
    p.setDefaultTimeout(6000);
    const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
    for (const [i, name] of ["Halvox", "Voxyra", "Ketvox", "Voxvala"].entries()) {
      for (const score of [74, 75]) {
        assert.deepEqual(
          await p.evaluate(
            (args) => window.elderCheck(...args),
            [i + 10, score],
          ),
          [i + 10, true, 0],
        );
        if (score === 75)
          await p.screenshot({ path: "views/watch-" + name + ".png" });
        await p.tap("#talk");
        const panel = await p.innerText("#panel");
        assert.equal(panel.includes("Ask about the roads"), score === 75);
        if (score === 74) assert.match(panel, /75 trust/);
        else {
          await tap("Ask about the roads");
          assert.match(await p.innerText("#panel"), /Watch the|quiet/);
          if (!i) await p.screenshot({ path: "views/watch-counsel.png" });
          await tap("Back to " + name);
          await tap("Tell me a tale");
          assert.ok(await p.locator(".saga h1").count());
        }
        await tap(score >= 75 ? "Until we meet again" : "I understand");
      }
    }
    console.log("All four elders at 74 and 75 trust passed");
    const [duties, counts, hp] = await p.evaluate(() => window.longDay());
    console.log(duties, counts, hp);
    assert.equal(hp, 100);
    for (const duty of "nap spar torch throw warm tonic fish eat wash guard pair game story talk laugh shove change toast patrol drink carry herd smash sack pray offer ravens demand menace barrel raid practice".split(
      " ",
    ))
      assert.ok(duties.includes(duty), duty);
    console.log(await p.evaluate(() => window.campCheck()));
    await p.screenshot({ path: "views/watch-overlook.png" });
    console.log(await p.evaluate(() => window.raidCheck()));
    assert.ok(await p.evaluate(() => window.reactions()));
    assert.deepEqual(errors, []);
    console.log(
      "Daily routines, landing, alarm, mourning, tribute, Jarl and save checks passed",
    );
  } finally {
    await b.close();
  }
})();
