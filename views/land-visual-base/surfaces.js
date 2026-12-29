import {
  figureVertex,
  figureCommon,
  figureColor,
  figurePbr,
  figureNormal,
  figureLight,
} from "./character-surfaces";
import * as T from "three";
import { lightShader } from "./firelight";
const iron = new Set([
  0x647487, 0xaab5b8, 0x8497a8, 0xe4ece5, 0xfbffff, 0xc0dfe7, 0x65869c,
  0x93afc6, 0xe4fbff, 0x809099, 0xffc553, 0xefab38, 0xd6922b, 0xefaf45,
  0x65717a, 0xb57021, 0xffc668,
]);
const timber = new Set([
  0x563322, 0x804825, 0x64361e, 0x93532d, 0x683b21, 0x985b33, 0x94603a,
  0x835637, 0xb87945, 0x743d20, 0x693924, 0xc88842, 0x916035, 0xd9d1ba,
  0x593725, 0x4b3126, 0x836145, 0x644128, 0x65442e, 0x745039,
]);
const reeds = new Set([
  0xc28536, 0xb17331, 0x99602a, 0xd09442, 0xd29c35, 0xf9c451,
]);
const rocks = new Set([
  0x55504b, 0x616477, 0x606471, 0x777b7a, 0x52525e, 0x867e70, 0x625f57,
  0x505b68, 0x65707b, 0x788089, 0x535d65, 0x696b60, 0x4a5260, 0x697581,
  0x353e48, 0x75777a, 0x858880, 0x77766d, 0x928979, 0x4b6471,
]);
const lights = new Set([0xffa52d, 0xef5920]);
// Constant per-instance parameters avoid extra batches for each finish.
export function finishes(items, geometry, sceneObject) {
  const data = new Float32Array(3 * items.length);
  items.forEach(([x, y, z, w, h, d, c], i) => {
    data[i * 3] = iron.has(c)
      ? 1
      : timber.has(c)
        ? 2
        : reeds.has(c)
          ? 3
          : rocks.has(c)
            ? 4
            : items[i][10] === 3
              ? 10
              : 0;
    data[i * 3 + 1] = lights.has(c) ? 1 : 0;
    data[i * 3 + 2] = sceneObject ? (items[i][10] ?? 0) : -1;
  });
  geometry.setAttribute("finish", new T.InstancedBufferAttribute(data, 3));
}
// Tileable multi-octave heightfield. RG stores slopes, B stores height, A stores local occlusion.
export function surfaceTexture() {
  const N = 256,
    field = new Float32Array(N * N),
    pixels = new Uint8Array(N * N * 4);
  let seed = 233;
  for (let scale = 4; scale <= N; scale *= 2) {
    const grid = Float32Array.from(
      { length: scale * scale },
      () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 -
        0.5,
    );
    const at = (x, y) => grid[(x % scale) + (y % scale) * scale];
    for (let i = 0; i < N * N; i++) {
      let u = ((i % N) * scale) / N,
        v = (Math.floor(i / N) * scale) / N,
        x = Math.floor(u),
        y = Math.floor(v);
      u -= x;
      v -= y;
      u = u * u * (3 - 2 * u);
      v = v * v * (3 - 2 * v);
      field[i] +=
        (((1 - v) * ((1 - u) * at(x, y) + u * at(x + 1, y)) +
          v * ((1 - u) * at(x, y + 1) + u * at(x + 1, y + 1))) *
          0.72) /
        Math.pow(scale, 0.43);
    }
  }
  const at = (x, y) => field[(x & 255) + (y & 255) * N];
  for (let i = 0; i < N * N; i++) {
    const x = i % N,
      y = Math.floor(i / N),
      dx = at(x + 1, y) - at(x - 1, y),
      dy = at(x, y + 1) - at(x, y - 1);
    const curve =
      field[i] * 4 - at(x - 2, y) - at(x + 2, y) - at(x, y - 2) - at(x, y + 2);
    [0.5 - 1.9 * dx, 0.5 - 1.9 * dy, 0.5 + field[i], 1 + curve * 0.49].forEach(
      (v, k) => (pixels[4 * i + k] = Math.max(0, Math.min(255, 255 * v))),
    );
  }
  const map = new T.DataTexture(pixels, N, N);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return map;
}
export function decorate(material, uniforms, csm, hand = false) {
  if (csm) csm.setupMaterial(material);
  const setup = csm ? material.onBeforeCompile : null;
  const character = !!material.userData.character;
  const landscape = !!material.userData.terrain;
  material.customProgramCacheKey = () =>
    "island" + (csm?.cascades || 0) + hand + landscape + character;
  material.onBeforeCompile = (sh) => {
    if (setup) setup(sh);
    Object.assign(sh.uniforms, uniforms);
    const common =
      (character ? figureCommon : "") +
      `
   uniform float clockTime,daylight,quality,morning;
   uniform vec4 wind;
   uniform vec3 eye;
   varying vec3 vShade;
   uniform vec3 horizon,zenith;
   varying vec3 vPoint,vMaterial;
   varying vec2 vTiling;
  `;
    sh.vertexShader =
      common +
      (character ? "attribute vec4 shadeLo,shadeHi;\n" : "") +
      (landscape ? "attribute vec4 corners;\n" : "") +
      "attribute vec3 finish;\n" +
      sh.vertexShader.replace(
        "#include <project_vertex>",
        `
    vec4 placed=instanceMatrix*vec4(transformed,1.);
    vPoint=(modelMatrix*placed).xyz;
    vMaterial=finish;
    vec3 scaleV=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vec3 center=instanceMatrix[3].xyz;
    vec3 N=inverseTransformDirection(transformedNormal,viewMatrix);
    float top=clamp(N.y,0.,1.);
    float facing=.927+.11*top-.057*max(0.,-N.y)+.026*N.z-.024*N.x;
    float ao=1.;
    float edge=1.;
    ${
      character
        ? figureVertex
        : landscape
          ? `
    ao=mix(mix(corners.x,corners.y,uv.x),mix(corners.z,corners.w,uv.x),uv.y);
    vTiling=top>.5?vPoint.xz:(abs(N.x)>.5?vPoint.zy:vPoint.xy);
    edge=top>.5?1.:(1.-uv.y)*scaleV.y;
    `
          : `
    vec3 coord=position*scaleV+center;
    vTiling=abs(normal.y)>.51?coord.xz:(abs(normal.x)>.51?coord.zy:coord.xy);
    float sizeHint=max(scaleV.x,max(scaleV.y,scaleV.z));
    float distance2=dot(eye-center,eye-center);
    float motion=finish.z;
    float fixedObject=step(-.5,motion);
    float shift=fract(dot(floor(center*8.),vec3(.1031,.11369,.13787)));
    ao=1.-(.5-position.y)*.103*fixedObject;
    facing+=fixedObject*(shift-.5)*.057;
    edge=abs(normal.y)>.51?1.:(1.-uv.y)*scaleV.y;
    if(motion>.01){
      float phase=dot(center.xz,vec2(.37,.19));
      float gust=sin(phase-clockTime*1.39)+.46*sin(phase*1.77+center.z*.45-clockTime*2.17);
      float flutter=sin(dot(center.xz,vec2(1.5,1.21))+clockTime*3.51+.84*sin(phase*1.7+clockTime*1.1));
      vec2 breeze=wind.xy*(.03+.054*gust+.018*flutter);
      if(motion<2.5){
        float tip=motion>1.5?1.:position.y+.5;
        vec2 away=center.xz-eye.xz;
        float press=1.-smoothstep(.08,.86,dot(away,away));
        float low=1.-smoothstep(1.45,2.4,abs(eye.y-center.y));
        placed.xz+=tip*(breeze+away*low*press*.38);
        placed.y-=tip*press*low*.066;
      }else if(motion<3.5){
        placed.xz+=breeze*(.72+.034*center.y)+wind.yx*.012*sin(3.5*clockTime+shift*6.28);
        placed.y+=.014*flutter;
      }else if(motion<4.99){
        placed.xz+=breeze*(motion>=4.5 ? .35+(motion-4.5)*2.44 : .49-position.y);
      }else{
        // Banners encode their suspension height in the fractional part.
        float billow=sin(clockTime*2.3+vPoint.x*1.69+vPoint.y*.59);
        float weight=motion>5.5?clamp((6.8-vPoint.y)*.23,0.,1.):clamp(((motion-5.)*100.-vPoint.y)*.57,.0,1.);
        breeze.x=wind.x*(.053+.034*sin(vPoint.x*.7-clockTime*1.39));
        placed.z+=weight*(breeze.x*1.3+.036*billow);
      }
    }
    if(motion>=0. && (sizeHint<.5 || (motion>.01&&motion<2.5)) && finish.y==0.){
     float radius=24.+12.*quality;
     placed.xyz=mix(placed.xyz,center,smoothstep(.48*radius*radius,.96*radius*radius,distance2));
    }
    vPoint=(modelMatrix*placed).xyz;
    `
    }
    vShade=vec3(ao*facing,edge,top);
    vec4 mvPosition=modelViewMatrix*placed;
    gl_Position=projectionMatrix*mvPosition;
  `,
      );
    sh.fragmentShader =
      common +
      (hand
        ? ""
        : lightShader.replace("FIRE_COUNT", uniforms.fireSource.value.length)) +
      "uniform sampler2D grain;\n" +
      sh.fragmentShader
        .replace(
          "#include <color_fragment>",
          character
            ? figureColor
            : `
     #include <color_fragment>
     float rock=1.-step(.1,abs(vMaterial.x-4.));
     float sod=1.-step(.1,abs(vMaterial.x-5.));
     float sand=1.-step(.1,abs(vMaterial.x-6.));
     float soil=1.-step(.1,abs(vMaterial.x-7.));
     float path=1.-step(.1,abs(vMaterial.x-8.));
     float metal=1.-step(.1,abs(vMaterial.x-1.));
     float wood=1.-step(.1,abs(vMaterial.x-2.));
     float straw=1.-step(.1,abs(vMaterial.x-3.));
     vec2 tile=vTiling;
     vec2 grainUV=tile*(vec2(.82+rock*.34+sand*.93+soil*.47)+wood*vec2(1.9,-.69)+straw*vec2(-.63,1.95));
     vec4 grainA=texture2D(grain,grainUV);
     vec4 grainB=texture2D(grain,tile*.153+grainA.rg*.019);
     float strength=mix(.35,1.,step(-.5,vMaterial.z));
     float uneven=(grainA.b-.5+(grainB.b-.5)*.77)*strength;
     float scratch=smoothstep(.65,.84,texture2D(grain,tile*vec2(.08,2.6)).b);
     float rings=sin(119.*tile.x+grainB.b*27.+grainA.r*2.)*.1;
     float fleck=smoothstep(.68,.82,grainA.b+uneven*.54);
     diffuseColor.rgb*=max(.52,1.+uneven*(.72+wood*.46+straw*.43+rock*.54+soil*.5)+rings*wood-.12*metal*scratch);
     diffuseColor.rgb*=1.+(rock*.077+sand*.05+path*.083)*fleck;
     diffuseColor.rgb*=mix(vec3(1.),vec3(.83,.78,.64),smoothstep(.51,.94,grainB.b)*clamp(vMaterial.z,0.,1.));
     diffuseColor.rgb*=mix(vec3(1.),vec3(.79,.75,.62),sod*(1.-vShade.z));
     float lip=(1.-smoothstep(.0,.024,vShade.y))*(1.-smoothstep(5.,21.,length(vViewPosition)));
     diffuseColor.rgb*=vShade.x*(1.+lip*(.082+metal*.16+rock*.046));
     if(vMaterial.y>.5){
       float phase=dot(floor(vPoint.xz),vec2(2.3,1.7));
       float pulse=.24*sin(clockTime*7.+phase)+.14*sin(clockTime*13.7+phase*.53);
       totalEmissiveRadiance+=diffuseColor.rgb*(1.17+.81*(1.-daylight)+pulse);
     }
   `,
        )
        .replace(
          "#include <metalnessmap_fragment>",
          character
            ? figurePbr
            : `
     #include <metalnessmap_fragment>
     metalnessFactor=metal*(.68+.2*grainA.a);
     roughnessFactor=clamp(.89-.54*metal+uneven*.3+scratch*metal*.21-.09*wood-.08*rock+.08*soil+.04*sod,.22,1.);
   `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          character
            ? figureNormal
            : `
     #include <normal_fragment_maps>
     vec3 tangent=normalize(abs(normal.y)>.96?cross(normal,vec3(1.,0.,0.)):cross(normal,vec3(0.,1.,0.)));
     vec2 slope=(grainA.rg-.5)*(.37-.28*metal)*strength;
     if(quality>.5)normal=normalize(normal+tangent*slope.x+cross(tangent,normal)*slope.y);
   `,
        )
        .replace(
          "#include <aomap_fragment>",
          `
     #include <aomap_fragment>
     ${hand ? "" : "reflectedLight.directDiffuse+=diffuseColor.rgb*firelight(vPoint,inverseTransformDirection(normal,viewMatrix));"}
     ${character ? "" : "reflectedLight.indirectDiffuse*=mix(1.,grainA.a*(.85+.15*grainB.a),strength);"}
     // Hemispherical reflection probe, dark ground below and colored sky above.
     vec3 bounced=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
     vec3 lightProbe=mix(horizon,zenith,smoothstep(.0,.95,bounced.y));
     lightProbe=mix(vec3(.12,.085,.049)*(.26+daylight),lightProbe,smoothstep(-.35,.17,bounced.y));
     ${
       character
         ? figureLight
         : `float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),5.);
     reflectedLight.indirectSpecular+=lightProbe*(mix(.019,.45,metal)+.21*rim)*mix(vec3(1.),diffuseColor.rgb,metal);`
     }
   `,
        )
        .replace(
          "#include <fog_fragment>",
          hand
            ? ""
            : `
     #ifdef USE_FOG
     float distanceFog=max(vFogDepth-4.,0.)*fogDensity;
     float mist=1.-exp(-distanceFog*distanceFog*clamp(1.21-vPoint.y*.021,.54,1.25));
     float valley=1.-smoothstep(1.,10.,vPoint.y);
     mist+=morning*valley*.205*smoothstep(9.,58.,vFogDepth)*(1.-mist);
     vec3 haze=mix(fogColor,zenith,.18*smoothstep(5.,43.,vPoint.y));
     gl_FragColor.rgb=mix(gl_FragColor.rgb,haze,mist);
     #endif
   `,
        );
  };
  material.needsUpdate = true;
}
