// Walking. You move only while you hold a key, a button or the stick, or after tapping a spot. Any new touch stops you.
// Nothing turns the view except you. The one exception is following a chosen route, which you start and can pause.
import {t,lang} from './i18n.js';
import * as T from 'three';
import {$,D,H,clamp,lerp,wrap,at,edgesIn,edgeNear,project,walkable,blocked,nodes,edges,hoodAt,near} from './core.js';
import {scene,cam,S,shadow,U} from './look.js';
import {dress,paving,reset,lampUniform,onRoad,life} from './street.js';
export const W={x:0,y:0,yaw:0,pitch:.02,v:0,go:false,goal:null,route:null,ri:0,bob:0,joy:null,pad:{f:0,t:0},look:0,gear:0};
// walk, run, cycle: metres per second on open ground
export const PACE=[3.6,9,19];const pace=()=>PACE[W.gear];
export const keys=new Set();
export const moving=()=>W.v>0||!!W.goal||W.go;
export function stop(){W.go=false;W.goal=null;W.v=0;ring.visible=false;W.onstop?.();S.redraw()}
export function follow(){if(W.route){W.go=true;W.goal=null;W.look=0;S.redraw()}}
const ring=new T.Mesh(new T.RingGeometry(.28,.4,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,fog:false,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}));ring.visible=false;ring.renderOrder=9;scene.add(ring);
export function walkTo(x,y){W.go=false;W.goal=[x,y];ring.position.set(x,H(x,y)+(onRoad(x,y)?.07:.21),-y);ring.visible=true;S.redraw()}
const free=(x,y)=>{if(x<-6990||x>6990||y<-6990||y>7390||D.wet(x,y)&&!onRoad(x,y,3)&&!onPath(x,y))return false;return!blocked(x,y)};
const onPath=(x,y)=>{for(const e of edgesIn(x,y,12))if(walkable(e)&&project(e,x,y).d<e.w/2+.6)return true;return false};
// walk, or slide along whatever is in the way at the smallest angle that is clear
const near1=(x,y,r)=>{for(let i=0;i<8;i++)if(!free(x+Math.cos(i*.785)*r,y+Math.sin(i*.785)*r))return true;return false};
function move(dx,dy){const l=Math.hypot(dx,dy);if(!l)return false;const r=near1(W.x,W.y,1.25)?.6:1.25;return step(dx,dy,l,r)||r>1&&step(dx*.5,dy*.5,l*.5,.6)||step(dx*.5,dy*.5,l*.5,.25)}
// nothing open in any direction: put the walker on the nearest street instead of leaving them wedged
function wedged(){for(let i=0;i<16;i++){const c=Math.cos(i*.3927),s=Math.sin(i*.3927);if(free(W.x+c*.8,W.y+s*.8)&&free(W.x+c*1.6,W.y+s*1.6))return false}return true}
function freeUp(){const e=edgeNear(W.x,W.y,walkable,3000);if(e){const q=at(e.e,e.s);W.x=q[0];W.y=q[1]}}
function step(dx,dy,l,r){if(!free(W.x,W.y)){W.x+=dx;W.y+=dy;return true}const a=Math.atan2(dy,dx);
  for(const t of[0,.3,-.3,.6,-.6,.9,-.9,1.2,-1.2,1.4,-1.4]){const c=Math.cos(a+t),n=Math.sin(a+t),k=l*Math.cos(t);if(free(W.x+c*(k+r),W.y+n*(k+r))&&free(W.x+c*k-n*r*.8,W.y+n*k+c*r*.8)&&free(W.x+c*k+n*r*.8,W.y+n*k-c*r*.8)){W.x+=c*k;W.y+=n*k;return true}}return false}
