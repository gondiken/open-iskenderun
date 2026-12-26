// Renderer, light, sky, materials and the final picture. Interiors, sky noise and paving grain come from Open Cambridge (MIT).
import * as T from 'three';
import {$,still,small,sunAt,D} from './core.js';
import {roomGLSL} from '../vendor/open-cambridge/rooms.js';
import {streetSkyGLSL,liveSkyGLSL} from '../vendor/open-cambridge/street-sky.js';
import {pavingGrain} from '../vendor/open-cambridge/paving-grain.js';
export const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,10,60000);scene.fog=new T.Fog(0xffffff,1e6,2e6);
export const sun=new T.DirectionalLight(0xffffff,3),hemi=new T.HemisphereLight(0xffffff,0xb09070,1.6);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;scene.add(sun,sun.target,hemi);
export const sdir=new T.Vector3(0,1,0),NL=10;
export const U={uNight:{value:0},uMode:{value:0},uSplit:{value:.5},uRes:{value:1},uTime:{value:0},s22:{value:null},s26:{value:null},uChg:{value:null},uGrow:{value:null},uYear:{value:21},uSea:{value:null},pvBed:{value:null},uSun:{value:sdir},uSunC:{value:new T.Color()},uWarm:{value:new T.Color(1,1,1)},uCool:{value:new T.Color(1,1,1)},uHigh:{value:new T.Color()},uLow:{value:new T.Color()},ocDay:{value:1},ocGlow:{value:.2},uLamp:{value:Array.from({length:NL},()=>new T.Vector4(0,-999,0,0))},uRoll:{value:0},uWalk:{value:new T.Vector3(0,0,-1)},uNear:{value:new T.Vector4(1,1,-1,-1)}};
export const NOISE=`float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec3 C(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}\n`;
// Lambert plus shared warm sun / cool shade, street lamps and optional glass or gloss.
export function mat(opt,{vHead='',v='',fHead='',col='',end='',rooms=false,gloss=0}={}){
  const m=new T.MeshLambertMaterial(opt);
  m.onBeforeCompile=s=>{for(const k in U)s.uniforms[k]=U[k];
    s.vertexShader='varying vec3 vWP;varying vec3 vWN;\n'+vHead+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+v).replace('#include <project_vertex>',`#include <project_vertex>
      {vec4 q=vec4(transformed,1.);vec3 n=objectNormal;
      #ifdef USE_INSTANCING
        q=instanceMatrix*q;n=mat3(instanceMatrix)*n;
      #endif
      vWP=(modelMatrix*q).xyz;vWN=normalize(mat3(modelMatrix)*n);}`);
    s.fragmentShader=`varying vec3 vWP;varying vec3 vWN;uniform float uNight,uMode,uSplit,uRes,uTime;uniform vec3 uSun,uSunC,uWarm,uCool,uHigh,uLow;uniform vec4 uLamp[${NL}];uniform vec4 uNear;uniform sampler2D pvBed,s22,s26,uChg,uSea,uGrow;uniform float uYear;\n`+NOISE+(rooms||gloss?streetSkyGLSL:'')+(rooms?''+roomGLSL:fHead.includes('pvBed')?'':'')+fHead+'\n'+s.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\nvec3 glow=vec3(0.),over=vec3(0.);float overA=0.,sunK=1.;\n'+col)
      .replace('#include <opaque_fragment>',`
      vec3 lampy=vec3(0.);if(uNight>.02)for(int i=0;i<${NL};i++){vec3 q=uLamp[i].xyz-vWP;float d2=dot(q,q);lampy+=uLamp[i].w*max(.12,dot(normalize(q),normalize(vWN)*(gl_FrontFacing?1.:-1.)))/(1.+d2*.045);}
      outgoingLight=(reflectedLight.directDiffuse*uWarm*sunK+reflectedLight.indirectDiffuse*uCool)+diffuseColor.rgb*lampy*vec3(1.,.72,.42)*uNight*1.5+glow;
      ${gloss?`{vec3 e=normalize(cameraPosition-vWP),n=normalize(vWN);if(dot(n,e)<0.)n=-n;float F=.04+.8*pow(1.-max(dot(n,e),0.),4.);vec3 r=reflect(-e,n);outgoingLight+=streetSkyLite(r,uSun,uHigh,uLow)*F*${gloss.toFixed(2)}*smoothstep(-.1,.3,r.y);outgoingLight+=uSunC*pow(max(dot(r,uSun),0.),60.)*.5*(1.-uNight);}`:''}
      ${end}
      outgoingLight=mix(outgoingLight,over,overA);
      if(!(dot(abs(outgoingLight),vec3(1.))<40.))outgoingLight=vec3(.3);
      #include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>vHead+v+fHead+col+end+gloss+rooms;return m;
}
const tl=new T.TextureLoader();export const tex=(u,srgb=true)=>tl.loadAsync('data/'+u).then(t=>{if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t});
U.pvBed.value=pavingGrain();
// ---- sky dome
const su={towardSun:{value:sdir},towardMoon:{value:new T.Vector3(-.5,.55,.45).normalize()},high:U.uHigh,low:U.uLow,halo:{value:new T.Color()},horizon:{value:new T.Color()},cloudBias:{value:.02},nightFactor:U.uNight,mist:{value:.25},dusk:{value:0},veil:{value:.12},cloudShift:{value:new T.Vector2()},lite:{value:false}};
export const sky=new T.Mesh(new T.SphereGeometry(1,40,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms:su,vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}',fragmentShader:liveSkyGLSL}));
sky.frustumCulled=false;sky.renderOrder=-9;scene.add(sky);
export const S={walking:false,hour:16.5,dirty:4,redraw(n=4){S.dirty=Math.max(S.dirty,n)}};
const col=h=>new T.Color(h),sm=T.MathUtils.smoothstep;
export const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme:dark)').matches};
export const treeLight={value:1},onLight=[];
export function light(){
  S.hour=+$('hour').value;$('hh').value=`${S.hour|0}:${String(Math.round(S.hour%1*60)).padStart(2,'0')}`;const a=sunAt(S.hour,$('season').value);sdir.set(a[0],a[1],-a[2]);
  const y=a[1],day=sm(y,-.1,.14),gold=sm(y,-.1,.04)*(1-sm(y,.12,.5));U.uNight.value=1-sm(y,-.08,.1);
  sun.intensity=sm(y,-.01,.14)*4.1;sun.color.set('#fff1d6').lerp(col('#ff9448'),gold*.85);U.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity/3.2);
  hemi.intensity=lerpN(.62,1.9,day);hemi.color.set('#3a5a94').lerp(col('#cfe2f7'),day).lerp(col('#e8b8a4'),gold*.35);hemi.groundColor.set('#161b2a').lerp(col('#b99b78'),day);
  U.uWarm.value.setRGB(1.06,1.0,.9);U.uCool.value.setRGB(.82,.92,1.1);
  U.uHigh.value.set('#050b1c').lerp(col('#2f7fcb'),day).lerp(col('#3f5fa0'),gold*.75);U.uLow.value.set('#16264a').lerp(col('#c4e0f0'),day).lerp(col('#ffa566'),gold*.92);
  su.halo.value.set('#ffe9c0').lerp(col('#ff8a3c'),gold).multiplyScalar(day);su.horizon.value.copy(U.uLow.value).lerp(col('#dfe8ea'),.3*day);su.dusk.value=gold*.35;su.cloudBias.value=.03+gold*.04;
  U.ocDay.value=Math.max(.05,day*(1-gold*.35));U.ocGlow.value=Math.max(.14,Math.max(gold*.62,U.uNight.value));treeLight.value=lerpN(.2,1.12,day)*(1-gold*.18);
  const bg=col(isDark()?'#12304a':'#ffd36b').lerp(col('#0b1b33'),(1-day)*.85);scene.background=S.walking?null:bg;scene.fog.color.copy(S.walking?col('#000').copy(U.uLow.value).lerp(U.uHigh.value,.18):bg);
  for(const f of onLight)f();renderer.shadowMap.needsUpdate=true;S.redraw();
}
const lerpN=(a,b,t)=>a+(b-a)*t;
let shKey='';
export function shadow(cx,cz,r,y){sun.castShadow=sun.intensity>.1&&r<3000&&U.uMode.value<.5;const st=r/9,x=Math.round(cx/st)*st,z=Math.round(cz/st)*st,k=[x,z,Math.round(Math.log2(r)*3),sun.castShadow,$('hour').value,$('season').value].join();sun.target.position.set(x,y,z);sun.position.copy(sdir).multiplyScalar(r*3+200).add(sun.target.position);
  if(k!==shKey){shKey=k;const c=sun.shadow.camera;c.left=c.bottom=-r;c.right=c.top=r;c.near=1;c.far=r*6+500;c.updateProjectionMatrix();sun.shadow.normalBias=r/1300;renderer.shadowMap.needsUpdate=true}}
// ---- final picture: contact shade (after Open Cambridge's street-contact), film curve
const quadCam=new T.Camera();let rt=null;const pu={frame:{value:null},depth:{value:null},pixel:{value:new T.Vector2()},scale:{value:new T.Vector2()},planes:{value:new T.Vector2()},ao:{value:1},unit:{value:1},film:{value:1}};
const quad=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:pu,vertexShader:'varying vec2 uv0;void main(){uv0=position.xy*.5+.5;gl_Position=vec4(position,1.);}',fragmentShader:`
uniform sampler2D frame,depth;uniform vec2 pixel,scale,planes;uniform float ao,unit,film;varying vec2 uv0;
float lz(vec2 u){return planes.x/(1.-texture2D(depth,u).r*planes.y);}vec3 pos(vec2 u){return vec3((u-.5)*scale,-1.)*lz(u)*unit;}
float occ(vec3 P){vec3 a=dFdx(P),b=dFdy(P),q=cross(a,b);float ar=dot(q,q);if(P.z<-420.||ar<1.e-14)return 0.;vec3 N=q*inversesqrt(ar);float sd=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec2 v=vec2(cos(sd*6.283),sin(sd*6.283));float R=clamp(6.5/(-P.z*scale.y*pixel.y),4.,60.),k=0.,bias=max(.019,-P.z*scale.y*pixel.y*.27);
 for(int i=0;i<12;i++){float u=(float(i)+sd+.6)/12.,r=1.35+u*u*R;vec3 d=pos(uv0+floor(v*r+.5)*pixel)-P;float l=dot(d,d);k+=max(0.,(dot(d,N)-bias)*inversesqrt(.00001+l)-.08)*(1.-smoothstep(.4,34.,l));v=mat2(-.7373689,.6754903,-.6754903,-.7373689)*v;}return min(.62,k*.15)*(1.-smoothstep(150.,420.,-P.z));}
void main(){vec3 c=texture2D(frame,uv0).rgb;if(ao>.5)c*=1.-occ(pos(uv0))*vec3(1.,.95,.87);
 if(film>.5){c*=.72;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.12);c*=1.-.16*dot(uv0-.5,uv0-.5)*2.;}
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(fract(dot(gl_FragCoord.xy,vec2(.75488,.56984)))-.5)/255.;}`}));quad.frustumCulled=false;
export const Q={dpr:Math.min(devicePixelRatio,small?1.5:1.75),ao:!small,max:Math.min(devicePixelRatio,small?2.25:2)};
export function resize(){renderer.setPixelRatio(Q.dpr);renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();U.uRes.value=renderer.domElement.width;rt?.dispose();rt?.depthTexture.dispose();const w=renderer.domElement.width,h=renderer.domElement.height,dt=new T.DepthTexture(w,h,T.UnsignedIntType);dt.minFilter=dt.magFilter=T.NearestFilter;rt=new T.WebGLRenderTarget(w,h,{depthTexture:dt,type:T.HalfFloatType,samples:small||w*h>3.4e6?2:4});pu.frame.value=rt.texture;pu.depth.value=dt;pu.pixel.value.set(1/w,1/h);S.redraw()}
export function draw(dist){const p=cam.projectionMatrix.elements;pu.scale.value.set(2/p[0],2/p[5]);pu.planes.value.set(cam.near,1-cam.near/cam.far);pu.ao.value=Q.ao&&U.uMode.value<2.5?1:0;pu.unit.value=S.walking?3.28:60/Math.max(60,dist)*3.28*.9;pu.film.value=U.uMode.value===0||S.walking?1:0;renderer.setRenderTarget(rt);renderer.render(scene,cam);renderer.setRenderTarget(null);renderer.render(quad,quadCam)}
