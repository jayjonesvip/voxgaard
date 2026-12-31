const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict"),
  { chromium } = require("playwright-core"),
  es = require("esbuild");
const probe = `
import {stories as wTales} from "./whispers/stories";
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
window.stage=(x=0,z=1,h=10.2,y=0)=>{
 enterGame(initial);
 Object.assign(player,{x,z});yaw=y;eye=ground(x,z)+1.65;pitch=-.06;elapsedDay=((h+16)%24)*hourSeconds;
 if(x>170){sea.state.introduced=true;sea.state.island=true}
 start();audio.unlock();update(0);renderGame();
};
window.step=n=>{for(let j=0;j<n;j++)update(1/30);renderGame();return wDetails()};
window.wDetails=()=>({
 stats:[wTales.length,wTales.filter(s=>s.voices).length],playing:whispers.playing,line:$("whisperLine").textContent,speaker:audio.speaker,log:whispers.snapshot(),
 });
window.journal=()=>{
 whispers.restore({entries:[{id:'roof0',place:'R',day:1},{id:'troll0',place:'P',day:3},{id:'gold0',place:'B',day:4},{id:'tower0',place:'H',day:9}]});
 menu("pause");
};
window.pauseGame=()=>menu("pause");
window.muteWhispers=()=>audio.toggle();
window.interrupt=()=>{cool=.8;return step(1)};
window.changeNews=()=>{
 home.built|=1;
 whispers.restore({entries:[{id:"roof0",place:"R",day:1},{id:"roof0",place:"Z",day:4},{id:"bad",place:"R",day:9},null],wait:0});
 return step(420).log.entries;
};
import {lines as voiceFiles} from "./whispers/lines";
window.checkVoiceFiles=async()=> {
 const ctx=new OfflineAudioContext(1,1,24000);
 for (const [key,clip] of Object.entries(voiceFiles)){
  const decoded=await ctx.decodeAudioData(Uint8Array.from(atob(clip.sample),c=>c.charCodeAt(0)).buffer);
  if(Math.abs(decoded.duration-clip.duration)>.1)throw Error("Unexpected duration "+key+" "+decoded.duration);
 }
 return Object.keys(voiceFiles).length;
};
// Keep the speakers fixed to isolate the trust gate and test leaving earshot.
window.testListening=(trust,walkAway=false,grudge=false)=>{
 const listener={x:0,z:0},friends=[0,1].map(id=>({id,x:4+id,z:0,life:42,friend:true,personalTrust:100,town:1}));
 if(grudge)friends[1].personalTrust=85;
 const log=listening({player:listener,friends,women:new Set([0]),patrol:[],pub:{},sea:{state:{island:false}},
   clear:()=>true,label:()=>"",change:()=>{},audio:{speak(){},warm(){},hush(){},murmur(){}},
   context:()=>({day:4,trust,armor:0,has:id=>id==="stones",troll:2500,liv:0})});
 log.restore(undefined);
 for(let i=0;i<500;i++){
   if(walkAway&&i===160) listener.z=25;
   log.tick(1/30,0,false,false);
 }
 return log.snapshot().entries;
};
window.testMuffling=()=>{
 const listener={x:0,z:0}, friends=[0,1].map(id=>({id,x:4+id,z:0,life:42,friend:true,personalTrust:100,town:0}));
 let wall=false,checks=0;
 const changes=[];
 const record=blocked=>{if(changes.at(-1)!==blocked)changes.push(blocked)};
 const channel={warm(){},hush(){},speak(...args){this.speaker="whisper";record(args.at(-1))},
   locateVoice(x,z,yaw,blocked){record(blocked)}};
 const log=listening({player:listener,friends,women:new Set([0,1]),patrol:[],pub:{},sea:{state:{island:false}},
   clear(){checks++;return !wall},label:()=>"",change:()=>{},audio:channel,
   context:()=>({day:1,trust:0,armor:0,has:()=>false,troll:2500,liv:0})});
 log.restore({wait:0});log.tick(1/60,0,false,false);
 checks=0;
 for(let i=0;i<60;i++){
   wall=i<30;
   log.tick(1/60,0,false,false);
 }
 log.stop();
 return {changes,checks,heard:log.snapshot().entries.length};
};
window.repetition=()=>{
 const friends=[0,1].map(id=>({id,x:4+id,z:0,life:42,friend:true,personalTrust:100,town:0}));
 const state={day:1,hour:17,trust:0,armor:0,has:()=>false,troll:2500,liv:0};
 const audioStub={speak(){},warm(){},hush(){},murmur(){}};
 const log=listening({player:{x:0,z:0},friends,women:new Set([0,1]),patrol:[],pub:{},sea:{state:{island:false}},
   clear:()=>true,label:()=>"",change:()=>{},audio:audioStub,context:()=>state});
 function run(saved,seconds=18){
   log.restore(JSON.parse(JSON.stringify(saved)));
   for(let i=0;i<seconds*30;i++)log.tick(1/30,0,false,false);
   return log.snapshot();
 }
 // A different telling in a legacy save must also suppress the English recording.
 const legacy=run({entries:[{id:"roof2",place:"R",day:1}],wait:0});
 const updated=()=>{state.built=true;return run({...legacy,wait:0})};
 const newer=updated();
 state.built=false;
 const noRollback=run({...newer,wait:0});
 // Exhaust every available topic and every casual exchange at Raven’s Rest.
 const full=run({},2400);
 const quiet=run({...full,wait:0},400);
 state.day=3;
 const soon=run(quiet,400);
 state.day=4;
 const later=run(soon,400);
 state.troll=0;
 const slain=run({...later,wait:0});
 state.day=7;
 const safe=run(slain,400);
 state.built=false;
 const fresh=run({});
 const migrated=run({entries:[{id:"homecoming0",place:"R",day:4},{id:"tower0",place:"H",day:1},{id:"empty0",place:"K",day:3}],wait:180},1);
 return {legacy,newer,noRollback,full,quiet,soon,later,slain,safe,fresh,migrated};
};
window.validateLines=()=>wTales.every(s=>s.turns.length>=2 && s.turns.every(line=>line.text && (!!line.sample===!!s.voices) && (!line.sample||line.duration>0)));

window.resave=()=>{enterGame(store.parse(JSON.stringify(snapshot())));return whispers.snapshot()};
`;
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 1,
      offline: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(
      require("node:url").pathToFileURL(path.resolve("README.md")).href,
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
    const shot = async (name) => {
      if (process.env.WHISPER_PREVIEW)
        await p.screenshot({
          path: path.resolve(process.env.WHISPER_PREVIEW, name + ".png"),
        });
    };
    assert.ok(await p.evaluate(() => validateLines()));
    const muffling = await p.evaluate(() => testMuffling());
    assert.deepEqual(muffling.changes, [false,true,false]);
    assert.ok(muffling.checks >= 3 && muffling.checks <= 5);
    assert.equal(muffling.heard,0);
    assert.deepEqual(await p.evaluate(() => testListening(50)), [
      { id: "gold0", place: "B", day: 4 },
    ]);
    assert.ok(
      !(await p.evaluate(() => testListening(49))).some((row) =>
        row.id.startsWith("gold"),
      ),
    );
    assert.deepEqual(await p.evaluate(() => testListening(50, true)), []);
    assert.deepEqual(
      await p.evaluate(() => testListening(50, false, true)),
      [],
    );
    const {
      legacy,
      newer,
      noRollback,
      full,
      quiet,
      soon,
      later,
      slain,
      safe,
      fresh,
      migrated,
    } = await p.evaluate(() => repetition());
    const roof = (log) =>
      log.entries.find((entry) => entry.id.startsWith("roof"))?.id;
    assert.equal(roof(legacy), "roof2");
    assert.match(roof(newer), /^roof_fixed/);
    assert.equal(roof(noRollback), roof(newer));
    assert.equal(roof(fresh), "roof0");
    assert.deepEqual(
      migrated.entries.map((e) => e.id),
      ["homecoming0"],
    );
    assert.ok(full.entries.length >= 5);
    assert.equal(full.chatter.length, 3);
    assert.equal(quiet.cycle, full.cycle);
    assert.equal(soon.cycle, full.cycle);
    assert.deepEqual(later.entries, full.entries);
    assert.equal(later.cycle, full.cycle + 4);
    assert.ok(later.chatter.every((row) => row.day === 4));
    assert.match(slain.entries.at(-1).id, /^troll_dead/);
    assert.equal(safe.chatter.find((row) => row.id === "woodWarning0").day, 4);
    assert.equal(safe.cycle, slain.cycle + 3);
    console.log("Decoded clips", await p.evaluate(() => checkVoiceFiles()));
    for (const [name, x, z, h, id] of [
      ["Village", 0, 1, 10, "roof0"],
      ["Tavern", -145, -4.5, 8.5, "troll0"],
      ["Keep", 249, -15, 10, "tower0"],
    ]) {
      const state = await p.evaluate(
        ([x, z, h]) => {
          stage(x, z, h);
          return step(160);
        },
        [x, z, h],
      );
      assert.ok(state.playing && state.line);
      assert.equal(state.log.entries.length, 0);
      await p.waitForTimeout(230);
      await shot(name);
      assert.equal(await p.evaluate(() => wDetails().speaker), "whisper");
      const log = (await p.evaluate(() => step(390))).log;
      assert.equal(log.entries[0]?.id, id);
      assert.ok(log.wait > 120 && log.wait <= 240);
      console.log(name, state.line, log.entries);
      if (name === "Village")
        assert.deepEqual(
          (await p.evaluate(() => resave())).entries,
          log.entries,
        );
    }
    const cut = await p.evaluate(() => {
      stage();
      step(155);
      return interrupt();
    });
    assert.ok(!cut.playing && !cut.log.entries.length);
    const silent = await p.evaluate(() => {
      stage();
      muteWhispers();
      return step(160);
    });
    assert.ok(silent.playing && silent.line && !silent.speaker);
    await p.evaluate(() => {
      pauseGame();
      muteWhispers();
    });
    assert.equal((await p.evaluate(() => wDetails())).log.entries.length, 0);
    const changed = await p.evaluate(() => {
      stage();
      return changeNews();
    });
    assert.equal(changed.length, 1);
    assert.match(changed[0].id, /^roof_fixed/);
    await p.evaluate(() => {
      stage();
      step(2);
      pauseGame();
    });
    await p
      .getByRole("button", { name: "Whispers", exact: true })
      .click({ timeout: 3000 });
    assert.equal(await p.locator(".whQuiet").count(), 1);
    await shot("Quiet");
    await p.evaluate(() => {
      stage();
      step(2);
    });
    await p.evaluate(() => journal());
    await shot("Pause");
    await p
      .getByRole("button", { name: "Whispers", exact: true })
      .click({ timeout: 3000 });
    await p.waitForTimeout(250);
    await shot("Whispers");
    await p.locator(".whReplay").first().click({ timeout: 3000 });
    await p.waitForTimeout(220);
    assert.equal(await p.evaluate(() => wDetails().speaker), "journal");
    assert.equal(await p.locator(".reading").count(), 1);
    await p.evaluate(() => window.dispatchEvent(new Event("blur")));
    assert.equal(await p.locator(".reading").count(), 0);
    assert.ok(!(await p.evaluate(() => wDetails().speaker)));
    await p.locator(".whReplay").first().click({ timeout: 3000 });
    await p
      .getByRole("button", { name: "Back to pause" })
      .click({ timeout: 3000 });
    assert.ok(!(await p.evaluate(() => wDetails().speaker)));
    await p
      .getByRole("button", { name: "Whispers", exact: true })
      .click({ timeout: 3000 });
    for (const [width, height] of [
      [320, 568],
      [1366, 768],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(180);
      assert.ok(
        await p.evaluate(
          () =>
            Array.from(document.querySelectorAll(".whReplay")).length === 4 &&
            document.querySelector(".sheetBody").scrollWidth <=
              document.querySelector(".sheetBody").clientWidth,
        ),
      );
      await shot("Menu-" + width);
    }
    console.log(
      "Exchanges, English recordings",
      await p.evaluate(() => wDetails().stats),
    );
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