export function drop(x,y,name){const n=edgeNear(x,y,e=>walkable(e)&&e.c<=10&&(name===undefined||e.n===name))||edgeNear(x,y,walkable,3000);if(!n)return false;const q=at(n.e,n.s);W.yaw=Math.atan2(q[3],q[2])+(n.s>n.e.L/2?Math.PI:0);let o=n.e.c<=7?n.e.w/2+.9:0;if(n.e.c>4&&n.s>n.e.L/2)o=-o; // on small streets, the side without the poles
  W.x=q[0]+Math.sin(W.yaw)*o;W.y=q[1]-Math.cos(W.yaw)*o;if(o&&!free(W.x,W.y)){W.x=q[0];W.y=q[1]}W.pitch=.02;W.goal=W.route=null;W.go=false;W.v=0;ring.visible=false;$('st').textContent='';reset();return true}
export function face(x,y){W.yaw=Math.atan2(y-W.y,x-W.x)}
export function update(dt){
  const k=n=>keys.has(n),J=W.joy,tl=(k('ArrowLeft')||k('q')?1:0)-(k('ArrowRight')||k('e')?1:0)+W.pad.t;
  if(tl)W.yaw+=tl*dt*1.5;let jt=0;if(J){jt=-Math.sign(J[0])*Math.max(0,Math.abs(J[0])-.22)**1.4*2.3;W.yaw+=jt*dt}
  let f=(k('ArrowUp')||k('w')?1:0)-(k('ArrowDown')||k('s')?1:0)+W.pad.f,s=(k('d')?1:0)-(k('a')?1:0),sp=k('Shift')?PACE[Math.min(2,W.gear+1)]:pace();
  if(J){const y=-J[1];if(Math.abs(y)>.2){f=Math.sign(y);const a=(Math.abs(y)-.2)/.8;sp=1.2+(pace()*1.3-1.2)*a}}
  let gx=0,gy=0;const c=Math.cos(W.yaw),n=Math.sin(W.yaw);
  if(f||s){if(W.goal||W.go)stop();const l=Math.max(1,Math.hypot(f,s));gx=(c*f+n*s)/l;gy=(n*f-c*s)/l}
  else if(W.goal){const d=Math.hypot(W.goal[0]-W.x,W.goal[1]-W.y);if(d<.35)stop();else{gx=(W.goal[0]-W.x)/d;gy=(W.goal[1]-W.y)/d;sp=Math.min(W.gear?pace():6,2.6+d*(W.gear?.9:.12))}}
  else if(W.go&&W.route){const R=W.route;while(W.ri<R.length-1&&Math.hypot(R[W.ri][0]-W.x,R[W.ri][1]-W.y)<Math.max(3,W.v*.35))W.ri++;const t=R[W.ri],d=Math.hypot(t[0]-W.x,t[1]-W.y);if(W.ri===R.length-1&&d<4){W.route=null;W.arrived=true;stop()}else{gx=(t[0]-W.x)/d;gy=(t[1]-W.y)/d;sp=pace();W.look-=dt;const q=R[Math.min(W.ri+1,R.length-1)];if(W.look<0)W.yaw+=wrap(Math.atan2(q[1]-W.y,q[0]-W.x)-W.yaw)*Math.min(1,dt*(2.2+W.gear*1.6))}}
  const on=gx||gy;W.v=on?lerp(W.v,sp,Math.min(1,dt*(W.gear===2?4:10))):0;
  if(on){let ok;if(W.go){W.x+=gx*W.v*dt;W.y+=gy*W.v*dt;ok=true}else{const n=Math.max(1,Math.ceil(W.v*dt/.6));ok=false;for(let i=0;i<n;i++){if(!move(gx*W.v*dt/n,gy*W.v*dt/n))break;ok=true;if(W.goal&&Math.hypot(W.goal[0]-W.x,W.goal[1]-W.y)<.35)break}}if(ok){W.bob+=W.v*dt;W.jam=0}else if(W.goal)stop();else if((W.jam=(W.jam||0)+dt)>.35){W.jam=-6;if(wedged())freeUp();else W.onjam?.(!blocked(W.x+gx*2,W.y+gy*2)&&!blocked(W.x+gx,W.y+gy))}
    if(W.goal){const d=Math.hypot(W.goal[0]-W.x,W.goal[1]-W.y);W.best=Math.min(W.best??1e9,d);W.lag=d>W.best+.01?(W.lag||0)+dt:0;if(W.lag>.8)stop()}}
  else W.jam=0;
  if(!W.goal){W.best=1e9;W.lag=0}
  return!!(on||tl||jt)}
