const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);

window.exchange=(time,duty,alert=false)=>{
 const [a,b]=patrol;
 Object.assign(player,{x:.6,z:-27.53});
 for(const v of [a,b])Object.assign(v,{x:v===a?-.6:1.8,z:-36,life:50,duty,awake:false,raiding:false,withdraw:false,boarding:false,warning:0,marching:false,plan:{partner:v===a?b:a}});
 band.listen(time,alert,false,0);
 return $("voice").textContent;
};
window.checkCampHistory=()=>{
 enterGame(initial);
 exchange(0,"talk");exchange(2.5,"talk");exchange(3,"talk",true);
 const interrupted=band.heardRumours;
 const heard=[];
 for(let i=1;i<=7;i++){
   const at=i*10;
   heard.push(exchange(at,"talk").split("·").at(-1));
   exchange(at+2.5,"talk");
   exchange(at+5,"talk");
 }
 const saved=snapshot().whispers;
 enterGame({...initial,whispers:saved});
 exchange(80,"talk");
 const muted=$("voice").hidden;
 exchange(82.5,"talk");
 const hidden=$("voice").hidden;
 enterGame(initial);
 exchange(90,"talk");
 return {heard,interrupted,saved:saved.camp,muted,hidden,reset:!$("voice").hidden};
};
window.moveEar=audio.locateVoice;
window.muteCamp=audio.toggle;
window.pauseCamp=()=>menu("pause");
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
    await p.evaluate(() => {
      window.levels = [];
      window.pans = [];
      const target = AudioParam.prototype.setTargetAtTime;
      AudioParam.prototype.setTargetAtTime = function (value, t, k) {
        if (k === 0.035 && value > 0 && value < 0.58) levels.push(value);
        if (k === 0.04) pans.push(value);
        return target.call(this, value, t, k);
      };
      window.clips = [];
      window.done = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (Math.abs(this.buffer.duration - 12) < 0.1) {
          if (
            !this.buffer
              .getChannelData(0)
              .slice(
                args[1] * this.buffer.sampleRate,
                (args[1] + 1.9) * this.buffer.sampleRate,
              )
              .some((x) => Math.abs(x) > 0.05)
          )
            throw Error("Empty clip");
          clips.push(args[1] / 2);
          this.addEventListener("ended", () => done.push(args[1] / 2));
        }
        return start.apply(this, args);
      };
    });
    await p.addScriptTag({ content: js });

    await p.touchscreen.tap(10, 10);
    await p.waitForTimeout(700);
    const pair = await p.evaluate(() => [
      exchange(10, "talk"),
      exchange(12.5, "talk"),
    ]);
    assert.notEqual(pair[0], pair[1]);
    await p.waitForTimeout(140);
    await p.evaluate(() => moveEar(14, 0, Math.PI));
    const [levels, pans] = await p.evaluate(() => [window.levels, window.pans]);
    assert(levels.at(-1) < levels.at(-2));
    assert(pans.at(-1) < 0 && pans.at(-2) > 0);
    await p.evaluate(() => {
      exchange(20, "toast");
      exchange(22.5, "toast");
      exchange(30, "laugh");
      exchange(32.5, "laugh");
      exchange(33, "laugh", true);
    });
    await p.waitForTimeout(240);
    const [played, ended] = await p.evaluate(() => [clips, done]);
    console.log(pair, played, ended);
    assert.deepEqual(played, [1, 0, 4, 2, 5, 3]);
    assert.equal(ended.length, 6);
    await p.evaluate(() => {
      muteCamp();
      exchange(40, "talk");
      muteCamp();
      exchange(42.5, "talk");
      pauseCamp();
    });
    await p.waitForTimeout(250);
    assert.deepEqual(
      await p.evaluate(() => [clips.length, done.length]),
      [7, 7],
    );
    const history = await p.evaluate(() => checkCampHistory());
    assert.equal(history.interrupted, 0);
    assert.equal(new Set(history.heard).size, 7);
    assert.equal(history.saved, 127);
    assert.ok(history.muted && history.hidden && history.reset);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
