// The whole city, light enough to orbit: ground, sea, building shells, street ribbons, trees and landmarks.
import * as T from 'three';
import {$,D,BX,H,clamp,lerp,rnd,pause,hipped,edges,at,spots,hoods} from './core.js';
import {mat,tex,U,scene} from './look.js';
import {bMat} from './facade.js';
export const G={};for(const k of['land','sea','roads','bld','trees','fx','near'])scene.add(G[k]=new T.Group());
export async function land(){
  const [g,s]=await Promise.all([tex('ground.jpg'),tex('sea.png',false)]);U.uSea.value=s;
  const c=document.createElement('canvas');c.width=700;c.height=720;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(s.image,0,0,700,720);const px=x.getImageData(0,0,700,720).data;
  D.seaPx=(e,n)=>px[(clamp((7400-n)/20|0,0,719)*700+clamp((e+7000)/20|0,0,699))*4]>127;
  // the drawn shoreline at 5 m, and where the ground picture is green: walking and grass must agree with what is on screen
  {const w=2800,h=2880,n=360,wet=new Uint8Array(w*h),b=document.createElement('canvas');b.width=w;b.height=n;const q=b.getContext('2d',{willReadFrequently:true});for(let j=0;j<h;j+=n){q.drawImage(s.image,0,-j);const d=q.getImageData(0,0,w,n).data;for(let i=0;i<w*n;i++)wet[j*w+i]=d[i*4]}
   const at=(x,y)=>wet[clamp(y,0,h-1)*w+clamp(x,0,w-1)];D.wet=(e,n)=>{const u=(e+7000)/5-.5,v=(7400-n)/5-.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;return(at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b>127};
   c.width=1400;c.height=1440;x.drawImage(g.image,0,0,1400,1440);const d=x.getImageData(0,0,1400,1440).data,L=v=>(v/255)**2.2,gr=new Uint8Array(1400*1440);for(let i=0;i<gr.length;i++){const G=L(d[i*4+1]);gr[i]=G-Math.max(L(d[i*4]),L(d[i*4+2])*1.15)>.03?1:0}D.lawn=(e,n)=>gr[clamp((7400-n)/10|0,0,1439)*1400+clamp((e+7000)/10|0,0,1399)]===1}
  const TR=D.TR,seaPx=D.seaPx,{nx,ny,step,dm}=TR,pos=new Float32Array(nx*ny*3),uv=new Float32Array(nx*ny*2),ix=new Uint32Array((nx-1)*(ny-1)*6);let k=0;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const o=j*nx+i;pos[o*3]=TR.x0+i*step;pos[o*3+1]=dm[o]/10;pos[o*3+2]=-(TR.y1-j*step);uv[o*2]=i/(nx-1);uv[o*2+1]=1-j/(ny-1)}
  for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i;ix.set([a,a+nx,a+1,a+1,a+nx,a+nx+1],k);k+=6}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setIndex(new T.BufferAttribute(ix,1));geo.computeVertexNormals();
  const m=mat({map:g,polygonOffset:true,polygonOffsetFactor:.5,polygonOffsetUnits:4},{col:
   `if(uMode>2.5&&uMode<3.5){diffuseColor.rgb=(gl_FragCoord.x/uRes<uSplit?texture2D(s22,vMapUv):texture2D(s26,vMapUv)).rgb;}
    else if(uMode>6.5){vec3 c=texture2D(s26,vMapUv).rgb;float k=floor(texture2D(uGrow,vMapUv).r*255./12.+.5);vec3 b=vec3(dot(c,vec3(.33)))*.42+.03;if(k>.5&&k<1.5)b=mix(b,C(150.,158.,172.),.62);else if(k>1.5&&k<=uYear+.01){b=k<14.5?C(255.,196.,84.):C(240.,80.,47.);if(k>uYear-1.)b=mix(b,vec3(1.),.45);}diffuseColor.rgb=b;}
    else if(uMode>4.5){vec3 c=texture2D(s26,vMapUv).rgb;vec4 k=texture2D(uChg,vMapUv);diffuseColor.rgb=mix(vec3(dot(c,vec3(.33)))*.8+.1*c,pow(k.rgb/max(k.a,.01),vec3(1.))*1.1,step(.4,k.a)*.86);}
    else{if(texture2D(uSea,vMapUv).r>.5)discard;float px=fwidth(vWP.x)+fwidth(vWP.z),d=1.-smoothstep(.05,.6,px);vec3 c=diffuseColor.rgb;float grass=smoothstep(.0,.05,c.g-max(c.r,c.b*1.15));
     vec4 a=texture2D(pvBed,vWP.xz*.41),b=texture2D(pvBed,vWP.xz*.045),e=texture2D(pvBed,vWP.xz*.007);
     vec3 lawn=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*vec3(1.05,1.08,.62),.45)*mix(vec3(.5,.56,.42),vec3(1.12,1.02,.78),smoothstep(.3,.72,b.b*.6+a.g*.4));lawn=mix(lawn,C(150.,132.,88.),.55*smoothstep(.52,.74,e.b*.55+b.g*.45));vec2 bl=vWP.xz*vec2(9.,3.);lawn*=1.+d*.55*(ns(bl)*ns(bl.yx*1.3+7.)-.28);
     vec3 yard=c*vec3(.80,.78,.75);vec2 sl=abs(fract(vWP.xz/2.4)-.5);yard*=1.+d*.42*(a.r-.47)+.4*(b.b-.5);yard*=1.-.22*d*step(.488,max(sl.x,sl.y));yard=mix(yard,yard*vec3(.7,.68,.66),smoothstep(.45,.8,e.b));yard*=mix(vec3(1.),vec3(.74,.75,.77),step(uNear.x,uNear.z));
     diffuseColor.rgb=mix(c*(.95+.12*ns(vWP.xz*.03)),mix(yard,lawn,grass),1.-smoothstep(.2,2.,px));}`});
  const mesh=new T.Mesh(geo,m);mesh.receiveShadow=true;G.land.add(mesh);
  // cut sides, so the model reads as a slab
  const sp=[],sc=[],cl=new T.Color(),deep=-260;
  const side=(P)=>{for(let i=0;i<P.length-1;i++){const[a,b]=[P[i],P[i+1]],w=seaPx(...a)||seaPx(...b),ya=w?0:H(...a),yb=w?0:H(...b);
    for(const[t0,t1,h]of w?[[0,1,0x2f86b5]]:[[0,.12,0xa88a5a],[.12,1,0xc99b62]]){cl.set(h);const f=(p,y,t)=>{sp.push(p[0],lerp(y,deep,t),-p[1]);sc.push(cl.r,cl.g,cl.b)};
      f(a,ya,t0);f(a,ya,t1);f(b,yb,t0);f(b,yb,t0);f(a,ya,t1);f(b,yb,t1)}}};
  const E=(f,n)=>[...Array(n+1)].map((_,i)=>f(i*40));
  side(E(t=>[BX[0]+t,BX[1]],350));side(E(t=>[BX[2],BX[1]+t],360));side(E(t=>[BX[2]-t,BX[3]],350));side(E(t=>[BX[0],BX[3]-t],360));
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(sp,3));sg.setAttribute('color',new T.Float32BufferAttribute(sc,3));sg.computeVertexNormals();
  G.slab=new T.Mesh(sg,mat({vertexColors:true,side:T.DoubleSide}));G.land.add(G.slab);
  const wm=mat({color:0x3f9fc4,polygonOffset:true,polygonOffsetFactor:4,polygonOffsetUnits:60},{gloss:.001,fHead:'float wv(vec2 q){return ns(q*.11+uTime*.22)+.55*ns(q*.31-uTime*.31)+.3*ns(q*.9+uTime*.7)+.16*ns(q*2.3-uTime*1.1);}',col:'',end:
   `vec2 q=vWP.xz;float px=length(fwidth(q));vec2 su=vec2((q.x+7000.)/14000.,(-q.y+7200.-200.+0.)/14400.+.0);su.y=(-q.y+7000.)/14400.;float sh=(1.-texture2D(uSea,su).g)*4.*step(abs(q.x),7000.);
    float k=1.-smoothstep(.3,6.,px),e=.35;vec3 n=normalize(vec3(-(wv(q+vec2(e,0.))-wv(q-vec2(e,0.)))*.16*k,1.,-(wv(q+vec2(0.,e))-wv(q-vec2(0.,e)))*.16*k));vec3 v=normalize(cameraPosition-vWP);float F=.03+.92*pow(1.-max(dot(n,v),0.),5.);
    vec3 body=mix(C(14.,84.,140.),C(60.,176.,184.),clamp(sh*.32,0.,1.))*(uSunC*.55*max(uSun.y,.05)+.32*mix(vec3(1.),uCool,.5)*(1.-.86*uNight));body*=.86+.2*wv(q*.12);
    vec3 r=reflect(-v,n);r.y=abs(r.y);outgoingLight=mix(body,streetSkyLite(r,uSun,uHigh,uLow),F*mix(.45,1.,k)*(1.-.75*uNight*step(uNear.z,uNear.x)));outgoingLight+=uSunC*pow(max(dot(r,uSun),0.),220.)*2.4*k*(1.-uNight);outgoingLight+=vec3(.7)*smoothstep(1.62,1.78,wv(q))*k*.35*(1.-.8*uNight);`});
  const wat=G.wat=new T.Mesh(new T.PlaneGeometry(14000,14400),wm);wat.rotation.x=-Math.PI/2;wat.position.set(0,.2,-200);wat.receiveShadow=true;G.sea.add(wat);
  const far=new T.Mesh(new T.CircleGeometry(40000,48),wm);far.rotation.x=-Math.PI/2;far.position.y=-1;G.far=far;G.sea.add(far);
}

