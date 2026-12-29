const fs = require("fs"),
  { chromium } = require("playwright-core"),
  es = require("esbuild"),
  assert = require("node:assert/strict");
const probe = `
store=openStore(actors,can,canRestore);initial=snapshot();enterGame(initial);

window.natural=()=>{
 start(); nextPatrolCheck=Infinity;
 Object.assign(player,{x:0,z:-11});yaw=0;
 life.restore({...life.snapshot(),next:1e6,raid:null},8);
 for(let i=0;i<800;i++)update(.05);
 return [clips.slice(),actors.filter(a=>a.friend&&a.town===0).map(a=>[a.id,a.x,a.z,a.activity])];
}
window.pairs=()=>{
 life.voices.reset();clips.length=0;
 const friends=actors.filter(a=>a.friend),[a,b]=[0,1].map(i=>friends.find(v=>v.id===i));
 for(const v of friends)Object.assign(v,{working:-1,atHearth:false,activity:"walking",evacuating:false,fright:0,alarm:null});
 Object.assign(player,{x:0,z:-6});
 for(const v of [a,b])Object.assign(v,{working:0,x:0,z:v===a?-9:-10,activity:v===a?"weaving":"carpentry"});
 const tick=(n,busy=false,night=false)=>{band.listen(n,false,true,0);life.voices.tick(n,0,busy,night)};
 tick(0);tick(2.4);tick(10);tick(12.4);tick(20);tick(22.4);tick(31);tick(33.4);
 tick(40,false,true);tick(45,true);
 const chat=clips.slice();
 const foe=patrol[0];Object.assign(foe,{life:50,boarding:false,x:0,z:-11});
 for(const v of [a,b])life.routine(v,.01,10,46,life.threat(v,.01),false);
 tick(46,true);tick(47,true);tick(54,true);
 const alarm=clips.slice();
 for(const v of [a,b]){v.evacuating=false;v.alarm=null;v.working=-1}
 tick(55);b.evacuating=true;b.alarm={enemy:foe};tick(56,true);
 return [chat,alarm,clips.slice(),b.vocalMood];
}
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
        if (Math.abs(this.buffer.duration - 16) < 0.1) {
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

    const [natural, locations] = await p.evaluate(() => natural());
    console.log(natural, locations);
    const [day, fear, all, mood] = await p.evaluate(() => pairs());
    console.log(day, fear, all, mood);
    assert(natural.length >= 2);
    assert.deepEqual(day, [0, 5, 1, 2, 0, 3, 5, 4]);
    assert.deepEqual(fear, [...day, 6]);
    assert.deepEqual(all, [...fear, 7]);
    assert.equal(mood, "afraid");
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
