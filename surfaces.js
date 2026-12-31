import {
  figureVertex,
  figureCommon,
  figureColor,
  figurePbr,
  figureNormal,
  figureLight,
} from "./character-surfaces";
import * as T from "three";
import { islandGrain, bakeJoints } from "./island-grain";
import { lightShader } from "./firelight";
const iron = new Set([
  0x647487, 0xaab5b8, 0x8497a8, 0xe4ece5, 0xfbffff, 0xc0dfe7, 0x65869c,
  0x93afc6, 0xe4fbff, 0x809099, 0xffc553, 0xefab38, 0xd6922b, 0xefaf45,
  0x65717a, 0xb57021, 0xffc668,
]);
const timber = new Set([
  0x6b3e27,0x583427,0x96613b,0x7e4a2e,0x835139,0x996340,
  0x855139, 0x744228, 0x7c492f, 0x925737, 0x975d33, 0xa96c40, 0xb77b46,
  0x895333, 0xba8050, 0xab7145, 0x683b21, 0x593b26, 0xa56e42, 0x9a5a31,
  0x482f20, 0xd49b62, 0x563322, 0x804825, 0x64361e, 0x93532d, 0x683b21,
  0x985b33, 0x94603a, 0x835637, 0xb87945, 0x743d20, 0x693924, 0xc88842,
  0x916035, 0xd9d1ba, 0x593725, 0x4b3126, 0x836145, 0x644128, 0x65442e,
  0x745039,
]);
const reeds = new Set([
  0xc28536, 0xb17331, 0x99602a, 0xd09442, 0xd29c35, 0xf9c451,
]);
const rocks = new Set([
  0x414953,0x757881,0x666870,0x838181,0x696e76,0x525b62,0x63646b,0x505762,
  0x464c52, 0x6d7881, 0x858677, 0x575e65, 0x464953, 0x555453, 0x55504b,
  0x616477, 0x606471, 0x777b7a, 0x52525e, 0x867e70, 0x625f57, 0x505b68,
  0x65707b, 0x788089, 0x535d65, 0x696b60, 0x4a5260, 0x697581, 0x353e48,
  0x75777a, 0x858880, 0x77766d, 0x928979, 0x4b6471,
]);
const roofGrass = new Set([0x475232, 0x565b37, 0x626f3e, 0x737c41]);
const frost = new Set([
  0xe4eef0, 0xc9dbe5, 0xf8f9ee, 0xdeeaf3, 0xcddeeb, 0xe4f2fa,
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
    const motion = items[i][10] ?? 0;
    if (frost.has(c)) data[i * 3] = 9;
    else if (c === 0xd9d1ba) data[i * 3] = 12;
    else if (
      (c === 0x593725 || c === 0x4b3126) &&
      h > 2 &&
      w >= 0.4 &&
      d >= 0.4
    )
      data[i * 3] = 11;
    else if (c === 0x235148 || c === 0x306052 || motion === 3) data[i * 3] = 10;
    else if (roofGrass.has(c)) data[i * 3] = 5;
    else if (motion > 0 && motion < 2.5 && !reeds.has(c)) data[i * 3] = 13;
    else if (
      c === 0xb27b42 ||
      c === 0x84522c ||
      c === 0x97643a ||
      c === 0xefd08b
    )
      data[i * 3] = 14;
    else if (motion >= 5 || c === 0xffe6b9 || c === 0xb72924) data[i * 3] = 15;
    data[i * 3 + 1] = lights.has(c) ? 1 : 0;
    data[i * 3 + 2] = sceneObject ? (items[i][10] ?? 0) : -1;
  });
  if (sceneObject) bakeJoints(items, data);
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
    if (!character) sh.uniforms.islandPattern = islandGrain();
    const common =
      (character ? figureCommon : "varying vec4 vFace; varying vec4 vAxis;\n") +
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
    float facing=.91+.125*top-.118*max(0.,-N.y)+.034*N.z-.037*N.x;
    float ao=1.;
    float edge=1.;
    ${
      character
        ? figureVertex
        : landscape
          ? `
    ao=mix(mix(corners.x,corners.y,uv.x),mix(corners.z,corners.w,uv.x),uv.y);
    vTiling=top>.5?vPoint.xz:(abs(N.x)>.5?vPoint.zy:vPoint.xy);
    vFace=vec4(0.,0.,1.,1.);
    vAxis=vec4(mat3(viewMatrix)*(abs(N.x)>.5?vec3(0.,0.,1.):vec3(1.,0.,0.)),N.z-N.x-N.y);
    edge=top>.5?1.:(1.-uv.y)*scaleV.y;
    `
          : `
    vec3 coord=position*scaleV+center;
    vTiling=abs(normal.y)>.51?coord.xz:(abs(normal.x)>.51?coord.zy:coord.xy);
    vec2 span=abs(normal.y)>.51?scaleV.xz:(abs(normal.x)>.51?scaleV.zy:scaleV.xy);
    vec2 panel=abs(normal.y)>.51?position.xz:(abs(normal.x)>.51?position.zy:position.xy);
    vFace=vec4(panel*span,span);
    vec3 across=abs(normal.x)>.51?instanceMatrix[2].xyz:instanceMatrix[0].xyz;
    vAxis=vec4(normalize(mat3(modelViewMatrix)*across),normal.z-normal.x-normal.y);
    float sizeHint=max(scaleV.x,max(scaleV.y,scaleV.z));
    float distance2=dot(eye-center,eye-center);
    float motion=finish.z;
    float fixedObject=step(-.5,motion);
    float shift=fract(dot(floor(center*8.),vec3(.1031,.11369,.13787)));
    ao=1.-(.5-position.y)*.103*fixedObject;
    if(finish.y<0.){
      int corner=int(dot(position+vec3(.5),vec3(1.,2.,4.))+.5);
      ao*=1.-.071*float((int(-finish.y)>>(2*corner))&3);
    }
    facing+=fixedObject*(shift-.5)*.057;
    if(finish.x==2.||finish.x==11.||finish.x==12.){
      // End grain is selected by the longest physical axis of each timber.
      if(dot(abs(normal),scaleV)>max(span.x,span.y)*1.12)vMaterial.x=16.;
      vTiling=panel*span+vec2(shift,fract(shift*7.3))*4.;
      ao*=.91+.09*top+.12*(position.y+.5);
    }
    if(finish.x==10.||finish.x==13.){
      ao*=.61+.58*(position.y+.5);
      facing+=.09*top;
    }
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
    if(motion>=0. && (sizeHint<.5 || (motion>.01&&motion<2.5)) && finish.y<=0.){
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
      (character ? "" : "uniform highp sampler2DArray islandPattern;\n") +
      "uniform sampler2D grain;\n" +
      sh.fragmentShader
        .replace(
          "#include <color_fragment>",
          character
            ? figureColor
            : `
     #include <color_fragment>
     float id=vMaterial.x;
     float rock=float(id==4.);
     float sod=float(id==5.);
     float metal=float(id==1.);
     float timber=float(id==2.||id==16.);
     float foliage=float(id==10.||id==13.);
     float nearV=1.-smoothstep(6.+quality*2.,21.+quality*7.+rock*15.,length(vViewPosition));
     vec2 tile=vTiling;
     vec2 faceMargin=vFace.zw*.5-abs(vFace.xy);
     vec2 bevel=1.-smoothstep(vec2(.002),vec2(.023),faceMargin);
     float lip=max(bevel.x,bevel.y);
     float strength=mix(.45,1.,step(-.5,vMaterial.z));
     vec4 grainA=texture2D(grain,tile*.82);
     vec4 grainB=texture2D(grain,tile*.165+grainA.rg*.011);
     float uneven=(grainA.b-.5+(grainB.b-.5)*.77)*strength;
     float relief=0.;
     float wet=1.-smoothstep(-1.28,-.92,vPoint.y+.09*uneven);
     float gloss=0.;
     vec2 bump=(grainA.rg-.5)*(.225-.145*metal)*strength;
     float tone=1.+uneven*(.32+rock*.38)+.095*lip*nearV;
     // Broad changes in hue bind adjacent blocks into patches. Keep
     // undersides cool and add brush-gold to the sun-facing foliage.
     if(id==5.||id==10.||id==13.){
       float patchLight=smoothstep(.32,.7,grainB.b*.78+.22*grainA.b);
       vec3 honey=mix(vec3(.82,.96,1.09),vec3(1.19,1.06,.87),patchLight);
       diffuseColor.rgb*=mix(honey,vec3(1.13,1.085,.91),vShade.z*.41);
     }
     if(id>=2.&&nearV>.001){
      bool flip=vFace.z>vFace.w;
      vec2 along=flip?tile.yx:tile;
      float layer=6.;
      vec2 uvP=tile*.62;
      if(id==2.){layer=0.;uvP=along*vec2(.98,.42);}
      else if(id==11.){layer=1.;uvP=tile*vec2(1.25,.55);}
      else if(id==12.){layer=2.;uvP=tile*vec2(1.15,.94);}
      else if(id==3.||id==14.){layer=3.;uvP=along*vec2(1.26,.76);}
      else if(id==4.){layer=4.;uvP=tile*vec2(.31,.43)+grainB.rg*.028;}
      else if(id==5.||id==13.){layer=5.;uvP=tile*.57+grainB.rg*.027;}
      else if(id==10.){layer=7.;uvP=tile*.48;}
      // Independent mip chains prevent streaks at repeat boundaries.
      vec4 pat=texture(islandPattern,vec3(uvP,layer));
      vec2 slope=pat.rg-.5;
      float accent=pat.a;
      relief=pat.b-.5;
      if(id==2.||id==3.||id==14.){
       if(flip)slope=slope.yx;
       float alongEdge=min(faceMargin.x,faceMargin.y);
       float join=1.-smoothstep(.001,.016,alongEdge);
       tone+=nearV*(.195+.09*lip-.235*join+.12*grainB.b);
       diffuseColor.rgb*=vec3(1.04,1.01,.98);
       if(id==14.)relief=.17*sin(along.y*117.+along.x*63.)+.5*relief;
      }else if(id==16.){
       float radial=length(vFace.xy+vec2(.028,-.016))+.012*uneven;
       relief=.15*sin(radial*165.)+.065*cos(radial*71.);
       tone+=.22*nearV;
      }else if(id==11.||id==12.){
       tone+=nearV*(id==11.?.19:-accent*.26);
       float lichen=smoothstep(.56,.83,grainB.b+.14*grainA.r)*nearV;
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.21,.062),.36*lichen);
      }else if(id==4.){
       float moss=smoothstep(.605,.77,grainB.b+.15*grainA.b)*nearV*(1.-smoothstep(8.,15.,vPoint.y));
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.18,.089),moss*.40);
       tone+=nearV*(.19*vShade.z-.145*accent+.13*lip+.13*grainB.b);
      }else if(id==5.||id==10.||id==13.){
       float tuft=accent*nearV*(id==5.?.68:1.);
       diffuseColor.rgb*=mix(vec3(.92,1.,1.),vec3(1.39,1.15,.79),tuft);
       if(id==5.){
         float roots=(1.-vShade.z)*smoothstep(.08,.23,vShade.y+grainA.b*.11);
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.135,.073,.031),roots*.72);
       }
       if(id==10.)tone+=.26*nearV;
      }else if(id==15.){
       relief=.072*sin(tile.x*139.)*sin(tile.y*139.);
      }else{
       float gravel=nearV*accent;
       if(id==6.||id==9.)relief*=.42;
       if(id==8.||id==7.){
         float clay=smoothstep(.42,.59,grainB.b+.11*(grainA.b-.5));
         diffuseColor.rgb*=mix(vec3(.94,.92,.91),vec3(1.028,1.036,1.07),clay);
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.285,.216,.139),.57*gravel);
       }
       tone+=nearV*(.46*uneven-.13*accent);
      }
      tone+=nearV*relief*(.78+.31*rock+.16*foliage-.27*sod);
      bump+=nearV*(slope*.253+bevel*sign(vFace.xy)*.12);
     }
     float rimEdge=(1.-smoothstep(.0,.027,vShade.y))*nearV;
     diffuseColor.rgb*=max(.36,tone)*vShade.x*(1.+rimEdge*(.13+.1*rock+.16*metal))*(1.-.28*wet);
     if(foliage>.5){
       float fleck=smoothstep(.1,.72,vShade.x);
       totalEmissiveRadiance+=diffuseColor.rgb*vec3(.142,.177,.098)*(.13+daylight)*fleck;
     }
     gloss=wet*.31+.09*timber+.08*rock+.045*foliage;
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
     roughnessFactor=clamp(.89-.54*metal+uneven*.23+relief*.1-gloss+.04*sod,.22,1.);
   `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          character
            ? figureNormal
            : `
     #include <normal_fragment_maps>
     if(quality>.5)normal=normalize(normal+vAxis.xyz*bump.x+cross(normal,vAxis.xyz)*vAxis.w*bump.y);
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
     reflectedLight.indirectSpecular+=lightProbe*(mix(.009+.06*wet,.45,metal)+(.034+.154*metal+.061*wet)*rim)*mix(vec3(1.),diffuseColor.rgb,metal);`
     }
   `,
        )
        .replace(
          "#include <fog_fragment>",
          hand
            ? ""
            : `
     #ifdef USE_FOG
     float distanceFog=max(vFogDepth-6.,0.)*fogDensity;
     float mist=1.-exp(-distanceFog*distanceFog*clamp(1.11-vPoint.y*.024,.51,1.21));
     float valley=1.-smoothstep(1.,10.,vPoint.y);
     mist+=morning*valley*.205*smoothstep(9.,58.,vFogDepth)*(1.-mist);
     vec3 haze=mix(fogColor,zenith,(.30+.19*smoothstep(3.,43.,vPoint.y))*(1.-mist*.64));
     gl_FragColor.rgb=mix(gl_FragColor.rgb,haze,mist);
     #endif
   `,
        );
  };
  material.needsUpdate = true;
}
