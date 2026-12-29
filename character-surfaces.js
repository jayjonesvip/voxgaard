import * as T from "three";

// Body-space material labels never depend on a character's pose or world position.
const hides = new Set([
  0x60331f, 0x916035, 0x301f1c, 0x925132, 0x472f26, 0x543328, 0x965635,
  0x6d3d26, 0x633e2e, 0x854a29, 0x49332b, 0x45291f, 0x291f19, 0x302732,
]);
const hair = new Set([
  0xe3a236, 0xffd776, 0xca872e, 0xffbf56, 0xf1ba58, 0xffe8a2, 0xf1b449,
  0xffdf83, 0xdea048, 0xffd476, 0xb56d24, 0x713d22, 0xd39748, 0xb64b18,
  0xd55c17, 0xc8601b, 0x913b16, 0xe37928, 0xa09a8d, 0xc1bcb2, 0xf9efda,
  0x928d82, 0xe6ddc8, 0xc9c4bc, 0xeee7d6, 0x402517, 0x754020, 0x333e42,
]);
const flesh = new Set([
  0xe6a16d, 0xd58b55, 0xe3a067, 0xd58b5b, 0xd78162, 0xdb8960, 0xb57355,
  0x6b8a88,
]);
const steel = new Set([
  0x405556, 0x697581, 0x79ecff, 0xefaf45, 0xb57021, 0xc7ddef, 0xf4c870,
]);
function kind(b, key, existing) {
  const [x, y, z, w, h, d, c] = b;
  if (key === "animal") return existing === 1 ? 1 : 9;
  if (b.feature === "light" || b.feature === "white" || b.feature === "teeth")
    return 11;
  if (b.feature === "iris") return 10;
  if (b.feature === "brow") return 4;
  if (b.feature) return 8;
  if (flesh.has(c)) return w > 6 ? 6 : w >= 2.45 && h > 2 ? 7 : 3;
  if (c === 0x53d9e3) return 10;
  if (existing === 1 || steel.has(c)) return 1;
  if (key === "hand" && c !== 0x393038) return 5;
  if (key === "shield" || key === "axe" || key === "prop") return 2;
  if (hair.has(c) && y > 9) return 4;
  if (hides.has(c)) return 5;
  if (existing === 2) return 2;
  return 0;
}

// Cache eight corner weights per cuboid in bind space. Neighbor bounds are
// projected onto the local axes once, including sloping brows and axe handles.
const cache = new Map();
function bake(blocks, neighbors) {
  const signature =
    blocks.length +
    ":" +
    neighbors.map((b) => b.slice(0, 6).join(",") + "," + (b[7] || 0)).join(";");
  if (cache.has(signature)) return cache.get(signature);
  const bounds = neighbors.map(([x, y, z, w, h, d, c, r = 0]) => {
    const a = Math.abs(Math.cos(r)),
      s = Math.abs(Math.sin(r));
    return [x, y, z, (a * w + s * h) * 0.5, (s * w + a * h) * 0.5, d * 0.5];
  });
  const low = new Uint8Array(blocks.length * 4),
    high = new Uint8Array(low.length);
  blocks.forEach(([x, y, z, w, h, d, c, r = 0], i) => {
    const cos = Math.cos(r),
      sin = Math.sin(r);
    for (let k = 0; k < 8; k++) {
      const u = (k & 1 ? 0.5 : -0.5) * w,
        v = (k & 2 ? 0.5 : -0.5) * h;
      const px = x + cos * u - sin * v,
        py = y + sin * u + cos * v,
        pz = z + (k & 4 ? 0.5 : -0.5) * d;
      let occlusion = 0;
      for (let j = 0; j < bounds.length; j++) {
        if (j === i) continue;
        const box = bounds[j],
          dx = Math.max(0, Math.abs(px - box[0]) - box[3]),
          dy = Math.max(0, Math.abs(py - box[1]) - box[4]),
          dz = Math.max(0, Math.abs(pz - box[2]) - box[5]);
        const proximity = 1 - (dx * dx + dy * dy + dz * dz) / 0.52;
        if (proximity > 0)
          occlusion += proximity * (box[1] > py ? 0.15 : 0.085);
      }
      (k & 4 ? high : low)[4 * i + (k & 3)] = Math.round(
        255 * (1 - Math.min(0.32, occlusion)),
      );
    }
  });
  if (cache.size >= 96) cache.delete(cache.keys().next().value);
  cache.set(signature, [low, high]);
  return [low, high];
}
export function figureFinish(
  geometry,
  items,
  { key = "prop", data, seed = 0 } = {},
) {
  const blocks = data?.[key] || items;
  const adjacent =
    key === "body"
      ? ["arm", "off", "left", "right"]
      : key === "axe"
        ? ["arm"]
        : key === "shield"
          ? ["off"]
          : ["body"];
  const neighbors = blocks.concat(...adjacent.map((k) => data?.[k] || []));
  const [lo, hi] = bake(blocks, neighbors);
  geometry.setAttribute("shadeLo", new T.InstancedBufferAttribute(lo, 4, true));
  geometry.setAttribute("shadeHi", new T.InstancedBufferAttribute(hi, 4, true));
  const f = geometry.attributes.finish;
  const tone = 0.5 + 0.5 * Math.sin(seed * 73.26 + 1.83);
  blocks.forEach((b, i) =>
    f.setXYZ(i, kind(b, key, f.getX(i)), tone, ((i * 47 + 13) % 101) / 101),
  );
}

