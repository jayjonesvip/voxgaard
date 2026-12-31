const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const es = require("esbuild");

// Reuse the first stretch of road for each duel. Only the approach is skipped.
// Gear, stamina, health and XP carry over, and the game resolves every swing.
const scenario = `
const hunters = actors.filter(a=>!a.friend).slice(0,9);
// Stage the original nine duels to exercise each combat style. Test live patrols separately.
hunters.forEach((a,i)=>spawn(a.x,a.z,a.size,-1,rankAt(1+Math.floor(i/2)),a));
nextPatrolCheck=Infinity;
life.restore({...life.snapshot(),next:1e6,raid:null},8);
const stepFrames = n => { for(let i=0;i<n && !paused;i++)update(1/60); };
const until = (test,limit=240) => {
  while(!test() && limit-- > 0) stepFrames(1);
  if(!test()) throw Error("Timed out at "+test.toString());
};
let foe;
window.approach = i => {
  start();
  foe = hunters[i];
  player.x=foe.x=0; player.z=-29; foe.z=-32.1;
  foe.wait=0;
  until(()=>foe.wind>0);
  stepFrames(18);
  renderGame();
  return [foe.rank.level,foe.full,foe.tag.innerText,foe.tag.hidden,shieldsFront(foe)];
};
window.duel=()=>{
  const a = foe;
  const lvl=a.rank.level;
  const before=a.life, oldHp=hp, oldLevel=level;
  if(lvl>=3){
    // Veterans keep swinging. The two elites also stop most sword damage.
    strike();stepFrames(Math.round(contactTime*60)-1);
    if(before!==a.life)throw Error("Sword hit before the forward swipe");
    stepFrames(1);
    if(!(a.wind>0))throw Error("Interrupted an elite");
    const expected=swordDamage(level,blade)*(lvl>=4 ? .2 : 1);
    if(before-a.life!==Math.round(expected))throw Error("Shield reduction");
    until(()=>a.wind===0);
    if(hp!==oldHp-a.rank.damage)throw Error("Axe damage");
    if(lvl===5){
      if(!a.followUp)throw Error("Missing second attack");
      until(()=>a.wind>0);
      until(()=>a.wind===0);
      if(hp!==oldHp-2*a.rank.damage || a.followUp)throw Error("Jarl combo");
    }
    until(()=>a.wind>0);
  }
  const hurt=oldHp-hp;
  guard=true;
  const protectedHp=hp;
  until(()=>a.wind===0);
  if (hp!==protectedHp || a.followUp || shieldsFront(a)) throw Error("Block failed");
  guard=false;
  // Counter in the openings between swings, then block the next attack.
  let frames=0;
  while(a.life>0 && frames++<900) {
    guard = a.wind>0;
    if(!guard && a.wait>.15 && energy>=30)strike();
    stepFrames(1);
  }
  guard=false;
  if(a.life>0 || hp!==protectedHp + maxHealth(level)-maxHealth(oldLevel))throw Error("Counter failed "+JSON.stringify({frames,life:a.life,hp,protectedHp,energy,elapsedDay,raid:!!life.raid}));
  stepFrames(16);renderGame();
  return {level,xp,hp,cap:maxHealth(level),kills,iron,hurt,
    xpLabel:$("xpText").innerText,reward:$("reward").innerText,attack:swordDamage(level,blade)};
};
window.recover=()=>{
  if(hp<maxHealth(level) && (bread || tonic))use(bread && hp+25>=maxHealth(level)?1:2);
  if(hp>maxHealth(level))throw Error("Overheal");
  // Rest between duels so slower promotions do not turn a block test into exhaustion.
  stepFrames(300);
};
window.finish=()=>{
  stepFrames(130);
  const endless=!paused && kills===9;
  nextPatrolCheck=0;
  stepFrames(400);
  const returned=hunters.filter(a=>a.life>0);
  return [xp,endless,returned.map(a=>[a.rank.level,dist(player.x,player.z,a.homeX,a.homeZ),a.raiding])];
};
window.smallScreen = () => {
  gainXP(569);
  update(.02);renderGame();
};
window.checkCarry = () => {
  hp=97;
  gainXP(130);
  const promoted=[level,xp,hp,$("xpText").textContent];
  use(1);
  const healed=hp;
  use(2);
  return [promoted,healed,tonic];
};
window.repeatPatrols=()=>{
  const count = scene.children.length;
  let seen=0,rare=0;
  for(let round=0; round<15; round++){
    gainXP(400);
    for (const a of patrol){a.life=0;a.fall=7;a.returnAt=0}
    for(let j=0;j<patrol.length;j++) {
      elapsedDay+=15;
      replenish();
      if(patrol.filter(a=>a.life>0 && a.rank.level>level).length>1)throw Error("Too many elites");
    }
    for(const a of patrol.filter(a=>a.life>0)){
      const d=dist(player.x,player.z,a.x,a.z);
      if(d<24 || !can(a.x,a.z) || Math.abs(a.rank.level-level)>1)throw Error("Invalid reinforcement");
      seen++;
      if(a.rank.level>level)rare++;
    }
    if(scene.children.length!==count || document.querySelectorAll(".enemy").length!==patrol.length)throw Error("Patrol leak");
  }
  store=openStore(actors,can);
  const s=store.parse(JSON.stringify(snapshot()));
  if(!s)throw Error("Invalid high-level save");
  const actual=[level,xp,trust,blade,armor,bread,tonic];
  enterGame(s);
  renderGame();
  if(JSON.stringify(actual)!==JSON.stringify([level,xp,trust,blade,armor,bread,tonic]))throw Error("Progress changed");
  return {seen,rare,level,xp};
};
`;

