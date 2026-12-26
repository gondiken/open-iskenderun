// Free walking. You go where you look; streets only nudge you straight. Stop always stops, turning always turns.
import {$,D,H,clamp,lerp,wrap,at,edgesIn,edgeNear,project,walkable,blocked,nodes,edges,hoodAt,near} from './core.js';
import {cam,S,shadow,U} from './look.js';
import {dress,paving,reset,lampUniform,onRoad,life} from './street.js';
export const W={x:0,y:0,yaw:0,pitch:.02,v:0,go:false,fast:false,turn:null,hold:0,free:0,goal:null,route:null,ri:0,bob:0,joy:null};
export const keys=new Set();
const dirs=(x,y,r=11)=>{const L=[];for(const e of edgesIn(x,y,r)){if(!walkable(e))continue;const p=project(e,x,y);if(p.d>r)continue;for(const d of[1,-1]){const room=d>0?e.L-p.s:p.s;if(room<3)continue;const a=at(e,p.s+d*.5),b=at(e,p.s+d*Math.min(room,9));L.push({e,d,p,a:Math.atan2(b[1]-a[1],b[0]-a[0])})}}return L};
export function setGo(g){W.go=g;if(!g){W.v=0;W.goal=null}$('wg').textContent=g?'Stop':'Walk';$('wg').setAttribute('aria-pressed',g);S.redraw()}
export function turn(side){ // 1 left, -1 right. Near a corner, face the street on that side; otherwise turn an eighth.
  let best=null;for(const c of dirs(W.x,W.y,13)){const t=wrap(c.a-W.yaw)*side;if(t>.45&&t<2.5&&(!best||Math.abs(t-1.57)<Math.abs(best-1.57)))best=t}
  const from=W.turn!==null?W.turn:W.yaw;W.turn=W.turn===null&&best?W.yaw+best*side:from+side*Math.PI/4;W.free=.5;W.pitch=lerp(W.pitch,.02,.5);S.redraw()}
export const about=()=>{W.turn=W.yaw+Math.PI;W.free=.5;S.redraw()};
const free=(x,y)=>{if(x<-6990||x>6990||y<-6990||y>7390||D.seaPx(x,y)&&!onRoad(x,y,3))return false;return!blocked(x,y)};
function move(dx,dy){const r=.55,l=Math.hypot(dx,dy)||1,ux=dx/l*r,uy=dy/l*r;if(free(W.x+dx+ux,W.y+dy+uy)){W.x+=dx;W.y+=dy;return true}if(!free(W.x,W.y)){W.x+=dx;W.y+=dy;return true}
  if(Math.abs(dx)>1e-4&&free(W.x+dx+Math.sign(dx)*r,W.y)){W.x+=dx;return true}if(Math.abs(dy)>1e-4&&free(W.x,W.y+dy+Math.sign(dy)*r)){W.y+=dy;return true}return false}
export function drop(x,y,name){const n=edgeNear(x,y,e=>walkable(e)&&e.c<=10&&(name===undefined||e.n===name))||edgeNear(x,y,walkable,3000);if(!n)return false;const q=at(n.e,n.s);W.yaw=Math.atan2(q[3],q[2])+(n.s>n.e.L/2?Math.PI:0);const o=n.e.c<=7?n.e.w/2+.9:0;W.x=q[0]+Math.sin(W.yaw)*o;W.y=q[1]-Math.cos(W.yaw)*o;if(o&&blocked(W.x,W.y)){W.x=q[0];W.y=q[1]}W.pitch=.02;W.turn=W.goal=W.route=null;W.v=0;$('st').textContent='';reset();return true}
export function face(x,y){W.yaw=Math.atan2(y-W.y,x-W.x);W.free=1e9}
function steer(dt){ // gently line up with the street you are already facing
  if(W.route){const R=W.route;while(W.ri<R.length-1&&Math.hypot(R[W.ri][0]-W.x,R[W.ri][1]-W.y)<5)W.ri++;const t=R[W.ri];if(W.ri===R.length-1&&Math.hypot(t[0]-W.x,t[1]-W.y)<4){W.route=null;setGo(false);$('hd').textContent='You have arrived';return}aim(t[0],t[1],dt,3.2);return}
  let b=null;for(const c of dirs(W.x,W.y)){const k=Math.abs(wrap(c.a-W.yaw));const s=k+c.p.d*.05;if(k<.95&&(!b||s<b.s))b={...c,s}}if(!b)return;
  const e=b.e,q=at(e,b.p.s+b.d*7),o=e.c<=7&&e.c>=2?e.w/2+.85:0,l=[Math.sin(b.a),-Math.cos(b.a)];let tx=q[0]+l[0]*o,ty=q[1]+l[1]*o;if(o&&(blocked(tx,ty)||blocked(W.x+l[0]*.8+Math.cos(b.a)*2,W.y+l[1]*.8+Math.sin(b.a)*2))){tx=q[0]+l[0]*e.w*.25;ty=q[1]+l[1]*e.w*.25}aim(tx,ty,dt,2)}
