// All lighting and fog values are in linear space until the final filmic pass.
// Sky and open water must converge to the same light at the horizon.
const haze = `
vec3 airglow(float d,float h,float altitude){
 float dusk=1.-smoothstep(.0,.48,abs(altitude));
 float sunUp=smoothstep(-.14,.045,altitude);
 vec3 light=mix(vec3(1.,.86,.61),vec3(1.,.36,.082),dusk);
 return light*(.23+.77*sunUp)*(.29*exp(-d*4.)+.47*exp(-d*48.))+
        dusk*vec3(.49,.116,.038)*exp(-h*6.-d*3.);
}`;
export const skyFS = `
varying vec3 dir;
uniform vec3 solar,horizon,zenith;
uniform float clockTime,daylight;
uniform vec4 wind;
uniform sampler2D grain;
${haze}
float hash(vec2 p){
 vec3 v=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
void main(){
 vec3 ray=normalize(dir);
 float h=clamp(ray.y,0.,1.);
 vec3 col=mix(horizon,zenith,1.-pow(1.-h,2.72));
 float alignment=clamp(dot(ray,solar),-1.,1.);
 float d=1.-alignment;
 float dusk=1.-smoothstep(.0,.48,abs(solar.y));
 float sunUp=smoothstep(-.14,.045,solar.y);
 vec3 light=mix(vec3(1.,.86,.61),vec3(1.,.36,.082),dusk);
 col+=airglow(d,h,solar.y);
 if(daylight<.99&&h>.02){
   vec2 stars=ray.xz/(.92+h)*295.;
   float id=hash(floor(stars));
   vec2 s=abs(fract(stars)-.5);
   float point=1.-smoothstep(.025,.21+.13*step(.998,id),max(s.x,s.y));
   float shine=.82+.18*sin((id-.99)*910.+clockTime*1.72);
   col+=mix(vec3(.54,.7,1.),vec3(1.,.89,.66),step(.996,id))*smoothstep(.989,1.,id)*point*shine*smoothstep(.03,.27,h)*(1.-daylight)*2.1;
   float moon=1.+alignment;
   col+=vec3(.13,.21,.41)*(1.-daylight)*(.42*exp(-moon*31.)+exp(-moon*304.));
   if(moon<.0022){
     vec3 axis=normalize(cross(solar,vec3(0.,1.,0.)));
     vec2 p=vec2(dot(ray,axis),dot(ray,cross(axis,solar)));
     p=floor(p*196.+.5);
     float disk=1.-step(81.,dot(p,p));
     float maria=step(.57,hash(floor(p*.46)));
     float rim=smoothstep(5.,9.,length(p));
     col=mix(col,vec3(1.25,1.54,1.98)*(1.-.19*maria-.28*rim+.029*p.x),disk*(1.-daylight));
   }
 }
 // High, thin broken clouds above the solid banks, with independent drift.
 vec2 uv=ray.xz/(.085+h)*vec2(.039,.065);
 float cloud=texture2D(grain,uv-wind.zw*.0022).b*.72+texture2D(grain,uv*2.92-wind.zw*.0043).b*.28;
 float veil=smoothstep(.49,.72,cloud)*smoothstep(.0,.25,h);
 vec3 silver=horizon*(.82+.37*cloud)+light*exp(-d*6.)*.44*sunUp;
 col=mix(col,silver,veil*(.27+.44*daylight));
 col+=light*(1.-smoothstep(.00054,.00073,d))*sunUp*6.*(1.-veil*.78);
 gl_FragColor=vec4(col,1.);
}`;
export const screenVS = `
 varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
export const composite = `
varying vec2 st;
uniform sampler2D film,zbuf,grain,reflection,forest;
uniform float mistAmount;
uniform float clockTime,daylight,quality,exposure,lens,farClip;
uniform vec2 texel,tanHalf,pan;
uniform vec3 solar,horizon,zenith,eye;
uniform vec4 wind;
uniform float morning;
uniform mat3 orientation;
uniform vec2 lightUV;
uniform float glare,hasMirror;
${haze}
float depth(vec2 uv){
 float v=texture2D(zbuf,uv).x;
 return .06*farClip/(farClip-v*(farClip-.06));
}
vec3 sampleAt(vec2 uv){return texture2D(film,uv).rgb;}
float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
// Opposite depth samples cancel the gradient of sloping surfaces.
float occlusion(vec2 delta,float z){
 float a=z-depth(st+delta),b=z-depth(st-delta);
 vec2 slope=vec2(a,b);
 vec2 valid=1.-smoothstep(vec2(.05),vec2(.7),abs(slope));
 vec2 amount=clamp((slope-.01)*12.,-1.,1.)*valid;
 return max(0.,amount.x+amount.y);
}
vec3 waves(vec3 original,vec3 ray,float dist,float bed){
 vec3 pos=eye+dist*ray;
 vec2 a=pos.xz*vec2(.065,.123);
 vec2 n=texture2D(grain,a-wind.zw*vec2(.039,.056)).rg+
 texture2D(grain,a.yx*1.73-wind.wz*.037+vec2(.008,-.006)*clockTime).gr-1.;
 // Two broad wave trains break up the mirrored sky behind the wind ripples.
 float closeWave=1.-smoothstep(10.,53.,dist);
 vec2 swell=sin(vec2(dot(pos.xz,vec2(1.24,.52)),dot(pos.xz,vec2(-.74,1.68)))+clockTime*vec2(-1.04,1.27)+n*.46);
 vec2 wave=n*(.66+.34*closeWave)+swell*.092*closeWave;
 vec3 normal=normalize(vec3(wave.x*.44,1.,wave.y*.47));
 vec3 reflected=reflect(normalize(ray),normal);
 float fresnel=.035+.82*pow(1.-clamp(dot(normal,-normalize(ray)),0.,1.),4.);
 float gap=max(0.,bed-dist);
 vec2 refractUV=st+wave*.019*min(gap,1.);
 vec3 bedColor=depth(refractUV)>dist?sampleAt(refractUV):original;
 float shoal=exp(-.24*gap);
 float band=.5+.25*(swell.x+swell.y);
 float shallows=clamp(shoal+.115*closeWave*(band+wave.x),0.,1.);
 vec3 sea=mix(vec3(.008,.09,.145),vec3(.034,.383,.339),shallows)*(.15+.93*daylight);
 sea+=vec3(.008,.031,.037)*closeWave*daylight*smoothstep(.08,.38,wave.y);
 sea=mix(sea,bedColor,.61*exp(-.59*gap));
 vec3 mirror=mix(horizon,zenith,clamp(reflected.y*1.8,0.,1.));
 if(hasMirror>.5)mirror=mix(mirror,texture2D(reflection,vec2(st.x,1.-st.y)+wave*.066).rgb,.83);
 vec3 col=mix(sea,mirror,fresnel);
 float glint=dot(solar,reflected);
 col+=pow(max(0.,glint),340.)*vec3(3.,1.79,.73)*daylight;
 col+=pow(max(0.,-glint),258.)*vec3(.37,.59,.94)*(1.-daylight);
 float edge=gap+wave.y*.25+.09*sin(5.*pos.x+pos.z*4.+clockTime*2.);
 float foam=1.-smoothstep(.025,.43,edge);
 float lace=(1.-smoothstep(.014,.095,abs(edge-.55-.17*swell.x)))*smoothstep(-.2,.23,wave.x);
 col+=(foam*(.83+.3*band)+.45*lace)*vec3(.83,1.,.95)*(.11+.53*daylight);
 col+=vec3(.33,.52,.53)*smoothstep(.28,.43,wave.x)*closeWave*daylight*(.32+.68*band);
 float mist=smoothstep(41.-morning*13.,128.-morning*26.,dist);
 if(mist>0.)col=mix(col,horizon+airglow(1.-dot(normalize(ray),solar),0.,solar.y),mist);
 return col;
}
// A few samples along the visible part of the ray let the mist settle
// between trunks and across steps, without a second draw or fog planes.
float lowMist(vec3 p) {
 vec2 field=texture2D(forest,(p.xz+vec2(150.5,53.5))/vec2(72.,40.)).rg;
 float above=p.y-field.r*(255./16.);
 float drift=texture2D(grain,p.xz*.027-wind.zw*.022).b;
 return field.g*(.38+.62*drift)*(1.-smoothstep(.1, .82+drift*1.25, above));
}
void main(){
 vec3 ray=orientation*vec3((2.*st-1.)*tanHalf,-1.);
 float z=depth(st),water=(-1.28-eye.y)/min(-.00001,ray.y);
 vec3 col=sampleAt(st);
 vec3 w=sampleAt(st-vec2(texel.x,0.)),e=sampleAt(st+vec2(texel.x,0.));
 vec3 s=sampleAt(st-vec2(0.,texel.y)),n=sampleAt(st+vec2(0.,texel.y));
 vec3 surround=.25*(n+s+w+e);
 float contrast=abs(luma(col)-luma(surround));
 if(quality>.5&&contrast>.021){
   vec2 axis=abs(luma(n-s))>abs(luma(w-e))?vec2(texel.x,0.):vec2(0.,texel.y);
   col=mix(col,(sampleAt(st-axis*.61)+sampleAt(st+axis*.61))*.5,.52);
   col=mix(col,surround,.18);
 }
 if(water<z) col=waves(col,ray,water,z);
 else if(quality>.5&&z<35.){
   vec2 d=texel*clamp(.088/(z*tanHalf.y*texel.y),1.4,12.);
   float ao=occlusion(vec2(d.x,0.),z)+occlusion(vec2(0.,d.y),z);
   if(quality>1.5)ao+=occlusion(.63*d,z)+occlusion(vec2(-.56,.56)*d,z);
   col*=1.-min(.44,ao*(quality>1.5?.104:.18))*(1.-smoothstep(18.,35.,z));
 }
 if(quality>.5){
   vec3 glow=max(surround-1.12,0.);
   for(int j=0;j<6;j++){
    float angle=float(j)*2.4;
    vec2 a=vec2(cos(angle),sin(angle))*texel*(3.+float(j)*2.);
    glow+=max(sampleAt(st+a)-1.12,0.);
   }
   col+=glow*.029;
 }
 if(glare>.0&&quality>1.5){
   vec2 d=lightUV-st;
   float rays=0.;
   for(int i=1;i<=8;i++)rays+=smoothstep(farClip*.82,farClip*.99,depth(st+d*(float(i)*.062)));
   col+=vec3(1.,.65,.29)*rays*.011*glare*exp(-length(d)*4.);
 }
 if(lens>.5&&water>=z){
   vec2 radius=texel*smoothstep(10.,46.,z)*2.2;
   vec2 motion=pan*.08;
   col=mix(col,.25*(sampleAt(st+radius+motion)+sampleAt(st-radius-motion)+sampleAt(st+vec2(-radius.x,radius.y)+motion*.45)+sampleAt(st+vec2(radius.x,-radius.y)-motion*.45)),.58);
 }
 if(mistAmount>0. && ray.y<.65){
   float reach=min(23.,min(z,water));
   vec3 span=ray*reach;
   float cloud=lowMist(eye+span*.40)+lowMist(eye+span*.74)+lowMist(eye+span*.96);
   float density=cloud*mistAmount*smoothstep(1.1,13.,reach)*.47;
   vec3 mistLight=mix(vec3(.057,.12,.164),vec3(.30,.43,.42),daylight);
   col=mix(col,mistLight,min(.73,density));
 }
 vec3 x=max(vec3(0.),col*exposure);
 vec3 mapped=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);
 float gray=luma(mapped);
 mapped=mix(vec3(gray),mapped,.96);
 mapped*=mix(vec3(.969,.993,1.049),vec3(1.031,1.004,.971),smoothstep(.062,.74,gray));
 gl_FragColor=vec4(clamp(mapped,0.,1.),1.);
 #include <colorspace_fragment>
}`;
