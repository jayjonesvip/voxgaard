// Record gameplay with the original game audio and fixed simulation steps.
const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  es = require("esbuild"),
  { spawn, execFileSync } = require("node:child_process");
const ff = process.env.FFMPEG || "ffmpeg";
const warbandDemo = process.argv.includes("--warband"),
  hornDemo = process.argv.includes("--horns"),
  omensDemo = process.argv.includes("--omens"),
  loreDemo = process.argv.includes("--lore"),
  hearthsDemo = process.argv.includes("--hearths"),
  steering = process.argv.includes("--steering"),
  cargo = process.argv.includes("--crates"),
  landscape = process.argv.includes("--world"),
  fire = process.argv.includes("--fire"),
  peak = process.argv.includes("--peak"),
  fjord = process.argv.includes("--fjord"),
  duration = warbandDemo
    ? 20
    : hornDemo
      ? 11
      : omensDemo
        ? 14
        : loreDemo
          ? 16
          : hearthsDemo
            ? 13
            : steering
              ? 5
              : cargo
                ? 5
                : landscape
                  ? 18
                  : fire
                    ? 14
                    : peak
                      ? 18
                      : fjord
                        ? 12
                        : 6,
  fps =
    warbandDemo ||
    hornDemo ||
    omensDemo ||
    loreDemo ||
    hearthsDemo ||
    steering ||
    cargo ||
    landscape ||
    fire ||
    peak ||
    fjord
      ? 30
      : 60;