// ---------- buildings
export const chunks=[];
export async function buildings(){
  const by=new Map();for(const o of D.BL){const k=Math.floor(o.x/1000)+','+Math.floor(o.y/1000);(by.get(k)||by.set(k,[]).get(k)).push(o)}
  let done=0;
  for(const list of by.values()){
    const P=[],N=[],Q=[],A=[],B=[],K=[],I=[],start=[],vs=[];
    const v=(o,x,y,z,nx,ny,nz,u,h,L,w)=>{P.push(x,y,z);N.push(nx*127,ny*127,nz*127,0);Q.push(u*10,h*10,L*10,w*10);A.push(o.ty,o.sd,Math.min(o.fl,255),o.fg);B.push(o.kn,o.dc,0,0);K.push((o.rc>>12&63)*4+2,(o.rc>>6&63)*4+2,(o.rc&63)*4+2,0);return P.length/3-1};
    for(const o of list){start.push(I.length/3);vs.push(P.length/3);const top=o.b+o.h;
      for(const r of o.rings)for(let j=0;j<r.length;j++){const a=r[j],c=r[(j+1)%r.length],L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<.05)continue;const nx=(c[1]-a[1])/L,nz=(c[0]-a[0])/L,m=Math.max(L,.2);
        const k=v(o,a[0],o.b,-a[1],nx,0,nz,0,0,m,o.h);v(o,c[0],o.b,-c[1],nx,0,nz,m,0,m,o.h);v(o,c[0],top,-c[1],nx,0,nz,m,o.h,m,o.h);v(o,a[0],top,-a[1],nx,0,nz,0,o.h,m,o.h);I.push(k,k+1,k+2,k,k+2,k+3)}
      const r=o.rings[0];
      if(hipped(o)){let p=r;const l=(i)=>Math.hypot(p[(i+1)%4][0]-p[i][0],p[(i+1)%4][1]-p[i][1]);if(l(0)<l(1))p=[p[1],p[2],p[3],p[0]];
        const w=Math.min(l(1),l(3)),L=l(0),rh=Math.min(2.6,w*.24),t=clamp(w/2/L,.05,.5),mid=(a,b,s)=>[lerp(a[0],b[0],s),lerp(a[1],b[1],s)],m1=mid(p[1],p[2],.5),m0=mid(p[0],p[3],.5),R0=mid(m0,m1,t),R1=mid(m0,m1,1-t);
        const face=(...q)=>{const a=q[0],b=q[1],c=q[2],V1=new T.Vector3(b[0]-a[0],b[2]-a[2],-(b[1]-a[1])),V2=new T.Vector3(c[0]-a[0],c[2]-a[2],-(c[1]-a[1])),n=V1.cross(V2).normalize(),el=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
          const id=q.map(e=>v(o,e[0],e[2],-e[1],n.x,n.y,n.z,((e[0]-a[0])*(b[0]-a[0])+(e[1]-a[1])*(b[1]-a[1]))/el,e[2]-o.b,0,0));for(let i=1;i<id.length-1;i++)I.push(id[0],id[i],id[i+1])};
        const e=p.map(q=>[...q,top]),g0=[...R0,top+rh],g1=[...R1,top+rh];face(e[0],e[1],g1,g0);face(e[2],e[3],g0,g1);face(e[1],e[2],g1);face(e[3],e[0],g0)}
      else{const V=o.rings.map(q=>q.map(e=>new T.Vector2(...e))),f=T.ShapeUtils.triangulateShape(V[0],V.slice(1)),al=o.rings.flat(),base=P.length/3;for(const e of al)v(o,e[0],top,-e[1],0,1,0,clamp(e[0]-o.x,-3000,3000),o.h,0,clamp(e[1]-o.y,-3000,3000));for(const t of f)I.push(base+t[0],base+t[1],base+t[2])}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(P),3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(N),4,true));g.setAttribute('aUV',new T.BufferAttribute(new Int16Array(Q),4));g.setAttribute('aA',new T.BufferAttribute(new Uint8Array(A),4));g.setAttribute('aB',new T.BufferAttribute(new Uint8Array(B),4));g.setAttribute('aC',new T.BufferAttribute(new Uint8Array(K),4,true));g.setIndex(new T.BufferAttribute(new Uint32Array(I),1));
    const m=new T.Mesh(g,bMat);m.castShadow=m.receiveShadow=true;m.userData={list,start,vs};G.bld.add(m);chunks.push(m);
    if(++done%12===0){$('pb').style.width=94+done/by.size*5+'%';await pause()}
  }
}

