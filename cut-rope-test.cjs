const { chromium } = require("playwright-core"),
  es = require("esbuild"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);
initial=snapshot();
const advance=(s)=>{for(let f=0;f<Math.round(s*20);f++)update(.05)};
const stage=(x,z,angle,look)=>{
 Object.assign(player,{x,z});eye=ground(x,z)+1.65;yaw=angle;pitch=look;
 hud();update(0);renderGame();
};
window.storyBits=()=>deeds.stats.snapshot().stories;
window.elderCheck=(n,score)=>{
 enterGame(initial);
 const elder=actors.find(a=>a.id===n);
 for(const a of patrol)if(dist(elder.x,elder.z,a.x,a.z)<10)a.life=0;
 trust=score;
 stage(elder.x+2.3,elder.z+.09,-Math.PI*.5,-.19);
 return near?.id;
};
window.inspectTrace=i=>{
 enterGame(initial);
 const s=traces.sites[i],x=s.x,z=s.z+(i>=5?-2.15:2.15);
 stage(x,z,i>=5?Math.PI:0,Math.atan2(s.y-ground(x,z)-1.65,2.15));
 return [can(x,z),carving?.title,s.title,near?.id,$("talk").textContent,r.getContext().getError()];
};
window.inspectTie=(i,score)=>{
 enterGame(initial);trust=score;const s=traces.sites[i+7];
 const range=i===9?1:1.77;stage(s.x,s.z+range,0,-.11);
 return [can(player.x,player.z),carving===s,s.threshold,s.title];
};
window.ash=()=>{enterGame(initial);stage(-91.5,-.33,1.19,-.12)};
window.challengeCheck=i=>{
 enterGame(initial);start();
 const a=patrol[i];
 for(const b of patrol)if(b!==a&&b.z<-29&&b.x>-10)Object.assign(b,{x:.4,z:-46,y:ground(.4,-46)});
 Object.assign(a,{x:.2,z:-34,y:ground(.2,-34),navigation:null,plan:null});
 stage(0,i===3?-28.35:-25,0,-.11);
 advance(.2);renderGame();
 return [a.name,a.personality,a.duty,a.hesitate,a.awake,$("voice").innerText,$("voice").hidden];
};
window.hesitation=()=>{
 const a=patrol[3],saved=store.parse(JSON.stringify(snapshot()));
 if(!saved)throw Error("Invalid save during hesitation");
 enterGame(saved);
 const holdingBack=a.hesitate>elapsedDay && a.duty==="remember" && !a.awake;
 advance(1.95);
 return [holdingBack,a.remembered,a.awake,a.hesitate];
};
window.listenCheck=()=>{
 enterGame(initial);start();nextPatrolCheck=Infinity;
 life.restore({...life.snapshot(),next:1e6,raid:null},8);
 advance(152);
 stage(.6,-27.53,.26,-.17);advance(.25);renderGame();
 const words=[];
 for(let i=0;i<15;i++){
  if(!$("voice").hidden && words.at(-1)!==$("voice").innerText)words.push($("voice").innerText);
  advance(.2);
 }
 renderGame();
 return words;
};
window.mapState=()=>[paused,elapsedDay,hp,energy,holding,!!dismissAtlas];
window.home=()=>enterGame(initial);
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

    p.setDefaultTimeout(4500);
    const tap = (name) => p.getByRole("button", { name, exact: true }).tap();
    const photo = (name) =>
      p.screenshot({ path: "views/rope-" + name + ".png" });
    await p.evaluate(() => window.home());
    await p.tap("#pause");
    await tap("Island map");
    const frozen = await p.evaluate(() => window.mapState());
    assert.ok(frozen[0] && frozen[5]);
    await photo("atlas");
    const sheet = p.locator(".mapView canvas");
    const home = await sheet.boundingBox();
    const pin = p.locator(".mapView .playerPin");
    const anchor = await pin.boundingBox();
    const checkPin = async () => {
      const box = await pin.boundingBox(), map = await sheet.boundingBox();
      assert.equal(box.width,anchor.width);
      assert.equal(box.height,anchor.height);
      for(const [axis,size,f] of [["x","width",.5],["y","height",1]]) {
        const ratio = (anchor[axis]+f*anchor[size]-home[axis])/home[size];
        assert.ok(Math.abs(box[axis]+f*box[size]-map[axis]-ratio*map[size])<1);
      }
    };
    await tap("Zoom in");
    await checkPin();
    await photo("marker-zoom");
    const closeUp = await sheet.boundingBox();
    assert.ok(closeUp.width > home.width * 1.45);
    await p.mouse.move(206, 355);
    await p.mouse.down();
    await p.mouse.move(144, 334, { steps: 3 });
    await p.mouse.up();
    await checkPin();
    assert.ok((await sheet.boundingBox()).x < closeUp.x - 15);
    await tap("Fit island");
    assert.deepEqual(await sheet.boundingBox(), home);
    assert.deepEqual(await p.evaluate(() => window.mapState()), frozen);
    const session = await p.context().newCDPSession(p);
    const pinch = (type, points) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: points.map((x, id) => ({ x, y: 385, id })),
      });
    await pinch("touchStart", [160, 230]);
    await pinch("touchMove", [135, 255]);
    await pinch("touchMove", [125, 265]);
    await pinch("touchEnd", []);
    await p.waitForFunction(
      () => parseFloat(document.querySelector(".mapTools output").value) > 145,
    );
    await checkPin();
    await tap("Fit island");
    await p.setViewportSize({ width: 844, height: 390 });
    await p.waitForFunction(
      () =>
        document.querySelector(".mapView canvas").getBoundingClientRect()
          .height <= 390,
    );
    await tap("Back to pause");
    await p.setViewportSize({ width: 390, height: 844 });
    await tap("Resume");
    await p.keyboard.press("m");
    await sheet.waitFor();
    await p.keyboard.press("m");
    assert.equal(await sheet.count(), 0);
    assert.deepEqual(await p.evaluate(() => window.mapState()), [
      false,
      frozen[1],
      frozen[2],
      frozen[3],
      false,
      false,
    ]);
    console.log(
      "Offline atlas, zoom, pinch, drag, fit, rotation, M and pause passed",
    );
    await p.evaluate(() => window.ash());
    await photo("ashwick");
    for (let i = 0; i < 7; i++) {
      const [valid, selected, title, who, label, error] = await p.evaluate(
        (i) => window.inspectTrace(i),
        i,
      );
      console.log(i, valid, selected, title, who, label, error);
      if (i === 0 || i > 3)
        await photo(["bounty", , , , "gate", "shield", "horse"][i]);
      assert.equal(error, 0);
      assert.ok(valid);
      assert.equal(selected, title);
      await p.tap("#talk");
      assert.equal(await p.innerText(".saga h1"), title);
      if (i === 0) await photo("warrant");
      await tap("Close");
    }
    for (let i = 0; i < 11; i++) {
      const [safe, active, threshold, title] = await p.evaluate(
        (i) => window.inspectTie(i, 95),
        i,
      );
      console.log(i, safe, active, threshold, title);
      assert.ok(safe && active);
      if (i === 0) {
        await photo("door");
        await tap("Inspect cut rope");
        assert.equal(await p.innerText(".saga h1"), title);
        await photo("shelter");
        await tap("Close");
      }
      assert.equal(
        (
          await p.evaluate(
            (args) => window.inspectTie(...args),
            [i, threshold - 1],
          )
        )[1],
        false,
      );
    }
    const shout = await p.evaluate(() => window.challengeCheck(0));
    console.log(shout);
    await photo("hakvox");
    assert.match(shout[5], /Hakvox.*Rope-Cutter!/);
    assert.equal(shout[6], false);
    const g = await p.evaluate(() => window.challengeCheck(3));
    console.log(g);
    await photo("voxgunn");
    assert.equal(g[2], "remember");
    assert.match(g[5], /Brother/);
    assert.equal(g[6], false);
    assert.deepEqual(await p.evaluate(() => window.hesitation()), [
      true,
      true,
      true,
      0,
    ]);
    const pair = await p.evaluate(() => window.listenCheck());
    console.log(pair);
    await photo("fire");
    assert.ok(
      pair.length >= 2 &&
        pair.some((x) => x.includes("Hakvox")) &&
        pair.some((x) => x.includes("Vidvox")),
    );
    const titles = new Set(),
      nameTitles = new Set();
    for (const [i, name] of [
      "Halvox",
      "Voxyra",
      "Ketvox",
      "Voxvala",
    ].entries()) {
      for (const score of [59, 60, 74, 75, 85, 95]) {
        assert.equal(
          await p.evaluate(
            (args) => window.elderCheck(...args),
            [i + 10, score],
          ),
          i + 10,
        );
        assert.ok(!(await p.innerText("#talk")).includes(name));
        await p.tap("#talk");
        assert.match(await p.innerText("#panel"),new RegExp(name));
        const words = await p.innerText("#panel");
        assert.equal(words.includes("Ask about the roads"), score >= 75);
        assert.equal(words.includes("Ask about Ashwick"), score >= 60);
        assert.equal(words.includes("What does Vox mean?"), score >= 60);
        if (score >= 60) {
          await tap("What does Vox mean?");
          assert.equal(await p.textContent(".cord .origin"), "Carrying Vox");
          assert.match(await p.innerText(".cord .teller"), new RegExp(name));
          if (score === 95)
            assert.match(await p.textContent(".cord"), /\btroth\b/);
          nameTitles.add(await p.innerText(".cord h1"));
          const previous = p.locator(".cord summary");
          assert.equal(
            await previous.count(),
            [75, 85, 95].filter((n) => score >= n).length,
          );
          if (score === 95) {
            await photo("name-" + name);
            await previous.last().tap();
            assert.ok(await p.locator(".cord details[open] p").isVisible());
          }
          await tap("Back to " + name);
          await tap("Ask about Ashwick");
          const story = await p.innerText(".cord");
          const bits=await p.evaluate(()=>window.storyBits());
          assert.equal(bits,score>=95 ? (3 << (i*2)) : 0);
          titles.add(await p.innerText(".cord h1"));
          assert.equal(
            story.includes("count the doors"),
            i === 3 && score === 95,
          );
          const earlier = p.locator(".cord summary");
          assert.equal(
            await earlier.count(),
            [75, 85, 95].filter((n) => score >= n).length,
          );
          if (score === 95) {
            if (i === 3) await photo("voxvala");
            await earlier.last().tap();
            assert.ok(await p.locator(".cord details[open] p").isVisible());
          }
          await tap("Back to " + name);
        }
        await tap(score >= 75 ? "Until we meet again" : "I understand");
      }
    }
    assert.equal(titles.size, 16);
    assert.equal(nameTitles.size, 16);
    assert.deepEqual(errors, []);
    console.log(
      "Bounties, three Ashwick objects, recognition, camp rumours, restored hesitation and 32 trust memories passed",
    );
  } finally {
    await b.close();
  }
})();
