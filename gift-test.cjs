const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const npc=id=>actors.find(a=>a.friend&&a.id===id);
const offer=()=>$("panel").querySelector(".gift");
const reload=()=>{const s=store.parse(JSON.stringify(store.current));check(s,"saved");enterGame(s)};
const talk=id=>{near=npc(id);near.alarm=null;menu("talk")};
window.giftScene=(id,score,item,raided=false)=>{
 if(paused)close();
 enterGame(initial);trust=score;
 for(const b of patrol)b.life=0;
 const a=npc(id);
 Object.assign(player,{x:a.x,z:a.z+2.25});
 yaw=0;pitch=-.16;eye=ground(player.x,player.z)+1.65;
 elapsedDay=hourSeconds*3;start();update(0);
 people.meet(stories[id][0]);
 for(let seed=0;seed<10000;seed++){
  gifts.seed=seed;
  if(offeredGift(gifts,id,trust)===item)break;
 }
 if(raided)life.looted.add(a.town);
 talk(id);
 check(!!offer()===(!raided&&!!item),"offer "+id+" "+item);
 portrait.paint(r,performance.now()+780);
};
window.auditGifts=()=>{
 giftScene(6,30,"bread");
 const before=carried(),seed=gifts.seed;
 close();reload();talk(6);
 check(gifts.seed===seed&&offer().textContent.includes("bread"),"stable offer");
 const btn=offer();btn.click();btn.click();
 check(bread===before.bread+1&&iron===before.iron&&tonic===before.tonic,"one item");
 reload();talk(6);check(!offer(),"duplicate");close();
 const old=snapshot();delete old.gifts;enterGame(store.parse(JSON.stringify(old)));
 check(gifts.claimed.includes(6),"legacy helped flag");
 for(const invalid of [{claimed:[6,6]},{claimed:[0,1,2,3]},{active:100},{kept:[7]},{hearth:-1}]){
  check(!store.parse(JSON.stringify({...snapshot(),gifts:{...gifts,...invalid}})),"invalid gift data");
 }
 giftScene(4,75,"tonic",true);check(!offer(),"plundered");close();
 life.looted.clear();npc(4).personalTrust=95;talk(4);check(!offer(),"grudge");close();
 giftScene(7,80,"iron");offer().click();check(iron===initial.iron+1,"smith");
 giftScene(16,80,"leather");offer().click();check(cargo.leather===1,"leather");
 giftScene(10,98,"keepsake");offer().click();reload();
 check(gifts.kept.includes(10),"keepsake saved");
 gifts.claimed=[];check(offeredGift(gifts,10,98)==="hearth","no duplicate memento");
 giftScene(11,100,"hearth");offer().click();reload();
 check(gifts.hearth===1,"tonic saved");hp=10;menu("bag");
 $("panel").querySelector('[aria-label^="Drink hearth"]').click();
 reload();check(gifts.hearth===0&&hp===maxHealth(level),"full heal");
 enterGame(initial);trust=100;
 const list=actors.filter(a=>a.friend&&!a.elder&&offeredGift(gifts,a.id,trust)).map(a=>a.id);
 for(let seed=0;list.length<4&&seed<100;seed++){
  gifts.seed=seed;list.length=0;
  for(const a of actors)if(a.friend&&!a.elder&&offeredGift(gifts,a.id,trust))list.push(a.id);
 }
 for(const id of list.slice(0,3)){talk(id);offer().click()}
 reload();talk(list[3]);check(!offer()&&gifts.claimed.length===3,"cap");close();
 home.built=1;showCottage(home);Object.assign(player,{x:4.8,z:15});update(0);
 wake();wake();check(gifts.claimed.length===3&&gifts.day===0,"sleep cannot refresh");
 gifts.active=90;wake();check(!gifts.claimed.length&&!gifts.active&&gifts.day===3,"rest after active play");
 gifts.active=90;gifts.claimed=[0];elapsedDay=nextDawn(elapsedDay)-.01;update(1/60);
 check(!gifts.claimed.length&&gifts.day===4,"natural dawn");
 enterGame(initial);start();update(1/60);check(!gifts.active,"idle");
 keys.w=1;update(1/60);keys.w=0;check(gifts.active>0,"movement");
 enterGame(initial);
 Object.assign(player,{x:48.35,z:-90.3});yaw=0;pitch=-.26;eye=ground(player.x,player.z)+1.65;
 elapsedDay=9*hourSeconds;start();update(0);trust=100;
 for(let i=0;i<500;i++){gifts.seed=i;if(offeredGift(gifts,17,trust)==="keepsake")break}
 interact();check(!offer()&&!sea.state.introduced&&!$("panel").textContent.includes("Torvox"),"keeper gate");close();
 level=5;xp=xpFloor(level);sea.state.resent=15;
 interact();check(!offer(),"keeper grudge");close();sea.state.resent=0;
 interact();check(offer()&&sea.state.introduced,"keeper gift");offer().click();reload();
 check(gifts.kept.includes(17)&&sea.state.introduced,"keeper saved");
};
window.keptScene=()=>{
 offer().click();menu("bag");
 const el=$("panel").querySelector(".kept");el.open=true;el.scrollIntoView({block:"center"});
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

    const { giftChance, offeredGift, freshGifts } = await import("./gifts.mjs");
    assert.deepEqual(
      [0, 29, 30, 49, 50, 69, 70, 84, 85, 94, 95, 100].map((n) =>
        giftChance(n),
      ),
      [0, 0, 10, 10, 20, 20, 30, 30, 40, 40, 50, 50],
    );
    assert.equal(giftChance(94, true), 0);
    assert.equal(giftChance(95, true), 15);
    for (const id of [10, 11, 12, 13, 17]) {
      const items = new Set(
        Array.from({ length: 1000 }, (_, i) =>
          offeredGift(freshGifts(i, 6), id, 95),
        ),
      );
      assert.deepEqual(items, new Set([null, "keepsake", "hearth"]));
    }
    await p.evaluate(() => auditGifts());
    for (const [file, ...args] of [
      ["farmer", 6, 38, "bread"],
      ["hearth", 11, 98, "hearth"],
      ["raided", 4, 80, "tonic", true],
      ["friend", 4, 85, "tonic"],
      ["elder", 10, 100, "keepsake"],
    ]) {
      await p.evaluate((a) => giftScene(...a), args);
      await p.screenshot({ path: "views/gift-" + file + ".png" });
    }
    await p.evaluate(() => keptScene());
    await p.screenshot({ path: "views/gift-satchel.png" });
    console.log(
      "Gift thresholds, profession, grudges, raids, migration, saves, healing, keepsakes, cap, dawn and sleep passed",
    );
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