const silentVideo = warbandDemo
  ? "node_modules/warband-frames.mp4"
  : hornDemo
    ? "node_modules/horn-frames.mp4"
    : omensDemo
      ? "node_modules/omens-frames.mp4"
      : loreDemo
        ? "node_modules/lore-frames.mp4"
        : hearthsDemo
          ? "node_modules/hearths-frames.mp4"
          : steering
            ? "node_modules/steering-frames.mp4"
            : cargo
              ? "node_modules/crates-frames.mp4"
              : landscape
                ? "node_modules/landscape-frames.mp4"
                : fire
                  ? "node_modules/fire-frames.mp4"
                  : peak
                    ? "node_modules/peak-frames.mp4"
                    : fjord
                      ? "node_modules/fjord-frames.mp4"
                      : "fight-view.mp4";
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
 const context=new OfflineAudioContext(2,48000*${duration},48000)
 let time=0
 window.AudioContext=function(){return new Proxy(context,{get(o,k){
 if(k==="currentTime")return time
 if(k==="state")return "running"
 const value=o[k]
 return typeof value==="function"?value.bind(o):value
 }})}
 audio.unlock()
 window.loaded=()=>audio.ready
 const crossing=${fjord},summitDemo=${peak};
 player.z=crossing?-47.6:-26.75;start();let raised=-1
 if(crossing){
   pitch=-.165;eye=ground(0,player.z)+1.65;elapsedDay=26;nextPatrolCheck=Infinity;
   life.restore({...life.snapshot(),raid:null,next:5000},10.6);
 }
 if(summitDemo){
   player.z=-31.2;pitch=-.12;nextPatrolCheck=Infinity;
   life.restore({...life.snapshot(),raid:null,next:5000},8);
 }
 const fireWalk=${fire};
 if(fireWalk){
   player.x=-1.56;player.z=-.15;elapsedDay=127;nextPatrolCheck=Infinity;
   life.restore({...life.snapshot(),raid:null,next:5000},20.7);
 }
 const scenicDemo=${landscape};
 // Six cuts from the live scene. Time advances normally within each take.
 const shots=[
    [6,-14,6.44,1.04,1.46,.06,.082],
    [2,-10,8.81,1.64,1.19,-.19,-.034],
    [-36,-20,10.62,2.27,2.68,-.33,-.145],
    [0,-60,13.45,-1.08,-.62,-.137,.179],
    [0,-61,17.66,-1.58,-1.19,.041,.165],
    [7,-14,19.48,1.22,1.54,.09,.32],
 ];
 window.capture=n=>{
   if(${warbandDemo}){
     time=n/30;
     const a=patrol[0],b=patrol[1];
     const place=(v,x,z,turn)=>Object.assign(v,{x,z,y:ground(x,z),facing:turn,navigation:null,plan:null,awake:false,duty:null,idleTime:0});
     const cut=(x,z,angle,tilt,h)=>{
       player.x=x;player.z=z;yaw=angle;pitch=tilt;eye=ground(x,z)+1.65;
       timeOfDay=h;elapsedDay=(h-8)*10;nextPatrolCheck=Infinity;
       life.restore({...life.snapshot(),raid:null,next:5000},h);
       $("notice").textContent="";noticeTime=0;
     };
     if(!n){
       cut(0,-26,0,-.19,11.2);
       $("hud").hidden=true;rig.root.visible=false;
       spawn(3,-40.16,.97,-1,rankAt(2),b);
       place(a,0,-51,0);
       t=1.85;
     }
     if(n===84||n===174||n===261){
       const wide=n===84||n===261,dx=n===84?1.01:wide?1.21:.85,z=wide?-33.78:-33.58;
       cut(-1,-22,0,-.19,n===84?18.2:n===174?20.25:21.34);
       place(a,2.23-dx,z,pi/2);place(b,2.23+dx,z,-pi/2);
       a.group.rotation.y=pi/2;b.group.rotation.y=-pi/2;
     }
     if(n===345){
       cut(8.2,-13.57,1.26,.08,14.4);
       place(a,0,-34,0);place(b,-24,-27,0);
       $("hud").hidden=false;rig.root.visible=true;
       if(!life.launch()||!life.raid.sea)throw Error("Missing longship");
       life.raid.elapsed=4;
     }
     if(n>=345&&n<480){
       yaw=1.33-.124*sw(n,345,399)+.19*sw(n,421,474);
       pitch=.087-.218*sw(n,401,474);
     }
     if(n===480){
       for(const v of [a,b]){
         v.boarding=v.raiding=false;
         place(v,v.post.x,v.post.z,0);
       }
       cut(-1.21,-14.67,-1.49,-.176,9.2);
       trust=81;hud();
       const host=actors.find(a=>a.elder&&a.town===0);
       Object.assign(host,{x:-3.53,z:-14.86,y:0,heading:pi*.5});
       host.group.rotation.y=pi/2;
     }
     if(n<527){
       update(1/60);update(1/60);
       const focus=(x,h,z,tx,y,tz)=>{
         camera.position.set(x,h,z);camera.lookAt(tx,y,tz);camera.updateMatrixWorld();
       };
       if(n<84)focus(4.14+.32*sw(n,0,83),4.81,-42.35,2.88,2.86-.92*sw(n,22,51),-39.97+2.35*sw(n,22,51));
       else if(n<174)focus(1.7-.88*sw(n,84,174),1.28,-29.74,2.23,1,-33.66);
       else if(n<261)focus(2.67-.83*sw(n,174,261),2.11,-30.79,2.28,.81,-33.8);
       else if(n<345)focus(1.35-1.14*sw(n,261,345),1.39,-29.44,2.24,1,-33.91);
       renderGame();
       if(n%30===0)return [n,a.duty,b.duty,a.boarding,near?.id];
     }
     if(n===527){if(!near?.elder)throw Error("Missing elder");interact()}
     return;
   }
   if(${hornDemo}){
     time=n/30;
     const host=actors.find(a=>a.friend&&a.id===0),hunter=patrol[0];
     const cut=(x,z,a,b,h)=>{
       player.x=x;player.z=z;yaw=a;pitch=b;eye=ground(x,z)+1.65;
       elapsedDay=(h-8)*10;nextPatrolCheck=Infinity;
       life.restore({...life.snapshot(),raid:null,next:5000},h);
       if(!can(x,z))throw Error("Blocked horn camera");
     };
     if(!n){
       cut(0,-6.81,0,-.085,15.9);
       t=3;hp=45;tonic=2;hud();
     }
     if(n===11)use(2);
     if(n===75){
       if(hp!==100||tonic!==1)throw Error("Failed tonic");
       cut(-5.13,-18.05,-1.06,-.275,20.67);
       Object.assign(host,{x:-7.64,z:-19.15,y:0,heading:Math.PI/2});
       t=8.59;
     }
     if(n>=75&&n<195)yaw=-1.04-.16*sw(n,75,191);
     if(n===195||n===260){
       const jarl=n===260;
       cut(0,jarl?-6.15:-16.12,0,-.19,jarl?16.13:10.85);
       level=jarl?4:2;xp=xpFloor(level);hp=maxHealth(level);hud();
       spawn(0,player.z-4.54,.94,-1,rankAt(jarl?5:2),hunter);
       guard=false;raise=0;
     }
     if(n>=195){
       const frame=n<260?n-195:n-260;
       guard=frame>=40&&frame<54;
     }
     update(1/60);update(1/60);renderGame();
     if(n===141&&!host.horn.visible)throw Error("Missing toast");
     if(n>=195&&hp!==maxHealth(level))throw Error("Missed block "+n);
     if(n>=195&&abs(hunter.x)>.68)throw Error("Missed framing "+n);
     return;
   }
   if(${omensDemo}){
     time=n/30;
     const huginn=scene.getObjectByName("Huginn");
     const muninn=scene.getObjectByName("Muninn");
     const boar=scene.getObjectByName("Gullinbursti");
     if(!n){
       for(const a of patrol)if(towns.some(([x,z])=>dist(x,z,a.x,a.z)<11)){
         a.life=0;a.fall=7;a.group.visible=false;a.returnAt=5000;
       }
       t=323.14;nextPatrolCheck=Infinity;elapsedDay=9.6;
       life.restore({...life.snapshot(),raid:null,next:5000,sighting:null},8.96);
     }
     if(n<105){
       player.x=0;player.z=-.5;
       yaw=-.052+.13*sw(n,0,84);
       pitch=.074+.55*sw(n,6,91);
     }else if(n<204){
       if(n===105)t=330.23;
       player.x=5.4;player.z=-12.85;
     }else if(n<329){
       // The same movement as a successful daily roll, with a staged starting angle.
       player.x=-61.17;player.z=36.56+3.27*sw(n,243,356);
       if(n===204){
         elapsedDay=81.2;
         life.restore({...life.snapshot(),sighting:{day:0,until:elapsedDay+45,x:-64,z:32.35,angle:.24}},16.12);
       }
     }else{
       if(n===329){
         elapsedDay=125;
         life.restore({...life.snapshot(),sighting:{day:0,until:elapsedDay+2.92,x:-62.13,z:32.91,angle:.13}},20.5);
       }
       player.x=-65.27;player.z=36.86;
     }
     if(!can(player.x,player.z))throw Error("Camera blocked at "+n);
     eye=ground(player.x,player.z)+1.65;
     if([105,204,329].includes(n))update(0);
     if(n>=105){
       const look=n<204?huginn.position.clone().lerp(muninn.position,.31):boar.position;
       const x=look.x-player.x,z=look.z-player.z;
       const a=Math.atan2(x,-z)+(n<204?.075:n<329?.115:.17);
       yaw+=Math.atan2(sin(a-yaw),cos(a-yaw))*([105,204,329].includes(n)?1:.28);
       pitch=Math.atan2(look.y-eye+(n<204?-.37:.92),hypot(x,z));
     }
     update(1/60);update(1/60);renderGame();
     return;
   }
   if(${loreDemo}){
     time=n/30;
     const pig=scene.children.filter(g=>g.name==="pig")[2];
     if(!n){
       // Quiet village after the sentries have been defeated.
       for (const a of patrol) if(towns.some(([x,z])=>dist(x,z,a.x,a.z)<11)){
         a.life=0;a.fall=7;a.group.visible=false;a.returnAt=5000;
       }
       t=.35;nextPatrolCheck=Infinity;
       life.restore({...life.snapshot(),raid:null,next:5000},15.7);
     }
     if(n>=199 && n<312){
       if(n===199){
         if(carving!==lore.sites[1])throw Error("Missed carving");
         interact();
       }
       return;
     }
     if(n===312)close();
     const id=n<312?1:n<368?2:n<424?3:0;
     const [x,z]=towns[id];
     if(n<102){
       const f=sw(n,-10,110);
       player.x=x+.14+.61*f;player.z=z-2.98-1.48*f;
       const px=n?pig.position.x:x+3.08,pz=n?pig.position.z:z-6.53;
       const dir=Math.atan2(px-player.x,player.z-pz)+.112;
       yaw=n?yaw*.88+dir*.12:dir;
       pitch=-.253-.142*f;
     }else if(n<145){
       const f=sw(n,99,149);
       player.x=x-3.39;player.z=z+4.68;
       yaw=-.209;pitch=.452+.186*f;
     }else{
       const cut=[424,145,312,368][id];
       const f=sw(n,cut-8,cut+62);
       player.x=x+1.31-.61*f;player.z=z-7.47-.81*f;
       yaw=-1.486-.193*f;pitch=-.094+.05*f;
     }
     if(!can(player.x,player.z)) throw Error("Camera blocked at "+n);
     eye=ground(player.x,player.z)+1.65;elapsedDay=[28, n>=102&&n<145?28:78,54,34][id]+time;
     update(1/60);update(1/60);renderGame();
     if(n<102&&n%30===0)return [n,pig.position.x,pig.position.z];
     return;
   }
   if(${hearthsDemo}){
     time=n/30;
     const v=patrol[0],worker=actors.find(a=>a.friend && a.id===0);
     const cut=h=>{
       elapsedDay=(h-8)*10;nextPatrolCheck=Infinity;
       life.restore({...life.snapshot(),raid:null,next:5000},h);
     };
     if(n<66){
       if(!n)cut(8.51);
       const f=sw(n,-12,76);
       player.x=-3.54-f*.79;player.z=1.37-.14*f;
       yaw=-.279+.276*f;pitch=-.25-.032*f;
     }else if(n<132){
       if(n===66)cut(8.83);
       const f=sw(n,56,142);
       player.x=-1.79-.52*f;player.z=-5.44+.67*f;
       yaw=-.928+.288*f;pitch=-.231+.052*f;
     }else if(n<228){
       if(n===132){
         cut(13.74);
         player.x=-1.25;player.z=1.24;
         Object.assign(v,{x:.49,z:-12.56,y:0,awake:true,navigation:null});
         Object.assign(worker,{x:-.14,z:-5.87,y:0,heading:-1.17,navigation:null});
       }
       const f=sw(n,147,227);
       yaw=.125-.52*f;pitch=-.092-.025*f;
     }else if(n<315){
       if(n===228){
         Object.assign(v,{x:.2,z:-34,awake:false,navigation:null});
         cut(18.47);
       }
       const f=sw(n,219,323);
       player.x=-5.57-f*.98;player.z=-18.01-f*.71;
       yaw=-.142+.28*f;pitch=-.115-.21*f;
     }else{
       if(n===315)cut(18.79);
       const f=sw(n,301,406);
       player.x=-6.96;player.z=-21.22-1.02*f;
       yaw=-.63+.289*f;pitch=-.35+.233*f;
     }
     eye=ground(player.x,player.z)+1.65;
     if(!can(player.x,player.z))throw Error("Invalid camera "+n);
     update(1/60);update(1/60);renderGame();
     if(n===186&&!worker.fleeing)throw Error("Missed flight");
     if(n>=132&&n<228&&n%16===0)return [n,worker.activity,worker.x,worker.z,v.x,v.z];
     return;
   }
   if(${steering}){
     time=n/30;
     const a=patrol[0];
     if(!n){
       player.x=2.48;player.z=-12.4;
       eye=ground(player.x,player.z)+1.65;
       a.x=2.48;a.z=-21.9;a.y=ground(a.x,a.z);
       elapsedDay=66;nextPatrolCheck=Infinity;
       life.restore({...life.snapshot(),raid:null,next:5000},14.6);
     }
     yaw=-.086;pitch=-.067-.09*sw(time,1.3,3.58);
     guard=time>3.72;
     update(1/60);update(1/60);renderGame();
     if(n===149){
       if(hp!==100||a.z< -15.4||a.recovery+a.wait<=0)throw Error("Viking missed approach "+a.z);
       return {x:a.x,z:a.z,hp};
     }
     return;
   }
   if(${cargo}){
     time=n/30;
     if(!n){
       player.x=-9.7;player.z=-1.75;eye=ground(player.x,player.z)+1.65;
       elapsedDay=41;nextPatrolCheck=Infinity;
       life.restore({...life.snapshot(),raid:null,next:5000},12.1);
     }
     const turn=sw(n,35,55),back=sw(n,73,95);
     yaw=-.17+.315*turn-.27*back;
     pitch=-.345-.23*sw(n,0,17)+.134*turn;
     if(n===21||n===60||n===99)strike();
     update(1/60);update(1/60);renderGame();
     if(n===149){
       if(brokenCrates!==7)throw Error("Crates left in the yard "+brokenCrates);
       return {iron,bread,tonic};
     }
     return;
   }
   if(scenicDemo){
     time=n/30;
     const [x,z,h,a,b,p,q]=shots[Math.floor(n/90)];
     if(n%90===0){
       if(!can(x,z))throw Error("Blocked view");
       player.x=x;player.z=z;eye=ground(x,z)+1.65;
       elapsedDay=(h-8)*10;nextPatrolCheck=Infinity;
       life.restore({...life.snapshot(),raid:null,next:5000},h);
     }
     const f=sw(n%90,-9,98);
     yaw=a+(b-a)*f;pitch=p+(q-p)*f;
     update(1/60);update(1/60);renderGame();
     if(hp!==100)throw Error("Encounter during preview frame "+n);
     return;
   }
   if(fireWalk){
     time=n/30;
     keys.w=0;
     if(n<174){
       keys.w=+(time>=.36 && time<3.7);
       const turn=sw(time,3.7,4.57);
       yaw=-.70*turn;
       pitch=-.09+.239*turn;
     }else if(n<264){
       if(n===174){player.x=-4.67;player.z=-20.24;eye=1.65;}
       yaw=-.92+.29*sw(time,5.8,8.77);pitch=-.46-.096*sw(time,6,8.8);
     }else{
       if(n===264){player.x=.83;player.z=-83.46;eye=ground(player.x,player.z)+1.65;}
       keys.w=+(n<364);
       yaw=.789*sw(time,12.14,13.15);
       pitch=.298-.024*sw(time,12.14,13.15);
     }
     update(1/60);update(1/60);renderGame();
     if(n===173&&player.z>-15)throw Error("Lantern approach "+player.z);
     if(n===419&&(player.z>-98||hp!==100))throw Error("Climb "+player.z);
     return;
   }
   if(summitDemo){
     time=n/30;
     // Cut from the encounter to two close-ups, then walk up from the span.
     if(time<3.6){
       holding=time>=1.95&&time<2.74;
     }else if(time<8){
       const rat=time<5.8, a=pests.animals[rat?0:14];
       if(n===108||n===174){
         if(n===108&&(hp!==87||kills!==1))throw Error("Expected axe hit and counter");
         player.x=a.x-.72; player.z=a.z+1.91;
         eye=ground(player.x,player.z)+1.65;
         yaw=.36; pitch=-.585;
         if(!rat)elapsedDay=37;
         noticeTime=rewardTime=0;$("notice").textContent="";$("reward").hidden=true;
       }
       if(!a.returnAt){
          yaw+=.21*(Math.atan2(a.x-player.x,player.z-a.z)-yaw);
          pitch+=.28*(-Math.atan2(1.4,dist(player.x,player.z,a.x,a.z))-pitch);
       }
       if(n===134||n===204)strike();
     }else{
       if(n===240){
         if(trust!==60)throw Error("Pest rewards "+trust);
         player.x=0;player.z=-71;eye=ground(0,-71)+1.65;
         yaw=0;elapsedDay=82;
       }
       keys.w=+(time<17.18);
       pitch=-.096+.46*sw(time,8.1,10.42)-.34*sw(time,14.2,16.23);
       yaw=-.21*sw(time,16.32,17.95);
       if(n===539 && (player.z>-111||hp!==87))throw Error("Village walk "+player.z);
     }
     update(1/60);update(1/60);renderGame();return;
   }
   if(crossing){
     time=n/30;
     const glance=sw(time,3.9,5.35)*(1-sw(time,6.5,7.95));
     yaw=-.99*glance;
     pitch=-.165-.08*glance-.16*sw(time,5.35,5.98)*(1-sw(time,6.1,6.78));
     keys.w=+(time>.45&&time<3.8 || time>=8&&time<11.65);
     update(1/60);update(1/60);renderGame();
     if(n===359 && (player.z>-79||hp!==100))throw Error("Crossing failed at "+player.z);
     return;
   }
   time=n/60
  // A single cut out of reach, then guard and counter with both directions.
  if(n===18)strike()
  if(actors[0].wind>0&&raised<0)raised=time
  if(raised>=0){
   let elapsed=time-raised
   guard=elapsed>.52&&elapsed<1.1;holding=elapsed>1.2&&elapsed<2.13
  }
  update(1/60)
  renderGame()
  if(n===359 && (kills!==1 || hp!==100 || swordSide!==-1))throw Error("Counter demonstration failed")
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
    if (process.argv.includes("--stills") && warbandDemo) {
      const shots = [15, 45, 123, 210, 310, 405, 462, 511, 527];
      for (const n of shots) {
        const state = await page.evaluate((end) => {
          let stats = [];
          for (let k = (window.lastFrame ?? -1) + 1; k <= end; k++) {
            const v = window.capture(k);
            if (v) stats.push(v);
            window.lastFrame = k;
          }
          return stats;
        }, n);
        console.log(state);
        await page.screenshot({ path: "views/watch-" + n + ".png" });
      }
      return;
    }
    if (process.argv.includes("--check")) {
      await page.evaluate((count) => {
        for (let i = 0; i < count; i++) window.capture(i);
      }, fps * duration);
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
        String(fps),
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
        silentVideo,
      ],
      { stdio: ["pipe", "ignore", "inherit"] },
    );
    const done = new Promise((resolve) => enc.on("close", resolve));
    for (let n = 0; n < duration * fps; n++) {
      const result = await page.evaluate((n) => window.capture(n), n);
      if (result) console.log(result);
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
        silentVideo,
        "-f",
        "s16le",
        "-ar",
        "48000",
        "-ac",
        "2",
        "-i",
        "pipe:0",
        "-af",
        (warbandDemo ||
        hornDemo ||
        omensDemo ||
        loreDemo ||
        hearthsDemo ||
        peak ||
        fire ||
        landscape ||
        cargo ||
        steering
          ? "volume=3,"
          : "") +
          "afade=t=out:st=" +
          (duration - 0.3) +
          ":d=0.3",
        "-c:v",
        "copy",
        "-c:a",
        "aac",
        "-movflags",
        "+faststart",
        warbandDemo
          ? "Voxgaard-Warband.mp4"
          : hornDemo
            ? "Voxgaard-Horns.mp4"
            : omensDemo
              ? "Voxgaard-Omens.mp4"
              : loreDemo
                ? "Voxgaard-Lore.mp4"
                : hearthsDemo
                  ? "Voxgaard-Hearths.mp4"
                  : steering
                    ? "Voxgaard-steering.mp4"
                    : cargo
                      ? "Voxgaard-crates.mp4"
                      : landscape
                        ? "Voxgaard-world.mp4"
                        : fire
                          ? "Voxgaard-firelight.mp4"
                          : peak
                            ? "Voxgaard-peak.mp4"
                            : fjord
                              ? "Voxgaard-fjord.mp4"
                              : "Voxgaard-combat.mp4",
      ],
      { input: audio, maxBuffer: 5000000 },
    );
  } finally {
    await browser.close();
  }
})();