// ---------- streets as ribbons
export async function ribbons(){const by=new Map();for(const e of edges){const m=at(e,e.L/2),k=Math.floor(m[0]/1400)+','+Math.floor(m[1]/1400);(by.get(k)||by.set(k,[]).get(k)).push(e)}
  const rm=mat({side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2},{vHead:'attribute vec4 aR;varying vec4 vR;varying vec3 vW;',v:'vR=aR;vW=position;',fHead:'varying vec4 vR;varying vec3 vW;',col:
   `if(vW.x>uNear.x&&vW.x<uNear.z&&-vW.z>uNear.y&&-vW.z<uNear.w&&vR.w<3.5)discard;
    float k=vR.w,px=fwidth(vR.x)+fwidth(vR.y);float g=ns(vW.xz*3.)*.5+ns(vW.xz*11.)*.5;float d=clamp(1.-px*4.,0.,1.);
    if(k<.5){diffuseColor.rgb=C(226.,214.,194.);vec2 t=abs(fract(vW.xz*1.25)-.5);diffuseColor.rgb*=1.-d*.16*step(.46,max(t.x,t.y));diffuseColor.rgb*=1.+d*.1*(g-.5);}
    else if(k<1.5||k>2.5&&k<3.5){diffuseColor.rgb=k>2.?C(92.,96.,104.):C(124.,122.,122.);diffuseColor.rgb=mix(C(150.,146.,140.),diffuseColor.rgb,clamp(1.3-px*.25,.35,1.));diffuseColor.rgb*=1.+d*.22*(g-.5);
      float e=min(vR.x,vR.z-vR.x);if(k>2.&&e>9.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8),clamp(1.4-px*3.,0.,1.)*step(abs(vR.y),.08)*step(fract(vR.x/9.),.42));}
    else if(k<2.5)diffuseColor.rgb=C(196.,170.,128.)*(.9+.2*g);
    else{diffuseColor.rgb=C(130.,118.,108.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75),step(abs(abs(vR.y)-.72),.05)*d);diffuseColor.rgb*=1.-d*.3*step(fract(vR.x*1.6),.4)*step(abs(vR.y),1.2);}
    if(k>.5&&k<1.5||k>2.5&&k<3.5)glow+=vec3(1.,.62,.28)*uNight*(k>2.?.5:.16)*step(uNear.z,uNear.x)*(.35+.9*exp(-pow(fract(vR.x/26.)-.5,2.)*26.));`});
  for(const list of by.values()){const P=[],Rr=[],I=[];
    const rib=(e,w,k,lift)=>{const n=Math.max(1,Math.ceil(e.L/11)),S=new Set([0,e.L,...e.s]);for(let i=1;i<n;i++)S.add(e.L*i/n);const ss=[...S].sort((a,b)=>a-b),b0=P.length/3;let c=0;
      for(const s of ss){const q=at(e,s),[tx,ty]=[q[2],q[3]];for(const o of[-1,1]){const x=q[0]-ty*w*o,y=q[1]+tx*w*o;P.push(x,H(x,y)+lift,-y);Rr.push(s,w*o,e.L,k)}if(c++){const a=P.length/3-4;I.push(a,a+2,a+1,a+1,a+2,a+3)}}
      if(k===4)return;for(const s of[0,e.L]){const q=at(e,s),o=P.length/3;P.push(q[0],H(q[0],q[1])+lift,-q[1]);Rr.push(0,1,e.L,k);for(let i=0;i<=8;i++){const a=i/8*6.283,x=q[0]+Math.cos(a)*w,y=q[1]+Math.sin(a)*w;P.push(x,H(x,y)+lift,-y);Rr.push(0,1,e.L,k);if(i)I.push(o,o+i,o+i+1)}}};
    for(const e of list){const w=e.w/2;if(e.c>=2&&e.c<8)rib(e,w+1.5,0,.1)}
    for(const e of list){const w=e.w/2;rib(e,w,e.c<0?4:e.c>=10&&e.c<13||e.c===15?0:e.c>12?2:e.c<5?3:1,e.c<5&&e.c>=0?.2:.16)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aR',new T.Float32BufferAttribute(Rr,4));g.setIndex(I);const nn=new Int8Array(P.length);for(let i=1;i<nn.length;i+=3)nn[i]=127;g.setAttribute('normal',new T.BufferAttribute(nn,3,true));
    const m=new T.Mesh(g,rm);m.receiveShadow=true;G.roads.add(m);await pause()}
}
// ---------- small solids merged with vertex colours
export class Solid{constructor(){this.p=[];this.n=[];this.c=[]}
  add(g,m,col){g=g.index?g.toNonIndexed():g;const c=new T.Color(col),nm=new T.Matrix3().getNormalMatrix(m),v=new T.Vector3(),P=g.attributes.position,N=g.attributes.normal;for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(m);this.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);this.c.push(c.r,c.g,c.b)}return this}
  box(x,y,n,a,l,h,d,col){return this.add(BOX,M(x,y+h/2,n,a,l,h,d),col)}
  geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));return g}
  mesh(){const m=new T.Mesh(this.geo(),SM);m.castShadow=m.receiveShadow=true;return m}}
