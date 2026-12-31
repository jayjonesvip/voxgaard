const { chromium } = require("playwright-core"),
  es = require("esbuild"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const probe = `
window.storiesView=(id,reverse=false)=>{
  const [u,v]=towns[id];
  player.x=u+1.01;player.z=v-7.85;yaw=(reverse?1:-1)*pi/2;pitch=-.07;
  eye=ground(player.x,player.z)+1.65;
  timeOfDay=[10.3,15.9,12.7,11.2][id];elapsedDay=(timeOfDay-8)*hourSeconds;t=4.41;
  life.restore({...life.snapshot(),raid:null,next:5000},timeOfDay);
  update(0);renderGame();
  return [can(player.x,player.z),r.getContext().getError(),carving?.title||""];
};
window.crest=id=>{
  const [u,v]=towns[id];
  player.x=u-3.39;player.z=v+5.32;yaw=-.169;pitch=.47;
  eye=ground(player.x,player.z)+1.65;
  update(0);renderGame();
  return [can(player.x,player.z),r.getContext().getError()];
};
window.tell=standing=>{
  const worker=actors.find(a=>a.friend&&a.id===6);
  player.x=worker.x;player.z=worker.z+2.05;eye=ground(player.x,player.z)+1.65;
  yaw=0;pitch=-.24;trust=standing;
  update(0);renderGame();
  return !!near;
};
window.trustBoundary=()=>{
 gifts.seed=10; // A bread offer at the minimum eligible trust.
 const results=[];
 for(const score of [0,25,26,29,30]){
   trust=score;
   for(const elder of [false,true]){
     near=actors.find(a=>a.friend&&!!a.elder===elder);
     menu("talk");
     const text=$("panel").innerText;
     results.push([text.includes(stories[near.id][2]),text.includes("Tell me a tale"),text.includes("Accept bread"),text.includes("Ashwick"),$("panel").querySelectorAll("button:not(.dialogueMore)").length]);
     close()
   }
 }
 return results;
};
window.trustIntro=()=>{
  store=openStore(actors,can,canRestore);
  const base={...snapshot(),trust:0,met:["Voxgunn"]};
  const open=id=>{near=actors.find(a=>a.friend&&a.id===id);menu("talk")};
  const shown=()=>!!$("panel").querySelector(".trustGreeting");
  for(const id of [0,7,10,12,16]){
    enterGame(base);timeOfDay=10;open(id);
    if(!shown()||trust!==0||$("panel").innerText.includes("We’ve only just met"))throw Error("first speaker "+id);
    const saved=store.parse(JSON.stringify(snapshot()));
    close();enterGame(saved);open(id===0?1:0);
    if(shown())throw Error("trust repeated after reload");
    close();
  }
  enterGame(base);timeOfDay=10;open(0);
};
window.introductions=()=>{
  store=openStore(actors,can,canRestore);
  const base=snapshot();base.met=[];
  const check=(v,msg)=>{if(!v)throw Error(msg)};
  enterGame(base);
  for(const a of actors.filter(a=>a.friend)){
    const name=stories[a.id][0],desc=role(a.id);
    check(!a.tag.textContent.includes(name)&&a.tag.textContent.includes(desc),"unknown "+name);
    near=a;menu("talk");
    const greeting=$("panel").querySelector(".welcome")?.textContent;
    check(greeting?.includes(name)&&$("panel").querySelector("h1").textContent===desc,"greeting "+name);
    close();check(a.tag.textContent.includes(name),"known "+name);
    near=a;menu("talk");check(!$("panel").textContent.includes(greeting),"repeated introduction "+name);close();
  }
  const saved=store.parse(JSON.stringify(snapshot()));
  check(saved?.met.length>=17,"save introductions");enterGame(saved);
  const known=()=>actors.filter(a=>a.friend&&a.tag.textContent.includes(stories[a.id][0])).length;
  check(known()===17,"load names");enterGame(base);check(known()===0,"new game");
  const old={...base};delete old.met;check(store.parse(JSON.stringify(old)),"legacy save");
  check(!store.parse(JSON.stringify({...base,met:[null]})),"invalid entry");
};
window.noChange=()=>[bread,tonic,iron,trust,xp,elapsedDay];
window.checkAlerts=()=>{
  window.storiesView(0);
  const b=patrol[0];
  b.x=player.x;b.z=player.z+2;
  update(0);
  if(carving)throw Error("prompt in combat");
  b.x=0;b.z=-34;
  player.x=-4.9;
  yaw=pi/2;update(0);
  if(carving)throw Error("prompt through wall");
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

    p.setDefaultTimeout(4500);
    fs.mkdirSync("views", { recursive: true });
    const dismiss = name => p.getByRole("button", {name, exact: true}).tap();
    for (const [id, title] of [
      "Odin’s ravens",
      "Freyr’s golden boar",
      "Thor goes fishing",
      "The world tree",
    ].entries()) {
      const shot = await p.evaluate((id) => window.storiesView(id), id);
      assert.deepEqual(shot, [true, 0, title]);
      const before = await p.evaluate(() => window.noChange());
      await p.screenshot({ path: "views/lore-panel" + id + ".png" });
      if (id % 2 === 0) await p.tap("#talk");
      else await p.keyboard.press("e");
      assert.equal(await p.innerText(".saga h1"), title);
      await p.screenshot({ path: "views/lore-tale" + id + ".png" });
      await dismiss("Close");
      assert.deepEqual(await p.evaluate(() => window.noChange()), before);
      assert.equal(
        (await p.evaluate((id) => window.storiesView(id, true), id))[2],
        "",
      );
      assert.deepEqual(await p.evaluate((id) => window.crest(id), id), [
        true,
        0,
      ]);
      await p.screenshot({ path: "views/lore-banner" + id + ".png" });
    }
    await p.evaluate(() => window.checkAlerts());
    await p.setViewportSize({ width: 320, height: 568 });
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    assert(await p.evaluate(() => window.tell(52)));
    assert.match(await p.innerText("#talk"),/Barley farmer/);
    await p.screenshot({path:"views/unknown-farmer.png"});
    await p.tap("#talk");
    assert.match(await p.innerText("#panel"),/I’m Voxinga/);
    await p.screenshot({path:"views/meet-farmer.png"});
    await p.getByText("Tell me a tale").tap();
    assert.equal(await p.innerText(".saga h1"), "Odin’s ravens");
    await p.screenshot({ path: "views/lore-small.png" });
    await p.getByText("Back to Voxinga").tap();
    assert.equal(await p.locator("#panel h1").innerText(), "Voxinga");
    await dismiss("Farewell");
    await p.evaluate(() => window.tell(10));
    assert.match(await p.innerText("#talk"),/Voxinga/);
    await p.screenshot({path:"views/known-farmer.png"});
    await p.tap("#talk");
    assert.doesNotMatch(await p.innerText("#panel"),/I’m Voxinga/);
    assert.equal(await p.getByText("Tell me a tale").count(), 0);
    await dismiss("I understand");
    const rows = await p.evaluate(() => window.trustBoundary());
    for (const score of [0, 25, 26, 29, 30]) {
      assert.deepEqual(rows.shift(), [
        score > 25,
        score > 25,
        score >= 30,
        false,
        score >= 30 ? 3 : score > 25 ? 2 : 1,
      ]);
      assert.deepEqual(rows.shift(), [false, false, false, score > 25, 1]);
    }
    await p.evaluate(()=>window.introductions());
    await p.evaluate(()=>window.trustIntro());
    assert.match(await p.innerText(".trustGains"),/Rat \+1 · Snake \+1 · Viking \+3/);
    await p.screenshot({path:"views/first-trust.png"});
    assert.deepEqual(errors, []);
    console.log(
      "All four carvings, touch and keyboard, dialogue, combat and trust passed",
    );
  } finally {
    await b.close();
  }
})();