const aim=(x,y,dt,k)=>{W.yaw+=wrap(Math.atan2(y-W.y,x-W.x)-W.yaw)*Math.min(1,dt*k)};
export function update(dt,t){
  const k=n=>keys.has(n),tl=(k('ArrowLeft')||k('q')?1:0)-(k('ArrowRight')||k('e')?1:0)+W.hold;
  if(tl){W.yaw+=tl*dt*1.5;W.turn=null;W.free=.7;W.goal=null}
  if(W.turn!==null){const d=W.turn-W.yaw,s=Math.sign(d)*Math.min(Math.abs(d),dt*(2.2+Math.abs(d)*5));W.yaw+=s;if(Math.abs(d)<.004){W.yaw=W.turn;W.turn=null}}
  let f=(k('ArrowUp')||k('w')?1:0)-(k('ArrowDown')||k('s')?1:0),s=(k('d')?1:0)-(k('a')?1:0);if(W.joy){f-=W.joy[1];s+=W.joy[0]}
  const sp=(W.fast||k('Shift'))?8:2.6;let gx=0,gy=0;
  if(f||s){W.goal=null;if(W.go)setGo(false);const l=Math.max(1,Math.hypot(f,s)),c=Math.cos(W.yaw),n=Math.sin(W.yaw);gx=(c*f+n*s)/l;gy=(n*f-c*s)/l}
  else if(W.goal){const d=Math.hypot(W.goal[0]-W.x,W.goal[1]-W.y);if(d<.6)W.goal=null;else{gx=(W.goal[0]-W.x)/d;gy=(W.goal[1]-W.y)/d}}
  else if(W.go){W.free-=dt;if(W.free<0)steer(dt);gx=Math.cos(W.yaw);gy=Math.sin(W.yaw)}
  const on=gx||gy;W.v=on?lerp(W.v,sp,Math.min(1,dt*8)):0;let moved=on&&move(gx*W.v*dt,gy*W.v*dt);if(on&&W.route&&W.go){const t=W.route[W.ri],d=Math.hypot(t[0]-W.x,t[1]-W.y);if(!moved||d>14){const k=Math.min(1,W.v*dt/Math.max(d,.01));W.x+=(t[0]-W.x)*k;W.y+=(t[1]-W.y)*k;moved=true}} // a mapped street sometimes clips a building outline
  if(on&&!moved){if(W.goal)W.goal=null;else if(W.go){W.stuck=(W.stuck||0)+dt;W.yaw+=dt*1.6;W.free=.3;if(W.stuck>4){setGo(false);W.stuck=0}}}else W.stuck=0;
  if(moved)W.bob+=W.v*dt;return on||tl||W.turn!==null}
export function view(sync){const e=onRoad(W.x,W.y),z=H(W.x,W.y)+(e?.03:.16);W.z=W.z===undefined||sync?z:lerp(W.z,z,.25);cam.position.set(W.x,W.z+1.66+Math.sin(W.bob*4.2)*.012*(W.v>0?1:0),-W.y);const cp=Math.cos(W.pitch);cam.lookAt(W.x+Math.cos(W.yaw)*cp*10,cam.position.y+Math.sin(W.pitch)*10,-(W.y+Math.sin(W.yaw)*cp*10));
  paving(W.x,W.y,sync);dress(W.x,W.y);lampUniform(W.x+Math.cos(W.yaw)*14,W.y+Math.sin(W.yaw)*14);shadow(W.x+Math.cos(W.yaw)*32,-(W.y+Math.sin(W.yaw)*32),68,W.z);label();mini()}
let lt=0;function label(){const n=performance.now();if(n-lt<300)return;lt=n;const e=edgeNear(W.x,W.y,e=>e.n>=0&&e.c!==1,60),a=e&&e.d<18?D.NAMES[e.e.n]:'Unnamed street';if($('st').textContent!==a)$('st').textContent=a;const d=['east','north-east','north','north-west','west','south-west','south','south-east'][((Math.round(W.yaw/(Math.PI/4))%8)+8)%8],h=hoodAt(W.x,W.y),s=`${h?'Near '+h+', f':'F'}acing ${d}`;if($('hd').textContent!==s)$('hd').textContent=s}
const c=$('mini').getContext('2d');let mt=0;
function mini(){const n=performance.now();if(n-mt<60)return;mt=n;const R=156,k=1.05;c.setTransform(1,0,0,1,0,0);c.fillStyle='#e6e4cf';c.fillRect(0,0,312,312);const X=x=>R+(x-W.x)*k,Y=y=>R-(y-W.y)*k;c.fillStyle='#6fb8d2';for(let i=-8;i<8;i++)for(let j=-8;j<8;j++)if(D.seaPx(W.x+i*20+10,W.y+j*20+10))c.fillRect(X(W.x+i*20)-1,Y(W.y+j*20+20)-1,23,23);
  c.lineCap='round';c.strokeStyle='#fff';for(const e of edgesIn(W.x,W.y,150)){c.lineWidth=Math.max(3,e.w*k*1.2);c.beginPath();e.p.forEach((p,i)=>i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1])));c.stroke()}
  c.fillStyle='#d58f6b';c.beginPath();near(W.x,W.y,175,o=>{o.rings[0].forEach((p,i)=>i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1])));c.closePath()});c.fill();
  if(W.route){c.strokeStyle='#0a46a8';c.lineWidth=6;c.beginPath();W.route.forEach((p,i)=>i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1])));c.stroke()}
  c.translate(R,R);c.rotate(-W.yaw);c.fillStyle='#0a46a833';c.beginPath();c.moveTo(0,0);c.arc(0,0,70,-.5,.5);c.fill();c.fillStyle='#f0502f';c.strokeStyle='#fff';c.lineWidth=4;c.beginPath();c.moveTo(20,0);c.lineTo(-13,13);c.lineTo(-6,0);c.lineTo(-13,-13);c.closePath();c.stroke();c.fill()}