export const SM=mat({vertexColors:true}),BOX=new T.BoxGeometry(1,1,1).toNonIndexed(),CYL=new T.CylinderGeometry(1,1,1,12).toNonIndexed(),CONE=new T.ConeGeometry(1,1,12).toNonIndexed(),DOME=new T.SphereGeometry(1,16,7,0,6.2832,0,1.5708).toNonIndexed();
export const M=(x,y,n,a,sx,sy,sz)=>new T.Matrix4().compose(new T.Vector3(x,y,-n),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a),new T.Vector3(sx,sy,sz));

function atakas(S,o){ // dome 26 m high and 18 m across, two 40 m minarets with one balcony each (published design figures)
  const y=o.b+o.h,q=o.rings[0],W='#f1ebdd',L='#7f8f98';S.add(CYL,M(o.x,y+3,o.y,0,9.4,7,9.4),W).add(DOME,M(o.x,o.b+17.4,o.y,0,9,8.6,9),L).add(CONE,M(o.x,o.b+27,o.y,0,.18,2.6,.18),'#d7a93c');S.add(CYL,M(o.x,o.b+13,o.y,0,9.05,9,9.05),W);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+.4,x=o.x+Math.cos(a)*10,n=o.y+Math.sin(a)*10;S.add(DOME,M(x,y+1.2,n,0,5,4.4,5),L).add(CYL,M(x,y,n,0,5.1,2.6,5.1),W)}
  const far=[...q].sort((a,b)=>Math.hypot(b[0]-o.x,b[1]-o.y)-Math.hypot(a[0]-o.x,a[1]-o.y)),p0=far[0],p1=far.find(p=>Math.hypot(p[0]-p0[0],p[1]-p0[1])>12&&Math.hypot(p[0]-p0[0],p[1]-p0[1])<60)||far[1];
  for(const p of[p0,p1]){const b=o.b;S.add(CYL,M(p[0],b+5,p[1],0,2,10,2),W).add(CYL,M(p[0],b+20,p[1],0,1.25,22,1.25),W).add(CYL,M(p[0],b+27,p[1],0,2.1,1.1,2.1),'#e4dccb').add(CYL,M(p[0],b+31,p[1],0,1,8,1),W).add(CONE,M(p[0],b+37,p[1],0,1.25,6,1.25),L)}}