(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 160));
    });
    const js = es.buildSync({
      stdin: {
        contents:
          fs
            .readFileSync("game.js", "utf8")
            .replace(/requestAnimationFrame\(frame\);?\s*$/, "") + scenario,
        resolveDir: process.cwd(),
      },
      bundle: true,
      write: false,
      loader: { ".mp3": "base64" },
    }).outputFiles[0].text;
    const init = async () => {
      await page.goto("about:blank");
      await page.setContent(
        fs.readFileSync("index.html", "utf8").split("<script>")[0],
      );
      await page.addScriptTag({ content: js });
      await page.evaluate(() => document.fonts.ready);
    };
    const snap = (name) =>
      page.screenshot({
        path: "views/" + name + ".png",
        animations: "disabled",
      });
    await init();
    for (let i = 0; i < 9; i++) {
      const [rank, health, label, hidden, guarded] = await page.evaluate(
        (i) => window.approach(i),
        i,
      );
      assert.equal(rank, Math.floor(i / 2) + 1);
      assert.equal(hidden, false);
      assert(label.includes("LV " + rank));
      assert.equal(guarded, rank >= 4);
      if (i % 2 === 0) await snap("rank-" + rank);
      const state = await page.evaluate(() => window.duel());
      console.log({ rank, health, ...state });
      assert.equal(state.kills, i + 1);
      assert.equal(state.xp, [30, 60, 105, 150, 215, 280, 370, 460, 590][i]);
      assert.equal(state.level, [1, 1, 1, 2, 2, 2, 3, 3, 4][i]);
      assert.equal(state.cap, 100 + 10 * (state.level - 1));
      assert.equal(state.attack, 35 + 3 * (state.level - 1));
      assert(state.reward.includes("XP"));
      if (i === 3) {
        await snap("level-up");
        await page.tap("#bag");
        assert.match(
          await page.locator("#panel").innerText(),
          /150 XP to level 3/,
        );
        await snap("level-inventory");
        await page.getByText("Close", {exact:true}).tap();
      }
      if (i !== 8) await page.evaluate(() => window.recover());
    }
    const [earned, endless, returned] = await page.evaluate(() =>
      window.finish(),
    );
    console.log("replenishment", earned, endless, returned);
    assert.equal(earned, 590);
    assert(
      endless &&
        returned.length > 0 &&
        returned.every(([rank, d]) => rank >= 3 && rank <= 5 && d >= 24),
    );
    await page.setViewportSize({ width: 320, height: 640 });
    await init();
    await page.evaluate(() => window.smallScreen());
    await snap("level-small");
    assert.equal(await page.locator("#xpText").innerText(), "269 / 270 XP");
    await init();
    assert.deepEqual(await page.evaluate(() => window.checkCarry()), [
      [2, 130, 107, "10 / 180 XP"],
      110,
      1,
    ]);
    const repeat = await page.evaluate(() => window.repeatPatrols());
    console.log("Repeated patrols", repeat);
    assert(
      repeat.seen >= 60 &&
        repeat.rare > 0 &&
        repeat.rare < repeat.seen * 0.15 &&
        repeat.level > 5,
    );
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
