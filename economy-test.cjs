const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);

import {lootRenderer} from "./loot";
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
window.checkMarker=(locked=false)=>{
 enterGame(initial);
 const a=actors.find(x=>x.friend&&x.id===4);
 for(const enemy of patrol)enemy.life=0;
 const mark=()=>a.tag.querySelector(".tradeMark");
 const approach=(d,score)=>{
  trust=score;Object.assign(player,{x:a.x,z:a.z+d});
  yaw=0;pitch=0;eye=ground(player.x,player.z)+1.65;
  start();update(0);a.group.rotation.y=0;renderGame();
 };
 approach(3.4,25);
 check(!a.tag.hidden&&!mark().hidden&&mark().classList.contains("locked")&&!a.tag.textContent.includes(stories[4][0]),"unknown merchant");
 check(actors.filter(x=>x.friend).every(x=>!!x.tag.querySelector(".tradeMark")===!!merchants[x.id]),"merchant labels");
 if(locked)return;
 near=a;menu("talk");close();
 approach(3.4,26);
 check(!mark().hidden&&!mark().classList.contains("locked")&&a.tag.textContent.includes(stories[4][0]),"introduced merchant");
 a.personalTrust=85;approach(3.4,90);
 check(mark().classList.contains("locked"),"personal refusal");
 approach(5.5,90);check(a.tag.hidden||mark().hidden,"distant trader");
 a.personalTrust=100;approach(3.4,85);
};
window.atMerchant=(score=85,met=true,id=4,angry=false)=>{
 if(paused)close();
 enterGame(initial);trust=score;
 for(const enemy of patrol)enemy.life=0;
 Object.assign(cargo,{hacksilver:38,timber:3,seeds:1,fieldstone:4,leather:1});
 const a=actors.find(x=>x.friend&&x.id===id);
 pitch=-.08;
 elapsedDay=hourSeconds*3;start();
 if(met){people.meet(stories[id][0]);tagVillager(a.tag,id)}
 a.personalTrust=angry?85:100;
 for(let i=0;i<24;i++){
  yaw=i*Math.PI/6;
  const d=i<12?2.25:1.4;
  Object.assign(player,{x:a.x-Math.sin(yaw)*d,z:a.z+Math.cos(yaw)*d});
  if(!can(player.x,player.z,.3))continue;
  eye=ground(player.x,player.z)+1.65;
  update(0);
  if(near===a&&!passagePrompt())break;
 }
 a.group.rotation.y=-yaw;renderGame();
 check(near===a,"merchant range "+id);
 check($("shop").hidden===!merchants[id],"shop prompt "+id);
};
window.dockCheck=()=>{
 atMerchant(85,false,1);
 pitch=-.6;update(0);
 check($("shop").hidden&&$("talk").textContent.includes("mooring"),"dock access");
 atMerchant(85,false,0);
};
window.drawShop=()=>portrait.paint(r,performance.now()+780);
window.previewTrade=(score=85,angry=false,id=4)=>{
 atMerchant(score,true,id,angry);
 $("shop").click();
 if(angry||score<=25)return check(!paused,"locked shop");
 check($("panel").querySelector(".market"),"no market");
 drawShop();
};
window.tradeTest=()=>{
 const q=s=>$("panel").querySelector(s);
 const exit=()=>q("footer button:last-child").textContent;
 check(exit()==="Another time","decline");
 q('[aria-label^="Buy seed"]').click();
 check(exit()==="Many thanks","purchase farewell");
 check(cargo.hacksilver===29&&cargo.seeds===2,"buy");
 q(".tradeTabs button:last-child").click();
 q('[aria-label^="Sell seed"]').click();
 check(cargo.hacksilver===35&&cargo.seeds===1&&exit()==="Many thanks","sell");
 const s=store.parse(JSON.stringify(store.current));
 check(s&&s.cargo.hacksilver===35&&s.cargo.seeds===1,"save trade");
 check(s.deedStats.tongue===9&&s.deedStats.wealth===6,"purchases and sales counted separately");
}
window.gatherTest=()=>{
 if(paused)close();enterGame(initial);
 const old=structuredClone(initial);delete old.cargo;delete old.gathered;
 old.homestead.built=3;old.homestead.stock=[1,2,3,4];
 const s=store.parse(JSON.stringify(old));
 check(s&&s.homestead.stock.join()==="1,2,3,4,0,0,0,0,0"&&s.cargo.timber===0,"migration");
 const found=[];
 for(const n of resources.nodes){
  if(found.filter(k=>k===n.kind).length>=(n.kind==="timber"?2:1))continue;
  Object.assign(player,{x:n.x,z:n.z});yaw=0;pitch=-.6;eye=n.y+1.65;start();update(0);
  if(resourceTarget!==n||near)continue;
  const before=carried()[n.kind];interact();
  check(carried()[n.kind]===before+n.count&&!resources.take(n),"gather "+n.kind);
  const saved=store.parse(JSON.stringify(store.current));
  check(saved,"save after "+n.kind);enterGame(saved);check(!resources.take(n),"saved depletion");
  found.push(n.kind);
 }
 check(found.length===5&&cargo.timber===4&&iron>=1,"gather sites "+found);
 resources.dawn(dawnCount(elapsedDay)+1);check(!resources.snapshot().used.length,"renew");
 return resources.nodes.length;
};
const studio=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,.01,10);
lens.position.z=4;
const models=lootRenderer(studio);
const rr=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});
rr.setSize(280,280);studio.background=new T.Color(0x102633);
window.sheet=i=>{
 const c=document.createElement("canvas");c.width=600;c.height=660;
 const ctx=c.getContext("2d");ctx.fillStyle="#091820";ctx.fillRect(0,0,600,660);
 const phase=2.5+2.5*Math.sin(2*Math.PI*i/36);
 ["hacksilver","timber","fieldstone","seeds"].forEach((key,j)=>{
  const x=12+j%2*296,y=12+Math.floor(j/2)*326;
  models.begin();models.draw(key,0,.08+.044*Math.sin(phase+j),0,phase,3,-.08,lens);models.end();rr.render(studio,lens);
  ctx.drawImage(rr.domElement,x,y);
  ctx.fillStyle="#102633";ctx.fillRect(x,y+264,280,46);
  ctx.strokeStyle="#ae8c57";ctx.strokeRect(x+.5,y+.5,279,309);
  ctx.fillStyle="#ffe2a5";ctx.textAlign="center";ctx.font="bold 20px Georgia";
  ctx.fillText(["HACKSILVER","TIMBER","STONE","SEED POUCH"][j],x+140,y+284);
 });
 return c.toDataURL().split(",")[1];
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
    p.setDefaultTimeout(4000);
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

    const {
      construct,
      stores,
      quote,
      rate,
      merchants,
      exchange,
      silverRange,
      rollSilver,
    } = await import("./economy.mjs");
    for (const [level, troll, min, max] of [
      [1, false, 1, 3],
      [3, false, 3, 6],
      [8, false, 5, 10],
      [20, true, 100, 150],
    ]) {
      const range = silverRange(level, troll);
      assert.equal(
        rollSilver(range, () => 0),
        min,
      );
      assert.equal(
        rollSilver(range, () => 0.9999),
        max,
      );
    }
    for (let i = 1; i < 16; i++) {
      const bag = Object.fromEntries(stores.map((k) => [k, 100])),
        h = { built: 0 };
      assert(!construct(h, i, bag));
      assert(construct(h, 0, bag));
      assert(construct(h, i, bag));
      assert.equal(h.built, 1 | (1 << i));
      assert(!construct(h, i, bag));
    }
    assert.deepEqual(
      [0, 25, 26, 49, 50, 74, 75, 89, 90, 100].map(rate),
      [0, 0, 125, 125, 100, 100, 90, 90, 80, 80],
    );
    for (const k of stores.slice().filter((k) => k !== "hacksilver"))
      assert(quote(k, 100, true) < quote(k, 100, false));
    assert(
      !exchange(
        { hacksilver: 0 },
        { id: 4, personalTrust: 100 },
        80,
        "seeds",
        false,
      ),
    );
    assert(
      !exchange(
        { hacksilver: 20 },
        { id: 4, personalTrust: 100 },
        80,
        "iron",
        false,
      ),
    );
    fs.mkdirSync("views", { recursive: true });
    fs.writeFileSync(
      "views/supplies.png",
      Buffer.from(await p.evaluate(() => sheet(0)), "base64"),
    );
    await p.evaluate(() => checkMarker(true));
    await p.screenshot({ path: "views/merchant-locked.png" });
    await p.evaluate(() => checkMarker());
    await p.screenshot({ path: "views/merchant-marker.png" });
    await p.evaluate(()=>dockCheck());
    await p.evaluate(()=>atMerchant(10,false));
    await p.screenshot({path:"views/shop-locked.png"});
    const lock=await p.locator("#shop").boundingBox();
    await p.touchscreen.tap(lock.x+lock.width/2,lock.y+lock.height/2);
    assert(await p.isHidden("#modal"));
    assert.match(await p.innerText("#notice"),/26 trust/);
    await p.evaluate(()=>atMerchant(26,false));
    await p.keyboard.press("f");
    assert(await p.isVisible(".market"));
    assert(!(await p.innerText("#panel")).includes("Sigvox"));
    await p.tap("#panel footer button:last-child");
    assert(await p.isHidden("#modal"));
    await p.keyboard.press("e");
    await p.evaluate(()=>drawShop());
    assert((await p.innerText("#panel")).includes("Sigvox"));
    assert(!(await p.innerText("#panel")).includes("Shop"));
    await p.screenshot({path:"views/shop-intro.png"});
    await p.evaluate(()=>atMerchant());
    await p.screenshot({path:"views/shop-near.png"});
    await p.tap("#talk");
    await p.evaluate(()=>drawShop());
    assert.equal(await p.locator("#panel .market, #panel .tradeStart").count(),0);
    await p.screenshot({path:"views/shop-talk.png"});
    await p.tap("#panel footer button:last-child");
    await p.tap("#shop");
    await p.evaluate(()=>drawShop());
    await p.screenshot({ path: "views/market.png" });
    await p.evaluate(() => tradeTest());
    await p.screenshot({ path: "views/sell.png" });
    await p.evaluate(() => {
      previewTrade(25);
      previewTrade(90, true);
    });
    assert.equal(await p.evaluate(() => gatherTest()), 48);
    for (const id of Object.keys(merchants))
      await p.evaluate((id) => previewTrade(26, false, Number(id)), id);
    console.log("Restoration order, trade, gathering, migration passed");

    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