export function extras(){
  const S=new Solid(),L=[];const seg=(...a)=>L.push(...a);
  for(const o of D.BL)if(o.ty===1){const r=o.rings[0];let R=1e9;for(let j=0;j<r.length;j++){const a=r[j],c=r[(j+1)%r.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l>.1)R=Math.min(R,Math.abs((c[0]-a[0])*(a[1]-o.y)-(a[0]-o.x)*(c[1]-a[1]))/l)}
    if(o.area<60)continue;if(o.name==='Nihal Atakaş Camii'){atakas(S,o);continue}R=clamp(R*.8,2,11);const y=o.b+o.h,q=r[0],mh=clamp(o.h+16+o.area*.012,22,42),mx=lerp(q[0],o.x,-.06),mn=lerp(q[1],o.y,-.06);
    S.add(CYL,M(o.x,y+.6,o.y,0,R*1.04,1.4,R*1.04),'#ece4cf').add(DOME,M(o.x,y+1.2,o.y,0,R,R*.82,R),'#5d8f9c').add(CONE,M(o.x,y+1.2+R*.82+.8,o.y,0,.15,1.8,.15),'#e0b040');
    S.add(CYL,M(mx,o.b+mh*.4,mn,0,1.15,mh*.8,1.15),'#f3ecdc').add(CYL,M(mx,o.b+mh*.66,mn,0,1.8,.9,1.8),'#e2d8c0').add(CYL,M(mx,o.b+mh*.84,mn,0,.85,mh*.1,.85),'#f3ecdc').add(CONE,M(mx,o.b+mh*.95,mn,0,1.05,mh*.14,1.05),'#5d8f9c')}
  const top=(x,y)=>H(x,y)+31;
  for(const e of D.EX){const a=e[1].map(v=>v/10);
    if(e[0]==='tower'){const[x,y]=a,b=H(x,y),z=-y;for(const[i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]]){seg(x+i*3,b,z+j*3,x+i*.8,b+22,z+j*.8,x+i*.8,b+22,z+j*.8,x,b+36,z);seg(x+i*3,b,z+j*3,x-j*1.9,b+11,z+i*1.9,x+i*1.9,b+11,z+j*1.9,x-j*.8,b+22,z+i*.8)}for(const h of[24,31])seg(x-6,b+h,z,x+6,b+h,z,x,b+h,z-6,x,b+h,z+6)}
    else if(e[0]==='line'){for(let i=2;i<a.length;i+=2){const[x0,y0,x1,y1]=[a[i-2],a[i-1],a[i],a[i+1]],l=Math.hypot(x1-x0,y1-y0);if(l<5)continue;const ox=-(y1-y0)/l,oy=(x1-x0)/l,h0=top(x0,y0),h1=top(x1,y1),n=Math.min(16,Math.ceil(l/25)+3);for(const o of[-5.5,0,5.5]){let pr;for(let k=0;k<=n;k++){const t=k/n,p=[lerp(x0,x1,t)+ox*o,lerp(h0,h1,t)-Math.min(12,l*.03)*4*t*(1-t)-(o?1:-4),-(lerp(y0,y1,t)+oy*o)];if(pr)seg(...pr,...p);pr=p}}}}
    else if(e[0]==='tank'){const h=a[3]?a[2]*2.6:clamp(a[2]*.9,6,15);S.add(CYL,M(a[0],H(a[0],a[1])+h/2,a[1],0,a[2],h,a[2]),'#eee9dc')}
    else if(e[0]==='ship'){const[x,y,,l]=a,t=e[1][2]/1000,w=l*.15,c=['#a33a2c','#24557f','#2f2f35'][Math.round(l)%3];S.box(x,-2,y,t,l*.86,l*.045+3,w,c).box(x+Math.cos(t)*l*.44,-2,y+Math.sin(t)*l*.44,t,l*.1,l*.045+4,w*.6,c).box(x-Math.cos(t)*l*.34,l*.03,y-Math.sin(t)*l*.34,t,l*.1,l*.1,w*.85,'#f7f3e8').box(x+Math.cos(t)*l*.05,l*.03,y+Math.sin(t)*l*.05,t,l*.6,l*.025,w*.8,'#c07a4a')}
    else if(e[0]==='pier'){let x=0,y=0;const p=[];for(let i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];p.push(new T.Vector2(x,y))}if(p.length>2){const g=new T.ExtrudeGeometry(new T.Shape(p),{depth:3.2,bevelEnabled:false});g.rotateX(-Math.PI/2);S.add(g,new T.Matrix4().makeTranslation(0,-1,0),'#cfc6b4')}}
    else if(e[0]==='coast'){for(let i=2;i<a.length;i+=2){const l=Math.hypot(a[i]-a[i-2],a[i+1]-a[i-1]);if(l<.3)continue;S.box((a[i]+a[i-2])/2,-1.5,(a[i+1]+a[i-1])/2,Math.atan2(a[i+1]-a[i-1],a[i]-a[i-2]),l+.6,3.5,1.6,'#d9ceb8')}}
    else if(e[0]==='minaret')0;else if(e[0]==='hood')hoods.push({x:a[0],y:a[1],n:e[2]});else if(e[0]==='spot')spots.push({x:a[0],y:a[1],n:e[2]})}
  G.fx.add(S.mesh());const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(L,3));G.fx.add(new T.LineSegments(g,new T.LineBasicMaterial({color:0x4a5560,transparent:true,opacity:.75})));
}

