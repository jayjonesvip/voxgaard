const { chromium } = require("playwright-core"),
  es = require("esbuild"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const probe = `
const pair=["Huginn","Muninn"].map(name=>scene.getObjectByName(name));
const boar=scene.getObjectByName("Gullinbursti");
const m=new T.Matrix4(),bounds=new T.Box3(),cubeBounds=new T.Box3(new T.Vector3(-.5,-.5,-.5),new T.Vector3(.5,.5,.5));
function boxes(group,cb){
  group.updateMatrixWorld(true);
  group.traverse(g=>{
    if(!g.isInstancedMesh)return;
    for(let i=0;i<g.count;i++){
      g.getMatrixAt(i,m);m.premultiply(g.matrixWorld);
      cb(bounds.copy(cubeBounds).applyMatrix4(m));
    }
  });
}
window.poseOmen=([x,z,a,b,h,clock,bx,bz,angle])=>{
  player.x=x;player.z=z;yaw=a;pitch=b;
  eye=ground(player.x,player.z)+1.65;
  timeOfDay=h;elapsedDay=(h-8)*hourSeconds;t=clock;
  const sighting=bx?{day:0,until:elapsedDay+42,x:bx,z:bz,angle}:null;
  life.restore({...life.snapshot(),raid:null,next:5000,sighting},h);
  update(0);renderGame();
  if(bx||clock===.62){
    deeds.restore({});
    const key=bx?"golden":"ravens";
    camera.rotateY(Math.PI);camera.updateMatrixWorld();witnessOmens();
    if(deeds.has(key))throw Error("unseen "+key+" "+h);
    camera.rotateY(-Math.PI);camera.updateMatrixWorld();witnessOmens();
    if(!deeds.has(key))throw Error("visible "+key+" missed "+h);
  }
  return {clear:can(x,z),err:r.getContext().getError(),positions:[...pair,boar].filter(g=>g.visible).map(g=>g.position.toArray())};
};
window.checkFlight=()=>{
  const building=[];
  for(const g of scene.children){
    if(!g.isInstancedMesh||!g.geometry.getAttribute("finish"))continue;
    boxes(g,b=>{
      if(b.max.y>2&&b.min.y<13&&b.min.x<17&&b.max.x>-12&&b.max.z>-29&&b.min.z<4)building.push(b.clone());
    });
  }
  let low=100, high=-100, gap=100,count=0,near=0;
  const hits=[];
  player.x=player.z=0;
  for(let step=0;step<=18*60;step++){
    const time=step/60;
    life.tick(0,time,11,time);
    if(pair.some(g=>!g.visible))throw Error("missing bird");
    gap=min(gap,pair[0].position.distanceTo(pair[1].position));
    for(const g of pair){
      const {x,y,z}=g.position;
      const obstacles=building.filter(b=>b.distanceToPoint(g.position)<1.45);
      if(abs(x)<2&&y<4.2)near++;
      low=min(low,y);high=max(high,y);
      boxes(g,b=>{
        count++;
        for(const o of obstacles)if(b.intersectsBox(o)&&!hits.some(h=>h.box===o))hits.push({bird:g.name,time,x,y,z,box:o});
      });
    }
  }
  player.x=-63;player.z=36;
  life.tick(0,0,12,0);
  if(pair.some(g=>g.visible))throw Error("distant ravens");
  return {low,high,gap,count,near,obstacles:building.length,hits:hits.slice(0,6)};
};
window.checkBoar=(hz)=>{
 const save=openStore(actors,can,canRestore);
 const original={...life.snapshot(),sighting:null,raid:null,next:5000};
 const check=(ok,msg)=>{if(!ok)throw Error(msg)};
 const stock=scene.children.filter(g=>["pig","sheep","hen"].includes(g.name));
 const corner=new T.Vector3();
 const [x,z]=towns[1];
 const oldRandom=Math.random;
 const reset=sighting=>life.restore({...original,sighting},8);
 let samples=0,wins=0,draws=0,travel=0,radius=0,value=1;
 const oldSeed=seed;
 try{
  Math.random=()=>{draws++;return value};
  player.x=0;player.z=0;reset(null);
  life.tick(1/hz,0,8,0);
  check(!draws&&!boar.visible,"remote roll");
  player.x=x;player.z=z+8;
  for(let i=0;i<100;i++){
    reset(null);
    value=i/100;
    life.tick(0,0,8,0);
    check(!boar.visible,"menu roll");
    life.tick(1/hz,.05,8,.05);
    if(boar.visible)wins++;
    check(boar.visible===(i<10),"threshold "+i);
    const s=life.snapshot().sighting;
    player.x=0;
    life.tick(1/hz,.10,8,.10);
    check(!boar.visible,"boar visible from other village");
    player.x=x;
    reset(s);
    life.tick(1/hz,.15,8,.15);
    check(boar.visible===(i<10)&&draws===i+1,"return or restore rerolled");
  }
  value=.005;
  life.tick(1/hz,199.99,23.999,199.99);
  check(!boar.visible && draws===100,"a second chance before midnight");
  life.tick(1/hz,200,0,200);
  check(boar.visible&&draws===101,"midnight");
  value=1;
  const last=new T.Vector3();
  for(let i=0;i<45*hz;i++){
    const s=i/hz;
    t=elapsedDay=200+s;
    if(s>10){
      player.x=x+sin(s*1.25)*1.25;
      player.z=z+cos(s*.47)*7;
    }
    life.tick(1/hz,elapsedDay,s/hourSeconds,t);
    check(boar.visible,"disappeared at "+s);
    const pos=boar.position;
    if(i)travel+=pos.distanceTo(last);
    last.copy(pos);
    if(i===hz*7){
      const state=snapshot(),mem=state.village.sighting;
      check(!!save.parse(JSON.stringify(state)),"invalid mid-sighting save");
      reset(null);
      check(!boar.visible,"new game retained visitor");
      reset(mem);
      life.tick(0,elapsedDay,s/hourSeconds,t);
      check(boar.visible&&boar.position.x===mem.x&&boar.position.z===mem.z&&life.snapshot().sighting.until===245,"lost progress");
      delete state.village.sighting;
      check(!!save.parse(JSON.stringify(state)),"older backup rejected");
      for(const bad of [{until:300},{x:null},{day:2},{angle:"0"},{z:20-1}]){
        state.village.sighting={...mem,...bad};
        check(!save.parse(JSON.stringify(state)),"accepted bad sighting "+JSON.stringify(bad));
      }
    }
    if(i%(hz/10))continue;
    let r=0;
    boxes(boar,()=>{
      for(let k=0;k<8;k++){
        corner.set(k&1?.5:-.5,k&2?.5:-.5,k&4?.5:-.5).applyMatrix4(m);
        r=max(r,hypot(corner.x-pos.x,corner.z-pos.z));
      }
    });
    samples++;radius=max(radius,r);
    check(can(pos.x,pos.z,r)&&r<=1.35,"boar intersects scenery "+[i,r,pos.x,pos.z]);
    check(hypot(pos.x-x,pos.z-z)<=11.5,"left village");
    for(const g of stock) if(g.visible)
      check(hypot(pos.x-g.position.x,pos.z-g.position.z)>r+.35,"herd overlap");
  }
  life.tick(1/hz,245,3.6,245);
  check(!boar.visible&&travel>8&&draws===101,"expiry, travel or count "+[travel,draws]);
  check(oldSeed===seed,"changed gameplay RNG");
  return {hz,wins,draws,samples,travel,radius};
 }finally{
  Math.random=oldRandom;reset(null);
 }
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

    fs.mkdirSync("views", { recursive: true });
    for (const [name, ...shot] of [
      ["arrival", 0, 0, 0, -0.085, 8, 0],
      ["ravens", 0, -3.5, 0, 0.33, 9.4, 0.62],
      ["boar", -61.25, 35.5, -0.68, -0.268, 16.4, 5, -64, 32.5, 0.04],
      ["night", -64.85, 35.88, 0.59, -0.26, 21, 5, -62.6, 32.65, -0.16],
    ]) {
      const result = await p.evaluate((v) => window.poseOmen(v), shot);
      assert.deepEqual(
        [result.clear, result.err, result.positions.length],
        [true, 0, shot.length > 6 ? 1 : 2],
      );
      await p.screenshot({ path: "views/omen-" + name + ".png" });
    }
    const flight = await p.evaluate(() => window.checkFlight());
    console.log(flight);
    assert.deepEqual(flight.hits, []);
    assert(
      flight.count > 100000 &&
        flight.obstacles > 1000 &&
        flight.gap > 2.5 &&
        flight.low > 3 &&
        flight.near > 120 &&
        flight.high > 8,
    );
    for (const hz of [20, 60])
      console.log(await p.evaluate((v) => window.checkBoar(v), hz));
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
