const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);

import {lootRenderer} from "./loot";
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
window.previewTrade=(score=85,angry=false,id=4)=>{
 if(paused)close();
 enterGame(initial);trust=score;
 Object.assign(cargo,{hacksilver:38,timber:3,seeds:1,fieldstone:4,leather:1});
 const a=actors.find(x=>x.friend&&x.id===id);
 Object.assign(player,{x:a.x,z:a.z+1.9});
 yaw=0;pitch=-.16;eye=ground(player.x,player.z)+1.65;
 elapsedDay=hourSeconds*3;start();update(0);near=a;a.personalTrust=angry?85:100;
 people.meet(stories[id][0]);menu("talk");
 const b=$("panel").querySelector(".tradeStart");
 if(angry)return check(!b,"grudge");
 if(score<=25)return check(b.disabled,"trust locked");
 b.click();check($("panel").querySelector(".market"),"no market");
 portrait.paint(r,performance.now()+780);
}
window.tradeTest=()=>{
 const q=s=>$("panel").querySelector(s);
 q('[aria-label^="Buy seed"]').click();
 check(cargo.hacksilver===29&&cargo.seeds===2,"buy");
 q(".tradeTabs button:last-child").click();
 q('[aria-label^="Sell seed"]').click();
 check(cargo.hacksilver===35&&cargo.seeds===1,"sell");
 const s=store.parse(JSON.stringify(store.current));
 check(s&&s.cargo.hacksilver===35&&s.cargo.seeds===1,"save trade");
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
      [1, true, 4, 12],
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
    for (let i = 1; i <= 6; i++) {
      const bag = Object.fromEntries(stores.map((k) => [k, 20])),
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
    await p.evaluate(() => previewTrade());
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