export function view(sync){const e=onRoad(W.x,W.y),z=H(W.x,W.y)+(e?.03:.16);W.z=W.z===undefined||sync?z:lerp(W.z,z,.25);cam.position.set(W.x,W.z+1.66+Math.sin(W.bob*4.2)*.012*(W.v>0?1:0),-W.y);const cp=Math.cos(W.pitch);cam.lookAt(W.x+Math.cos(W.yaw)*cp*10,cam.position.y+Math.sin(W.pitch)*10,-(W.y+Math.sin(W.yaw)*cp*10));
  paving(W.x,W.y,sync);dress(W.x,W.y);lampUniform(W.x+Math.cos(W.yaw)*14,W.y+Math.sin(W.yaw)*14);shadow(W.x+Math.cos(W.yaw)*32,-(W.y+Math.sin(W.yaw)*32),68,W.z);label();mini()}
let lt=0;function label(){const n=performance.now();if(n-lt<300&&W.lang===lang)return;W.lang=lang;lt=n;const e=edgeNear(W.x,W.y,e=>e.n>=0&&e.c!==1,60),a=e&&e.d<18?D.NAMES[e.e.n]:t('Unnamed street');if($('st').textContent!==a){$('st').textContent=a;W.onlabel?.(a)}const d=['east','north-east','north','north-west','west','south-west','south','south-east'][((Math.round(W.yaw/(Math.PI/4))%8)+8)%8],h=hoodAt(W.x,W.y),s=h?t('Near {0}, facing {1}',h,t(d)):t('Facing {0}',t(d));if($('hd').textContent!==s)$('hd').textContent=s}
const c=$('mini').getContext('2d');let mt=0;const mk=[];
function mini(){const n=performance.now();if(n-mt<60)return;mt=n;const R=156,k=1.05;c.setTransform(1,0,0,1,0,0);c.fillStyle='#e6e4cf';c.fillRect(0,0,312,312);const X=x=>R+(x-W.x)*k,Y=y=>R-(y-W.y)*k;c.fillStyle='#6fb8d2';const m0=Math.floor((W.x-150)/5)*5,n0=Math.floor((W.y-150)/5)*5;if(!mk[2]||Math.hypot(W.x-mk[0],W.y-mk[1])>4){mk[0]=W.x;mk[1]=W.y;mk[2]=[];for(let i=0;i<61;i++)for(let j=0;j<61;j++)if(D.wet(m0+i*5+2.5,n0+j*5+2.5))mk[2].push(m0+i*5,n0+j*5)}for(let i=0;i<mk[2].length;i+=2)c.fillRect(X(mk[2][i])-.5,Y(mk[2][i+1]+5)-.5,6.3,6.3);
  c.lineCap='round';c.strokeStyle='#fff';for(const e of edgesIn(W.x,W.y,150)){c.lineWidth=Math.max(3,e.w*k*1.2);c.beginPath();e.p.forEach((p,i)=>i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1])));c.stroke()}
  c.fillStyle='#d58f6b';c.beginPath();near(W.x,W.y,175,o=>{o.rings[0].forEach((p,i)=>i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1])));c.closePath()});c.fill();
  if(W.route){c.strokeStyle='#0a46a8';c.lineWidth=6;c.beginPath();W.route.forEach((p,i)=>i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1])));c.stroke()}
  c.translate(R,R);c.rotate(-W.yaw);c.fillStyle='#0a46a833';c.beginPath();c.moveTo(0,0);c.arc(0,0,70,-.5,.5);c.fill();c.fillStyle='#f0502f';c.strokeStyle='#fff';c.lineWidth=4;c.beginPath();c.moveTo(20,0);c.lineTo(-13,13);c.lineTo(-6,0);c.lineTo(-13,-13);c.closePath();c.stroke();c.fill()}