export const figureCommon = `
varying vec4 vPanel;
varying vec3 vBox;
varying vec4 vAcross;
`;
export const figureVertex = `
 vec4 cornersV=mix(shadeLo,shadeHi,position.z+.5);
 ao=mix(mix(cornersV.x,cornersV.y,position.x+.5),mix(cornersV.z,cornersV.w,position.x+.5),position.y+.5);
 // Project along the exact box face axis. Keep physical texel size under
 // nonuniform scaling, and keep the grain attached when the limb rotates.
 vec2 span=abs(normal.y)>.5?scaleV.xz:abs(normal.x)>.5?scaleV.zy:scaleV.xy;
 vec2 panel=abs(normal.y)>.5?position.xz:abs(normal.x)>.5?position.zy:position.xy;
 vPanel=vec4(panel,span);
 vBox=position*scaleV;
 vec3 across=abs(normal.x)>.5?instanceMatrix[2].xyz:instanceMatrix[0].xyz;
 vAcross=vec4(normalize(mat3(modelViewMatrix)*across),normal.z-normal.x-normal.y);
 vTiling=panel*span+vec2(finish.z,finish.y)*11.;
 facing*=.955+.095*(position.y+.5);
 edge=normal.z;
`;

// The existing island height/slope texture supplies the grain for every finish.
export const figureColor = `
 #include <color_fragment>
 float id=vMaterial.x;
 float metal=float(id==1.);
 float skin=float(id==3.||id==6.||id==7.);
 float strand=float(id==4.||id==9.);
 float cloth=float(id==0.);
 float hide=float(id==5.);
 float detail=1.-smoothstep(4.+quality,11.+quality*2.,length(vViewPosition));
 float shine=0.;
 vec2 relief=vec2(0.);
 vec2 edgeN=vec2(0.);
 vec3 base=diffuseColor.rgb;
 float seed=vMaterial.y;
 float rough= .92-.57*metal-.22*hide-.26*skin-.16*strand-.14*float(id==2.)-.62*float(id==10.);
 diffuseColor.rgb*=vShade.x*(.972+.055*vMaterial.z);
 diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.08,1.,.94),vec3(.98,1.,1.08),seed),.74);
 if(detail>.001){
  vec2 sizeP=vPanel.zw;
  vec2 p=vPanel.xy;
  vec2 st=p*sizeP;
  vec2 border=(.5-abs(p))*sizeP;
  float margin=min(border.x,border.y);
  vec2 bevel=1.-smoothstep(vec2(.008),vec2(.108),border);
  edgeN=bevel*sign(p)*.115;
  float edge=max(bevel.x,bevel.y);
  vec2 freq=vec2(.45,.48);
  if(strand>0.)freq=vec2(.75,.098);
  if(metal>0.)freq=vec2(.12,.39);
  if(id==2.)freq=vec2(.59,.082);
  vec4 grainV=texture2D(grain,vTiling*freq);
  // Blend the two adjoining projections at polished metal corners only.
  if(metal>.5&&edge>.02&&quality>0.5){
   vec3 q=vBox*.3;
   vec3 weight=smoothstep(vec3(.0),vec3(.18),abs(vBox));
   weight/=max(.01,weight.x+weight.y+weight.z);
   vec4 worn=texture2D(grain,q.yz)*weight.x+texture2D(grain,q.xz)*weight.y+texture2D(grain,q.xy)*weight.z;
   grainV=mix(grainV,worn,.4*edge);
  }
  float grainH=grainV.b-.5;
  relief=(grainV.rg-.5)*(.24+.21*hide+.13*cloth-.15*skin);
  float tone=1.+grainH*(.38+.42*strand+.24*hide)+edge*(.14+.24*metal);
  float wear=smoothstep(.62,.83,grainV.b);
  tone+=wear*edge*.27;
  rough+=.18*grainH-edge*.05;
  if(id==0.||id==5.){
   float fold=sin(3.4*st.x+grainH*2.+sin(st.y*.93+seed*7.)*.65);
   tone+=cloth*(.085*fold+.036*sin(st.x*26.)*sin(st.y*22.));
   relief.x+=cloth*.057*fold;
   if(min(sizeP.x,sizeP.y)>.65){
    float seam=1.-smoothstep(.025,.07,abs(margin-.135));
    float stitches=step(.34,fract((border.x<border.y?st.y:st.x)*2.18));
    tone+=seam*(.44*stitches-.19);
    if(cloth>.5&&sizeP.x>5.&&sizeP.y<2.65&&sizeP.y>1.1){
     vec2 diamond=abs(vec2(fract(st.x*.92)-.5,st.y*.95));
     float braid=1.-smoothstep(.03,.094,abs(diamond.x+diamond.y-.37));
     float variant=mix(1.,.54+.46*step(.5,fract(st.x*.46)),step(.5,seed));
     diffuseColor.rgb+=braid*vec3(.19,.125,.055)*detail*variant;
    }
   }
   tone-=.13*wear*(.5-p.y);
  }else if(strand>.5||id==2.){
   float lock=sin(st.x*(7.+seed*5.)+grainH*3.5+sin(st.y*1.3+seed)*.64);
   tone+=.073*lock+.053*sin(st.x*23.+grainH*3.)+.19*p.y;
   relief.x+=lock*.054;
   shine=.024*strand*smoothstep(.18,.91,lock);
  }else if(metal>.5){
   float scuff=smoothstep(.57,.78,texture2D(grain,vTiling*vec2(.078,1.45)).b);
   tone+=.18*p.y+.13*scuff-.16*wear;
   rough+=.23*wear+.09*scuff;
   shine=.105*edge;
  }else if(skin>.5){
   tone+=.09-.37*dot(p,p);
   relief-=p*.15;
   if(id==6.&&vShade.y>.9){
    vec2 cheek=vec2(abs(p.x)-.325,p.y+.11);
    float blush=1.-smoothstep(.04,.215,length(cheek));
    float socket=1.-smoothstep(.045,.17,length(vec2(abs(p.x)-.24,p.y-.048)));
    tone-=.29*socket+.17*smoothstep(.24,.42,p.y);
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.17,.83,.79),blush*detail);
    tone-=blush*.23*smoothstep(.68,.8,texture2D(grain,floor(st*6.)*.14).b);
    shine=.053*blush;
   }else if(id==7.){
    float fingers=(1.-smoothstep(.02,.135,abs(fract((p.x+.5)*4.+.5)-.5)))*step(.04,border.x);
    tone-=.22*fingers*(1.-smoothstep(-.18,.19,p.y));
   }
  }else if(id==11.){
   tone+=.38-.28*p.y;
  }else if(id==10.){
   float iris=smoothstep(.22,.43,length(p));
   diffuseColor.rgb+=iris*mix(vec3(.054,.11,.117),vec3(.14,.068,.021),seed)*detail;
   tone+=.22-.44*p.y;
  }
  diffuseColor.rgb*=mix(1.,max(.49,tone),detail);
 }
`;
export const figurePbr = `
 #include <metalnessmap_fragment>
 metalnessFactor=metal*.69;
 roughnessFactor=clamp(rough,.24,.98);
`;
export const figureNormal = `
 #include <normal_fragment_maps>
 if(quality>.5&&detail>.001){
   vec3 tangentV=vAcross.xyz;
   vec2 slope=(relief+edgeN)*detail;
   normal=normalize(normal+tangentV*slope.x+cross(normal,tangentV)*slope.y*vAcross.w);
 }
`;
export const figureLight = `
 // Warm skin wrap from sky and reflected ground light. Preserve night and shadow contrast.
 if(id==11.)reflectedLight.indirectDiffuse+=base*(.08+.065*daylight);
 float facingV=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
 float rim=pow(1.-facingV,4.);
 reflectedLight.indirectDiffuse+=diffuseColor.rgb*(.095+.19*daylight)*vec3(1.,.78,.62)*(skin*(.8+rim)+.16)*vShade.x;
 reflectedLight.indirectSpecular+=lightProbe*((.012+.34*metal+shine*detail)+rim*(.032+.18*metal+.03*strand+.02*skin))*mix(vec3(1.),base,metal);
`;