// ---------- trees, far away
export const treeCells=[];const TM=mat({vertexColors:true},{vHead:'uniform vec3 uWalk;',v:'if(distance(instanceMatrix[3].xz,uWalk.xy)<uWalk.z)transformed*=0.;'});
function blob(det,far){const s=new Solid(),r=rnd(5);const f=(x,y,z,w,h,c)=>{const g=new T.IcosahedronGeometry(1,det),p=g.attributes.position,j=new Map();for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(2)).join();if(!j.has(k))j.set(k,.84+r()*.3);const q=j.get(k);p.setXYZ(i,p.getX(i)*q,p.getY(i)*q,p.getZ(i)*q)}g.computeVertexNormals();s.add(g,new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion(),new T.Vector3(w,h,w)),c)};
  if(far){f(0,.62,0,.34,.38,'#6f9a4c');return s.geo()}
  s.add(CYL,M(0,.2,0,0,.025,.42,.025),'#7a6048').add(CYL,M(.05,.42,0,.0,.016,.2,.016),'#7a6048');f(0,.66,0,.27,.27,'#7aa652');f(.17,.56,.08,.19,.17,'#6b9848');f(-.15,.54,-.1,.2,.18,'#5f8d42');f(.02,.6,-.17,.17,.17,'#86b05a');f(-.08,.78,.08,.18,.16,'#8fb962');return s.geo()}
