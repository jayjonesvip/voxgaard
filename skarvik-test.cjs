const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
const check=(v,m)=>{if(!v)throw Error(m)};
const stage=(x,z,y,h,p=-.14)=>{
 Object.assign(player,{x,z});yaw=y;eye=ground(x,z)+1.65;pitch=p;elapsedDay=((h+16)%24)*hourSeconds;start();update(0);renderGame()
};
const advance=n=>{for(let j=0;j<n;j++)update(.05);renderGame()};
const reload=()=>{const old=store.parse(JSON.stringify(snapshot()));check(old,"save rejected");enterGame(old)};
window.first=()=>{
 enterGame(initial);
 stage(11,-14,2.7,8,-.53);check(!sea.focus?.ferry||sea.focus.label.includes("mooring"),"early");
 stage(11,-14,2.7,12,-.53);interact();check(!$("panel").innerText.includes("Sail to"),"trust");close();
 trust=100;hud();update(0);interact();check(!$("panel").innerText.includes("Sail to")&&!sea.state.introduced,"high trust bypass");close();
 const old=snapshot();delete old.passage.introduced;old.passage.ride=8;enterGame(store.parse(JSON.stringify(old)));check(!sea.state.introduced&&!sea.state.ride&&!sea.state.island,"old outbound bypass");
 stage(48.35,-90.3,0,17,-.26);check(sea.focus?.keeper&&!sea.focus.label.includes("Torvox"),"unnamed elder");
 for(const [rank,score,line] of [[1,0,"not yet worthy"],[4,84,"not yet worthy"],[4,85,"seasoned warriors"],[4,100,"seasoned warriors"],[5,84,"honorable soul"],[6,84,"honorable soul"]]){
  level=rank;xp=xpFloor(level);trust=score;interact();
  const refusal=$("panel").innerText;
  check(!sea.state.introduced&&refusal.includes(line)&&sea.elder.speaking&&!/Torvox|Every child|Jayvox|Ashwick|Skarvik|85/.test(refusal),"early unlock "+rank+" "+score);close();
 }
 level=5;xp=xpFloor(level);
 trust=85;sea.state.resent=15;interact();check(!sea.state.introduced&&$("panel").innerText.includes("Leave me be"),"personal trust");close();sea.state.resent=0;
 interact();check($("panel").innerText.includes("Torvox is my name")&&!$("panel").innerText.includes("Jayvox"),"keeper introduction");check(sea.state.introduced&&$("panel").innerText.includes("troth")&&$("panel").innerText.includes("Skarvik")&&$("panel").innerText.includes("Every child born on this island carries Vox in their name."),"story");close();reload();check(sea.state.introduced&&deeds.stats.progress("wisdom")[0]===1,"intro restored");
 stage(11,-14,2.7,12,-.53);hud();update(0);renderGame();check(scene.getObjectByName("Fishing rod").visible,"rod absent");check(sea.focus.label==="Talk to Ferryman","unknown ferryman");interact();check($("panel").innerText.includes("Name’s Jayvox"),"ferry greeting");close();reload();check(sea.focus.label==="Talk to Jayvox","ferryman remembered");return [sea.land.area,sea.actors.map(a=>[a.name,a.x,a.z,ground(a.x,a.z),sea.open(a.x,a.z)])]
};
window.ferryTest=()=>{
 const button=text=>[...$("panel").querySelectorAll("button")].find(b=>b.textContent.includes(text));
 const startAtPier=(score,silver,liv=0)=>{
   enterGame(initial); sea.state.introduced=true;sea.state.liv=liv;trust=score;cargo.hacksilver=silver;
   stage(11,-14,2.7,12,-.53);interact();
 };
 for (const [score,price] of [[50,8],[69,8],[70,6],[84,6],[85,4],[99,4],[100,2]]){
   startAtPier(score,price+1);const buy=button("Sail to");
   check(buy&&!buy.disabled,"offer "+score);buy.click();buy.click();
   check(cargo.hacksilver===1 && sea.state.payment && sea.state.ride,"fare "+score);
 }
 startAtPier(49,10);check(!button("Sail to"),"minimum trust");
 startAtPier(85,3);check(button("Need 1 more")?.disabled&&$("panel").innerText.includes("fisherman needs to eat"),"short");
 const tip=button("Tip Jayvox");tip.click();tip.click();advance(13);reload();
 check(trust===86&&cargo.hacksilver===1&&sea.state.payment&&!sea.state.ride,"tip reload");
 advance(30);interact();check(!button("Tip Jayvox"),"tip twice");close();
 elapsedDay+=24*hourSeconds;update(0);interact();check(button("Tip Jayvox")?.disabled,"next dawn, empty purse");close();
 startAtPier(70,8);
 button("Tip Jayvox").click();advance(40);interact();button("Sail to").click();advance(445);
 check(sea.state.island&&cargo.hacksilver===0&&trust===71,"tipped crossing");
 interact();check(!button("Tip Jayvox")&&!button("Return to Voxgaard").disabled,"shared daily limit and free ride back");close();
 startAtPier(100,2);button("Tip Jayvox").click();check(trust===100&&cargo.hacksilver===0,"trust cap");
 for(const liv of [2,3]){
   startAtPier(0,0,liv);
   check($("panel").innerText.includes("Free passage for life"),"rescue reward");
   button("Sail to").click();
   check(sea.state.ride&&!sea.state.payment&&cargo.hacksilver===0,"free trip");
 }
 const save=structuredClone(initial);
 for(const k of ["payment","tipped","fished"]) delete save.passage[k];
 enterGame(store.parse(JSON.stringify(save)));check(sea.state.tipped===-1&&sea.state.payment===0&&sea.state.fished===0,"legacy ferry");
 save.passage.payment=42;check(!store.parse(JSON.stringify(save)),"invalid payment");
};
window.paintFerry=()=>portrait.paint(r,performance.now()+640);
window.fund=()=>{trust=85;cargo.hacksilver=4;hud()};
window.handoff=n=>{advance(n);check(cargo.hacksilver===0&&sea.state.payment>0&&!view.visible,"handoff");};
window.crossing=()=>{reload();check(cargo.hacksilver===0&&sea.state.payment>0,"paid exactly once");advance(204);check(sea.state.ride>9&&!scene.getObjectByName("Fishing rod").visible,"no ride");reload();check(sea.state.ride>9,"ride reload");advance(9)};
window.arrive=()=>{advance(208);check(sea.state.island&&!sea.state.ride,"arrival");advance(5);reload();check(sea.state.island&&player.x===152&&scene.getObjectByName("Fishing rod").visible,"island reload");return [player.x,player.z]};
window.catchTest=()=>{
 const landing=snapshot();window.restoreLanding=()=>enterGame(landing);
 const pile=scene.getObjectByName("Jayvox’s catch");
 check(!pile.visible,"trip starts fresh");
 sea.state.fished=29.9;advance(5);
 check(pile.visible&&pile.children.filter(a=>a.name==="Caught fish"&&a.visible).length===1,"first catch");
 sea.state.fished=179.9;advance(5);reload();check(pile.children.every(a=>a.visible),"six fish restored");
 stage(151.55,-14.1,Math.PI-.02,15,-.72);interact();
 check($("panel").innerText.includes("seventh after you"),"long wait");close();renderGame();
};
window.visit=()=>{stage(194,-13.7,0,13);check(sea.focus?.a?.id===0&&sea.focus.label==="Talk to Widow","unnamed widow");interact();check($("panel").innerText.includes("I’m Ragnavox"),"widow greeting");check($("panel").innerText.includes("blue stone"),"hostility");close();renderGame()};
window.cairn=()=>{stage(213,37,Math.PI,.5);check(sea.state.boss>0,"draugr");advance(6)};
window.finish=()=>{
 armor=3;blade=3;updateBlade();for(let i=0;i<16&&sea.state.boss;i++){strike();advance(14)}
 const metal=iron+spoils.snapshot().filter(d=>d.kind==="iron").reduce((n,d)=>n+d.count,0);
 check(metal===6,"Draugr iron drop");
 check(sea.state.slain,"victory "+hp);check(sea.state.trust.every(v=>v===100),"trust");reload();check(sea.state.slain,"slain reload");
 for(let i=1;i>=0;i--){
 const a=sea.actors[i];stage(a.x,a.z+1.55,0,1);check(sea.focus?.a===a,"approach "+i+" "+a.x+" "+a.z);interact();check($("panel").innerText.includes(i?"my axe":"place at my fire"),"gratitude");if(i)close()
 }
};
window.back=()=>{close();trust=0;sea.state.introduced=false;stage(152,-14,0,3);interact();check($("panel").innerText.includes("Return to Voxgaard"),"stranded");$("panel").querySelector("button").click();advance(409);check(!sea.state.island&&!sea.state.ride&&can(player.x,player.z)&&sea.state.fished===0,"home");reload();check(deeds.stats.snapshot().water===1,"one completed return voyage")};
window.extra=()=>{
 const base=snapshot();check(ground(152,-14)===0,"pier");
 const malformed=structuredClone(base);malformed.passage.trust[0]=101;check(!store.parse(JSON.stringify(malformed)),"bad save accepted");
 // Walk the same 23 metres from the landing at the current walking speed.
 keys.w=1;advance(Math.ceil(23/(walkSpeed*.05)));keys.w=0;check(player.x>172,"pier exit");
 enterGame(base);
 stage(190,-15.1,0,14,-.53);strike();advance(19);
 check((sea.state.taken&1)&&bread===base.bread&&spoils.snapshot().some(d=>d.kind==="bread"),"Skarvik crate drop");
 reload();keys.w=1;advance(6);keys.w=0;
 check(bread===base.bread+1&&!spoils.snapshot().some(d=>d.kind==="bread"),"island pickup");
 enterGame(base);
 stage(202.5,-14.1,0,14);interact();check(fish===base.fish+1&&sea.state.trust[0]===0&&trust===85,"fish");
 stage(219,40,Math.PI,14);interact();check(armorPercent()===5,"grave");reload();check(armorPercent()===5,"vambrace");
 enterGame(base);
 stage(194,-13.7,0,14);strike();advance(10);check(sea.state.grudge[0]===1&&trust===85,"personal grudge "+[sea.state.grudge[0],trust,sea.actors[0].x,sea.actors[0].z]);
 enterGame(base);
 let audit=[];Object.assign(player,{x:260,z:-20});
 for(let j=1;j<=3000;j++){
 let at=elapsedDay+j/10;
 sea.tick(.1,t+j/10,at,hourAt(at),level,yaw,pitch);
 if(j%250===0)audit.push(sea.actors.slice(0,2).map(a=>[a.job,Math.round(a.x),Math.round(a.z)]));
 if(j===676){
 const party=sea.actors.slice(13);check(party.length===30&&[1,10].every(l=>party.filter(a=>a.rank.level===l).length===15),"garrison");
 check(party.every(a=>sea.open(a.x,a.z)),"landing on obstacle")
 }
 }
 enterGame(base);return audit;
};
window.rescueTest=()=>{
 const base=snapshot();
 const roster=sea.actors.slice(13);
 const legacy=structuredClone(base);
 legacy.passage.people.length=18;delete legacy.passage.liv;
 legacy.met.push("Livvox");
 enterGame(store.parse(JSON.stringify(legacy)));
 check(people.has("Eirvox")&&!people.has("Livvox")&&roster.every(a=>a.hp===a.full),"old names and garrison");
 enterGame(base);
 const cleared=structuredClone(base);
 cleared.passage.people.slice(13).forEach(a=>{a[2]=0});
 cleared.passage.unlocked=true;
 enterGame(store.parse(JSON.stringify(cleared)));
 stage(179,-4,0,15);advance(3);reload();
 check(deeds.has("ranks")&&deeds.has("silence")&&roster.every(a=>!a.active&&!a.hp),"garrison and deeds stay cleared");
 enterGame(base);
 const guard=roster.find(a=>a.yard===4&&a.master&&a.col===0);
 stage(guard.x,guard.z-2,Math.PI,11);
 check(deeds.has("waters")&&guard.alert&&!roster.some(a=>a.alert&&a.yard!==4),"local alert");
 check(sea.hit(yaw,43,pitch)&&guard.hp===guard.full-43,"wound");
 const injury=guard.hp;reload();check(guard.hp===injury,"wound after reload");
 const death=snapshot();death.hp=0;
 enterGame(store.parse(JSON.stringify(death)));
 check(!sea.state.island&&guard.hp===injury,"injury after death");
 sea.state.island=true;
 stage(guard.x,guard.z-2,Math.PI,11);
 check(sea.hit(yaw,500,pitch)&&!guard.hp&&Array.isArray(sea.state.key),"guaranteed drop");
 reload();check(!guard.hp&&Array.isArray(sea.state.key),"drop persisted");
 const dropped=[...sea.state.key];
 const bad=snapshot();bad.passage.key=[999,0];check(!store.parse(JSON.stringify(bad)),"invalid drop");
 bad.passage.key=null;bad.passage.climb=105;check(!store.parse(JSON.stringify(bad)),"invalid floor");
 const go=(x,z)=>{
   const n=Math.ceil(Math.hypot(player.x-x,player.z-z)/.07);
   for(let i=n;i>0;i--)sea.move(player,(x-player.x)/i,(z-player.z)/i);
   check(Math.hypot(player.x-x,player.z-z)<.001,"blocked at "+[player.x,player.z,sea.state.climb,x,z]);
 };
 stage(250,-33,0,11);
 const arc=i=>go(250+3.45*Math.sin(i*Math.PI/16),-41+3.45*Math.cos(i*Math.PI/16));
 for(let i=0;i<=104;i++){
  arc(i);
  if(i===57){reload();check(Math.abs(sea.height-57*.18)<.01,"stairs reload")}
 }
 go(253.44,-41.9);go(250,-41.9);update(0);
 check(deeds.has("above")&&sea.focus?.gate,"summit");
 const landing=snapshot();
 window.visitBars=key=>{
   enterGame(landing);
   if(key)sea.state.key=true;
   advance(15);
   interact();paintFerry();
 };
 const button=text=>[...$("panel").querySelectorAll("button")].find(b=>b.textContent===text);
 check(sea.focus.label==="Talk to Young woman","unknown captive");
 interact();check(portrait&&!sea.state.unlocked&&$("panel").textContent.includes("find the key and free me!")&&$("panel").textContent.includes("I’m Livvox"),"warning");
 button("I’ll be back").click();reload();update(0);
 check(sea.focus.label==="Talk to Livvox","introduction saved");
 interact();check($("panel").textContent.includes("You came back!")&&!button("Unlock gate"),"locked repeat");close();
 for(let i=0;i<20;i++)sea.move(player,0,-.07);
 check(player.z>-42.5,"bars block entry");
 const locked=snapshot();
 go(250,-41.9);go(253.44,-41.9);
 for(let i=104;i>=0;i--)arc(i);
 go(250,-33);check(!sea.height,"descended");
 stage(...dropped,0,11);
 check(sea.state.key===true,"pickup");reload();check(sea.state.key===true,"held");
 // Revisit the same landing with the collected item.
 Object.assign(player,{x:locked.passage.x,z:locked.passage.z});sea.state.climb=104;yaw=0;update(0);
 interact();check($("panel").textContent.includes("That’s the key!"),"key recognized");
 button("Stay strong").click();reload();update(0);
 check(!sea.state.unlocked&&sea.state.key===true,"keep key");
 interact();button("Unlock gate").click();check(sea.state.unlocked&&!sea.state.key,"opened");reload();
 go(250,-43.38);update(0);
 check(sea.focus?.liv&&sea.speaker(85),"first meeting");
 interact();check(!$("panel").textContent.includes("I’m Livvox"),"already introduced");button("Meet me at the boat").click();
 check(sea.state.liv===1,"freed");reload();
 stage(152,-14,0,15);interact();$("panel").querySelector("button").click();advance(160);reload();advance(248);
 check(!sea.state.island&&sea.state.liv===2&&sea.freePassage,"passenger");
 reload();check(sea.freePassage,"rescue reward survives before reunion");
 stage(48,-88,0,17);check(sea.reuniting&&!view.visible,"reunion started");advance(73);reload();advance(155);
 check(!sea.reuniting&&view.visible&&sea.state.liv===3&&deeds.has("kin"),"reunion finished");reload();
 check(sea.state.liv===3&&sea.freePassage&&!sea.reuniting&&!guard.hp,"permanent reunion and kills");
 enterGame(base);
};
window.sceneAt=stage;
window.liveElder=()=>{
 enterGame(initial);level=5;xp=xpFloor(5);trust=85;
 stage(48.35,-90.3,0,17,-.26);
 const clock=elapsedDay;
 booted=true;
 interact();
 window.doneSpeaking=()=>paused && !needsPaint && scheduled===null && elapsedDay===clock;
};
window.previewElder=(rank,score)=>{
 enterGame(initial);level=rank;xp=xpFloor(rank);trust=score;
 stage(48.35,-90.3,0,17,-.26);
 interact();
 const clock=elapsedDay;
 check(sea.elder.speaking&&paused,"portrait");
 const now=performance.now();
 check(sea.elder.paint(r,now+550),"gesture");
 check(!sea.elder.paint(r,now+3600)&&elapsedDay===clock,"paused finish");
 sea.elder.paint(r,now+(score<85?650:rank<5?1300:2300));
};
window.checkEast=()=>{
 const before={...player};player.x=10;player.z=-121;
 const walkTo=(x,z)=>{for(let i=0;i<100&&Math.hypot(player.x-x,player.z-z)>.01;i++)move(player,clamp(x-player.x,-.08,.08),clamp(z-player.z,-.08,.08));
 check(Math.hypot(player.x-x,player.z-z)<.02,"pass blocked "+x+" "+z+" from "+player.x+" "+player.z)};
 const road=[];
 for(let x=11;x<=44;x++){const k=Math.max(0,x-17);road.push([x,-121+Math.round(k*.79+1.9*Math.sin(k*.22))])}
 road.push([45,-99],[47,-95],[48,-94],[49.6,-93],[49.6,-90],[48.35,-90]);
 for(const p of road)walkTo(...p);for(const p of road.reverse())walkTo(...p);
 Object.assign(player,before);
 flood(0,0);const sites=[[12,-121],[22,-115],[45,-100],[48,-90],[42,-95],[53,-97],[56,-88]];
 return sites.map(([x,z])=>[x,z,ground(x,z),can(x,z),steps[idx(x,z)]])
};
window.walkable=()=>{
 const seen=new Set(["152,-14"]),queue=[[152,-14]];
 for(const [x,z] of queue)for(const [u,v] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){
 const id=u+","+v;if(!seen.has(id)&&sea.open(u,v)&&Math.abs(ground(u,v)-ground(x,z))<=.5){queue.push([u,v]);seen.add(id)}}
 return [seen.size,[[195,-18],[240,25],[213,40],[233,-58],[260,-21],[192,27],[219,4],[250,-34],[179,-4],[193,7],[224,19],[260,-10],[249,-25]].map(q=>seen.has(q.join(",")))]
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
    for (const [rank, score] of [
      [4, 84],
      [4, 85],
      [5, 84],
      [5, 85],
    ]) {
      await p.evaluate(([a, b]) => previewElder(a, b), [rank, score]);
      await p.screenshot({
        path: "views/elder-" + rank + "-" + score + ".png",
      });
      await p.getByRole("button", { name: rank >= 5 && score >= 85 ? "Until we meet again" : "I understand", exact: true }).tap();
    }


    const shot = (name) =>
      p.screenshot({ path: "views/skarvik-" + name + ".png" });
    await p.evaluate(() => ferryTest());
    const [area, spawns] = await p.evaluate(() => first());
    console.log(area);
    assert(spawns.every((row) => row[4]));
    await shot("pier");
    await p.evaluate(() => sceneAt(8.1, -14.7, 2.63, 12, -0.26));
    await shot("jayvox");
    const east = await p.evaluate(() => checkEast());
    console.log(east);
    for (const [name, x, z, angle, h, pitch] of [
      ["pass", 14, -121, 1.76, 11, -0.28],
      ["descent", 30, -111, 2.45, 14, -0.4],
      ["cove", 46, -86, 0, 15, -0.12],
      ["torvox", 48.35, -90.38, 0, 18, -0.26],
      ["fire", 47, -89, 0.22, 19, -0.25],
      ["shore", 52, -88, 1.55, 12, -0.14],
    ]) {
      await p.evaluate((a) => sceneAt(...a), [x, z, angle, h, pitch]);
      await shot(name);
      if (name === "torvox") {
        await p.tap("#talk");
        assert.match(
          await p.innerText("#panel"),
          /Even those who have forgotten what it means/,
        );
        await shot("torvox-story");
        await p.getByRole("button", { name: "Until we meet again", exact: true }).tap();
      }
    }
    await p.evaluate(() => {fund();sceneAt(11, -14, 2.7, 12, -0.53)});
    await p.tap("#talk");
    await p.evaluate(()=>paintFerry());await shot("fare");
    await p.getByText("Sail to Skarvik").tap();
    await p.evaluate(()=>handoff(9));await shot("pay");
    await p.evaluate(()=>handoff(5));await shot("take");
    await p.evaluate(()=>handoff(10));await shot("pocket");
    await p.evaluate(() => crossing());
    await shot("boat");
    console.log(await p.evaluate(() => arrive()));
    await shot("arrival");
    await p.evaluate(()=>catchTest());await shot("catch");
    await p.evaluate(()=>restoreLanding());
    await p.keyboard.press("m");
    await p.locator(".skarvikMap .playerPin").waitFor({state:"visible",timeout:3000});
    await shot("map");
    await p.keyboard.press("m");
    const route = await p.evaluate(() => walkable());
    console.log(route);
    console.log(await p.evaluate(() => extra()));
    await p.evaluate(()=>rescueTest());
    await p.evaluate(() => visit());
    await shot("croft");
    await p.evaluate(() => sceneAt(219, 4, 0, 14));
    await shot("lake");
    await p.evaluate(() => sceneAt(236, 34, 0.34, 16));
    await shot("tower");
    await p.evaluate(() => cairn());
    await shot("barrows");
    await p.evaluate(() => finish());
    await shot("thanks");
    await p.evaluate(() => back());
    await p.setViewportSize({ width: 1100, height: 650 });
    // The test freezes the game loop. Let the resize handler finish before
    // rendering a single WebGL frame at the new canvas dimensions.
    const showGate = key => p.evaluate(async key => {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      visitBars(key);
    },key);
    await showGate(true);
    await shot("livvox-key");
    await p.setViewportSize({ width: 390, height: 844 });
    await showGate(false);
    await shot("livvox-bars");
    await p.setViewportSize({ width: 1100, height: 650 });
    await p.evaluate(() => liveElder());
    await p.waitForFunction(() => doneSpeaking(), null, {timeout:10000});
    await p.screenshot({ path: "views/elder-wide.png" });
    await p.getByRole("button", { name: "Until we meet again", exact: true }).tap();
    assert(await p.isVisible("#hud"));
    assert.deepEqual(errors, []);
    assert(route[1].every(Boolean));
    assert(east.every((a) => a[3] && a[4] >= 0));
    console.log(
      "Crossing, trust, saves, island, Draugr, garrison and rescue passed",
    );
  } finally {
    await b.close();
  }
})();
