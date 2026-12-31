const { chromium } = require("playwright-core"),
  assert = require("node:assert/strict"),
  es = require("esbuild"),
  fs = require("fs");
(async () => {
  let browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    let page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    let errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(
      require("url").pathToFileURL(process.cwd() + "/index.html").href,
    );
    await page.waitForSelector(".enemy", { state: "attached" });
    await page.tap("#newGame");
    await page.tap("#bag");
    await page.getByText("Close", {exact:true}).tap();
    let client = await page.context().newCDPSession(page);
    async function touch(x, y, n) {
      await client.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y }],
      });
      await page.waitForTimeout(n);
      await client.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    }
    await touch(76, 584, 500);
    await touch(327, 674, 400);
    await page.tap("#pause");
    assert.match(
      await page.locator("article").innerText(),
      /0 Vikings defeated/,
    );
    await page.getByText("Sound on", { exact: false }).tap();
    await page.getByText("Sound off", { exact: false }).tap();
    await page.getByText("Resume").tap();
    let js = es.buildSync({
      stdin: {
        contents:
          fs
            .readFileSync("game.js", "utf8")
            .replace(/requestAnimationFrame\(frame\);?\s*$/, "") +
          `
window.probe=()=>[audio.ready,audio.state,audio.seaLevel]
window.verify=()=>{
let advance=n=>{while(n--)update(.05)}
advance(1);route(actors[0]);let reach=actors.map(a=>steps[idx(Math.round(a.x),Math.round(a.z))])
let sizeCheck=heights.filter(h=>h>=0).length
start(); advance(2 * hourSeconds / .05); // Waiting at spawn never activates an enemy.
const quiet=hp===100&&actors.every(a=>!a.awake)
keys.w=1;advance(Math.round(18 / (walkSpeed * .05)));
const peaceful=actors.every(a=>!a.awake)
let enemy=actors[0]
for(let n=0;n<180&&enemy.wind===0;n++)advance(1)
let gap=dist(enemy.x,enemy.z,player.x,player.z)
guard=true;advance(19);let blocked=[hp,energy];guard=false;advance(47);let wounded=hp;
keys.w=0;holding=true;advance(20);holding=false
const fallen=enemy.fall>0&&enemy.parts.axe.parent===scene&&enemy.parts.shield.parent===scene
advance(24)
const down=enemy.group.rotation.x<-1.5&&enemy.group.scale.y===enemy.size*.1
advance(130)
const gone=!enemy.group.visible&&!enemy.parts.axe.visible
const pile=spoils.snapshot().find(d=>d.kind==="iron")
if(iron!==0||pile?.kind!=="iron"||pile.count!==2)throw Error("Missing Viking drop")
keys.w=1;for(let i=0;i<45&&!iron;i++)advance(1);keys.w=0
if(iron!==2||spoils.snapshot().some(d=>d.kind==="iron"))throw Error("Uncollected iron")
let fight=[kills,iron,hp,trust]
player.x=forgeX-2.25;player.z=forgeZ+.8;yaw=pi/2;update(0);interact()
let loaves=bread;$('panel').querySelector('button').click()
advance(138);let upgrade=[blade,iron,loaves-bread];yaw=0
gifts.seed=10;trust=30;let a=actors.find(a=>a.id===0);player.x=a.x;player.z=a.z+1.8;advance(20)
const pack=[bread,tonic,iron];menu('talk');$('panel').querySelector('.gift').click();let gift=[a.helped,bread-pack[0],tonic-pack[1],iron-pack[2]]
advance(20);strike();advance(20);strike();advance(6);let penalty=[trust,a.life,xp,a.fright,a.personalTrust];trust=25
let b=actors[4];player.x=b.x-1.85;player.z=b.z;yaw=pi/2;advance(1);menu('talk');let refused=$('panel').innerText
close();iron=3;
// Give Freyvox time to walk back from shelter after the village is safe.
life.restore({...life.snapshot(),next:1e6,raid:null},timeOfDay);
for(const a of patrol)if(dist(a.x,a.z,leatherX,leatherZ)<26)a.life=0;
Object.assign(player,{x:leatherX-1.05,z:leatherZ-1.55});yaw=2.68;update(0);
for(let i=0;i<520&&!atLeatherBench();i++)advance(1);
if(!atLeatherBench())throw Error("Freyvox did not return "+[leatherworker.x,leatherworker.z,leatherworker.activity,life.raid?.town,leatherworker.alarm?.enemy?.life]);
interact();panel.querySelector("button").click();advance(138);let defense=[armor,iron];hp=10;use(1);use(2);let healed=hp;return {quiet,peaceful,sizeCheck,gap,fallen,down,gone,defense,healed,reach,blocked,wounded,fight,upgrade,gift,penalty,refused,homes:actors.map(a=>can(a.homeX,a.homeZ))}
}`,
        resolveDir: process.cwd(),
      },
      bundle: true,
      loader: { ".mp3": "base64" },
      write: false,
    }).outputFiles[0].text;
    await page.goto("about:blank");
    await page.setContent(
      fs.readFileSync("template.html", "utf8").split("<script>")[0],
    );
    await page.addScriptTag({ content: js });
    await page.keyboard.press("ArrowUp");
    await page.waitForFunction(
      () => window.probe()[0] > 0 && window.probe()[1] === "running",
    );
    let out = await page.evaluate(() => window.verify());
    console.log(out, errors);
    assert(out.quiet && out.peaceful);
    assert(out.sizeCheck > 16000);
    assert(out.gap > 2.5 && out.gap < 3.1);
    assert(out.fallen && out.down && out.gone);
    assert(out.homes.every(Boolean));
    assert(out.reach.every((n) => n >= 0));
    assert.equal(out.blocked[0], 100);
    assert(out.wounded < 100);
    assert(out.fight[0] >= 1);
    assert.deepEqual(out.upgrade, [2, 0, 1]);
    assert.deepEqual(out.gift,[true,1,0,0]);
    assert.equal(out.fight[3], 3);
    assert.equal(out.penalty[0], 30);
    assert.equal(out.penalty[4], 85);
    assert.equal(out.penalty[1], 42);
    assert(out.penalty[3] > 0);
    assert.equal(out.penalty[2], 30, "No XP for knocking down a villager");
    assert(
      !out.refused.includes("Accept bread") &&
        !out.refused.includes("Tell me a tale"),
    );
    assert.deepEqual(out.defense, [1, 1]);
    assert.equal(out.healed, 90);
    assert.equal(errors.length, 0);
  } finally {
    await browser.close();
  }
})();
