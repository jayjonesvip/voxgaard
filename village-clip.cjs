// Capture the same deterministic encounter used in combat-preview, including game audio.
const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  es = require("esbuild"),
  { spawn, execFileSync } = require("node:child_process");
const ff = process.env.FFMPEG || "ffmpeg";
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    page.on("pageerror", (e) => console.log(e.message));
    const original = fs.readFileSync("index.html", "utf8");
    await page.setContent(original.slice(0, original.indexOf("<script>")));
    const js = es.buildSync({
      stdin: {
        contents:
          fs
            .readFileSync("game.js", "utf8")
            .replace(/requestAnimationFrame\(frame\);?\s*$/, "") +
          `
 const context=new OfflineAudioContext(2,48000*16,48000)
 let time=0
 window.AudioContext=function(){return new Proxy(context,{get(o,k){
 if(k==="currentTime")return time
 if(k==="state")return "running"
 const value=o[k]
 return typeof value==="function"?value.bind(o):value
 }})}
 audio.unlock()
 window.loaded=()=>audio.ready
 world.setLevel(2);start()
 let raised=-1
 window.capture=(n,render=true)=>{
 for(let i=0;i<3;i++){
  time=(n*3+i)/60
  if(time<2.5){
    player.x=.14;player.z=0;yaw=-.062-.064*time;pitch=-.14
  }else if(time<4.5){
    player.x=-1.26;player.z=-1.23;yaw=-.72+.045*(time-2.5);pitch=-.21
  }else if(time<7){
    player.x=7.89;player.z=-13.14;yaw=1.46+.064*(time-4.5);pitch=-.145
  }else if(time<12.5){
    if(time===7){
      player.x=.13;player.z=-10.45;yaw=.18;pitch=-.08;elapsedDay=63.95
      for(let j=0;j<211;j++)update(.05)
    }
    if(actors[0].wind>0&&raised<0)raised=time
    if(raised>=0){
      let step=time-raised
      guard=step>.42&&step<1.13;holding=step>1.15&&step<2.09
    }
  }else{
    player.x=.5;player.z=-.88;yaw=-.08-.06*(time-12.5);pitch=-.045
    elapsedDay=86+(time-12.5)*12.6
    guard=false;holding=false;if(time===12.5)document.getElementById('notice').textContent=''
  }
  update(1/60)
 }
 if(render)renderGame()
 }
 window.output=async()=>{
 const data=await context.startRendering(),buf=new Int16Array(data.length*2)
 for(let ch=0;ch<2;ch++)data.getChannelData(ch).forEach((x,i)=>buf[2*i+ch]=32767*clamp(x,-1,1))
 let a=new Uint8Array(buf.buffer),s=""
 for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192))
 return btoa(s)
 }
`,
        resolveDir: process.cwd(),
      },
      loader: { ".mp3": "base64" },
      bundle: true,
      write: false,
    }).outputFiles[0].text;
    await page.addScriptTag({ content: js });
    await page.waitForFunction(() => window.loaded());
    if (process.argv.includes("--check")) {
      await page.evaluate(() => {
        let step = 0;
        window.frames = (n) => {
          while (step <= n) {
            window.capture(step, step === n);
            step++;
          }
        };
      });
      for (const f of [0, 63, 110, 140, 167, 187, 210, 242, 286]) {
        await page.evaluate((n) => window.frames(n), f);
        await page.screenshot({ path: "views/sample" + f + ".png" });
      }
      return;
    }
    const enc = spawn(
      ff,
      [
        "-v",
        "error",
        "-y",
        "-f",
        "image2pipe",
        "-framerate",
        "20",
        "-i",
        "pipe:0",
        "-pix_fmt",
        "yuv420p",
        "-c:v",
        "libx264",
        "-crf",
        "17",
        "-preset",
        "veryfast",
        "village-frames.mp4",
      ],
      { stdio: ["pipe", "ignore", "inherit"] },
    );
    const done = new Promise((resolve) => enc.on("close", resolve));
    for (let n = 0; n < 320; n++) {
      await page.evaluate((n) => window.capture(n), n);
      enc.stdin.write(await page.screenshot());
    }
    enc.stdin.end();
    if (await done) throw Error("encode");
    const audio = Buffer.from(
      await page.evaluate(() => window.output()),
      "base64",
    );
    execFileSync(
      ff,
      [
        "-v",
        "error",
        "-y",
        "-i",
        "village-frames.mp4",
        "-f",
        "s16le",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-i",
        "pipe:0",
        "-af",
        "afade=t=out:st=15.7:d=0.3",
        "-c:v",
        "copy",
        "-c:a",
        "aac",
        "-movflags",
        "+faststart",
        "Voxgaard-villages.mp4",
      ],
      { input: audio, maxBuffer: 5000000 },
    );
  } finally {
    await browser.close();
  }
})();
