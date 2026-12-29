const { chromium } = require("playwright-core"),
  es = require("esbuild"),
  fs = require("fs"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
    });
    page.on("pageerror", console.error);
    const js = es.buildSync({
      stdin: {
        contents:
          fs
            .readFileSync("game.js", "utf8")
            .replace(/requestAnimationFrame\(frame\);?\s*$/, "") +
          `
 window.run=(town,protect)=>{
  const advance=seconds=>{for(let f=0;f<seconds*20;f++)update(.05)}
  const log=[],seen=new Set();
  let [x,z]=towns[town]
  // Observe from outside the working streets, away from the new patrols.
  player.x=x+(town===1||town===2?-21:0);player.z=z+(town===3?-11:town===0?12:0)
  start()
  for(let i=0;i<12;i++){
   advance(5)
   for(const a of actors)if(a.friend)seen.add(a.activity)
   if(i%3===0)log.push(actors.filter(a=>a.friend).map(a=>[a.id,a.activity,round(a.x),round(a.z)].join(':')).join(' '))
  }
  advance(5)
  let raid=life.raid
  if(hp<=0)throw Error("Observer died before raid "+town);if(!raid)return {log,fail:'no raid'}
  let defender=raid.raiders[0]
  let damage=false, resumed=false
  for(let i=0;i<56&&life.raid;i++){
   advance(1)
   if(i%10===0)log.push([raid.name,round(defender.x),round(defender.z),raid.health])
   if(raid.health<100){
    damage=true
    if(!resumed){
      store=openStore(actors,can)
      const saved=store.parse(JSON.stringify(snapshot()))
      assertState(saved,"invalid snapshot")
      const oldHP=raid.health, oldElapsed=raid.elapsed
      enterGame(saved)
      raid=life.raid
      assertState(raid?.health===oldHP && raid.elapsed===oldElapsed && raid.raiders[0]===defender && defender.raiding,"resume raid")
      resumed=true
    }
    if(protect){
     // The pier and roads lead to different sides of the chest.
     for(let j=0;j<16;j++){
       yaw=j*Math.PI/8
       player.x=defender.x-2.8*Math.sin(yaw);player.z=defender.z+2.8*Math.cos(yaw)
       if(can(player.x,player.z,.36)&&clear(defender))break
     }
     holding=true;advance(1.9);holding=false;break
    }
   }
  }
  if(protect)advance(1)
  if(!protect&&town===0){
     assertState(life.looted.has(0),"stores")
     elapsedDay=156.25;advance(8)
     assertState(timeOfDay>20&&actors.some(a=>a.activity==='resting'),"night")
     actors[3].helped=true;
     elapsedDay=274;advance(2)
     assertState(timeOfDay>6&&timeOfDay<7&&!life.looted.has(0)&&!actors[3].helped,"dawn")
  }
  for(const job of ["hoeing","fishing","carpentry","weaving"])assertState(seen.has(job),job)
  function assertState(cond,what){if(!cond)throw Error("Bad state "+what)}
  return {log,damage,resumed,defenses:life.defenses,trust,xp,level,kills,health:raid.health,ended:raid!==life.raid,town:raid.town}
 }
 function round(n){return Math.round(n*10)/10}
 `,
        resolveDir: process.cwd(),
      },
      loader: { ".mp3": "base64" },
      bundle: true,
      write: false,
    }).outputFiles[0].text;
    for (let [town, protect] of [
      [0, true],
      [0, false],
      [1, false],
      [2, false],
      [3, false],
      [3, true],
    ]) {
      await page.goto("about:blank");
      await page.setContent(
        fs.readFileSync("template.html", "utf8").split("<script>")[0],
      );
      await page.addScriptTag({ content: js });
      let state = await page.evaluate(
        (args) => window.run(...args),
        [town, protect],
      );
      console.log(town, protect, {
        ...state,
        log: state.log.filter(Array.isArray),
      });
      if (
        !state.ended ||
        !state.damage ||
        !state.resumed ||
        state.town !== town ||
        (protect &&
          (state.defenses !== 1 ||
            state.trust !== 18 ||
            state.xp !== 60 ||
            state.level !== 1)) ||
        (!protect &&
          (state.defenses !== 0 ||
            state.health !== 0 ||
            state.xp !== 0 ||
            state.level !== 1))
      )
        process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
})();