export function trees(list){
  const gn=blob(1),gf=blob(0,1),q=new T.Quaternion(),up=new T.Vector3(0,1,0),m=new T.Matrix4(),c=new T.Color();
  for(const[a,b,v]of list){const r=rnd(a*971+b*31+7),N=[],Pm=[];for(let i=0;i<v.length;i+=3){const x=a*500+v[i]/2,y=b*500+v[i+1]/2,h=v[i+2]*1.05+.6;let coast=false;if(H(x,y)<4)for(let k=0;k<8&&!coast;k++)coast=D.seaPx(x+Math.cos(k*.785)*70,y+Math.sin(k*.785)*70);(coast&&r()<.5?Pm:N).push([x,y,h,r()])}
    const all=[...N,...Pm];all.sort((p,q)=>p[3]-q[3]);const cell={x:a*500+250,y:b*500+250,far:null,near:[]};
    const mk=(g,l)=>{if(!l.length)return null;const im=new T.InstancedMesh(g,TM,l.length);l.forEach((t,i)=>{q.setFromAxisAngle(up,t[3]*6.283);const w=t[2]*(.85+((t[3]*7919)%1)*.4);m.compose(new T.Vector3(t[0],H(t[0],t[1])-.1,-t[1]),q,new T.Vector3(w,t[2],w));im.setMatrixAt(i,m);const k=(t[3]*104729)%1;im.setColorAt(i,c.setRGB(.78+k*.35,.86+k*.2,.72+((k*13)%1)*.3))});im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();G.trees.add(im);return im};
    cell.far=mk(gf,all);cell.n=all.length;cell.pts=[...N.map(t=>[...t,0]),...Pm.map(t=>[...t,1])];treeCells.push(cell)}
}

