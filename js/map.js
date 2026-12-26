// The big street map: drag to pan, pinch or wheel to zoom, tap to choose a place, then go there. Drawn from the same data as the model.
import {$,D,H,clamp,edges,edgesIn,near,edgeNear,hoods,hoodAt,walkable} from './core.js';
import {t} from './i18n.js';
let o=null,cx=0,cy=0,k=.6,pick=null,cv,g,w,h,dp,base=null,raf=0,ready=false;const P=new Map();let moved=0,pin=0;
const X=x=>w/2+(x-cx)*k,Y=y=>h/2-(y-cy)*k,ux=a=>cx+(a-w/2)/k,uy=b=>cy-(b-h/2)/k;
function sea(){base=document.createElement('canvas');base.width=1400;base.height=1440;const c=base.getContext('2d'),d=c.createImageData(1400,1440);for(let j=0;j<1440;j++)for(let i=0;i<1400;i++){const e=i*10-6995,n=7395-j*10,q=(j*1400+i)*4,s=D.wet(e,n),l=!s&&D.lawn(e,n);d.data[q]=s?116:l?212:236;d.data[q+1]=s?186:l?222:231;d.data[q+2]=s?212:l?184:216;d.data[q+3]=255}c.putImageData(d,0,0)}
const ask=()=>{if(!raf)raf=requestAnimationFrame(paint)};
function text(s,x,y,size,col,used,weight=600){g.font=`${weight} ${size}px "Instrument Sans",sans-serif`;const l=g.measureText(s).width/2+5;if(x+l<0||x-l>w||y<0||y>h||used.some(u=>Math.abs(u[0]-x)<u[2]+l&&Math.abs(u[1]-y)<size+4))return false;used.push([x,y,l]);g.lineWidth=4;g.strokeStyle='#fffdf6';g.strokeText(s,x,y);g.fillStyle=col;g.fillText(s,x,y);return true}
function paint(){raf=0;if(!o)return;g.setTransform(dp,0,0,dp,0,0);g.fillStyle='#74bad4';g.fillRect(0,0,w,h);g.imageSmoothingEnabled=true;g.drawImage(base,X(-7000),Y(7400),14000*k,14400*k);
  const R=Math.hypot(w,h)/2/k,vis=k>.16?edgesIn(cx,cy,R):edges;g.lineCap=g.lineJoin='round';
  if(k>.55){g.fillStyle='#d9b39c';g.beginPath();near(cx,cy,R+40,b=>{for(const r of b.rings){r.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.closePath()}});g.fill('evenodd')}
  for(const lay of[0,1]){for(const[a,b,wd,c]of[[10,15,1,'#c9b896'],[5,9,1,'#fff'],[2,4,1.2,'#ffd98a']]){if(k<.12&&a>4||k<.3&&a>9)continue;if(!lay&&(a>9||k<.3))continue;g.strokeStyle=lay?c:'#b9ad98';g.beginPath();let lw=0;for(const e of vis){if(e.c<a||e.c>b)continue;lw=Math.max(lw,2);e.p.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])))}g.lineWidth=(a>9?1.2:Math.max(a>4?.8:1.8,(a>4?6:10)*k*wd))+(lay?0:1.6);g.stroke()}}
  if(o.route){g.strokeStyle='#0a46a8';g.lineWidth=5;g.beginPath();o.route.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.stroke()}
  g.direction='ltr';g.textAlign='center';g.textBaseline='middle';const used=[];
  for(const s of o.pins){const a=X(s.x),b=Y(s.n);if(a<-9||a>w+9||b<-9||b>h+9)continue;g.fillStyle=s.k?'#ffd36b':'#f0502f';g.strokeStyle='#fffdf6';g.lineWidth=2;g.beginPath();g.arc(a,b,k>.3?6:4,0,7);g.fill();g.stroke()}
  if(k>.09)for(const q of hoods)text(q.n,X(q.x),Y(q.y),k>.4?16:13,'#4a3a2c',used,700);
  if(k>.55){const seen=new Set();for(const e of vis){if(e.n<0||e.c>8||e.L*k<50||seen.has(e.n))continue;const m=e.p[e.p.length>>1];if(text(D.NAMES[e.n],X(m[0]),Y(m[1]),12,'#2b3b52',used))seen.add(e.n)}}
  {const a=X(o.x),b=Y(o.y);g.save();g.translate(a,b);g.rotate(-o.yaw);g.fillStyle='#0a46a840';g.beginPath();g.moveTo(0,0);g.arc(0,0,42,-.5,.5);g.fill();g.fillStyle='#0a46a8';g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(0,0,9,0,7);g.fill();g.stroke();g.restore()}
  if(pick){const a=X(pick[0]),b=Y(pick[1]);g.fillStyle='#f0502f';g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.moveTo(a,b);g.bezierCurveTo(a-6,b-14,a-15,b-20,a-15,b-31);g.arc(a,b-31,15,Math.PI,0);g.bezierCurveTo(a+15,b-20,a+6,b-14,a,b);g.fill();g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(a,b-31,5,0,7);g.fill()}}
function size(){w=cv.clientWidth;h=cv.clientHeight;dp=Math.min(devicePixelRatio,2);cv.width=w*dp;cv.height=h*dp;ask()}
function zoom(f,a=w/2,b=h/2){const x=ux(a),y=uy(b);k=clamp(k*f,.035,5);cx=x-(a-w/2)/k;cy=y+(b-h/2)/k;keep()}
function keep(){cx=clamp(cx,-7000,7000);cy=clamp(cy,-7000,7400);ask()}
function choose(x,y){const e=x>-7000&&x<7000&&y>-7000&&y<7400&&edgeNear(x,y,walkable,400);if(!e){pick=null;$('bmn').textContent=t('No street near there. Tap closer to the town.');$('bmg').disabled=true;return ask()}
  const p=e.e.p,q=[...p].length&&(()=>{let i=1;while(i<e.e.s.length-1&&e.e.s[i]<e.s)i++;const a=p[i-1],b=p[i],l=e.e.s[i]-e.e.s[i-1]||1,u=(e.s-e.e.s[i-1])/l;return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]})();pick=q;const n=edgeNear(q[0],q[1],e=>e.n>=0&&e.c!==1,60),s=n&&n.d<18?D.NAMES[n.e.n]:t('Unnamed street'),d=hoodAt(q[0],q[1]);$('bmn').textContent=d?`${s}, ${d}`:s;$('bmg').disabled=false;ask()}
function wire(){ready=true;cv=$('bmc');g=cv.getContext('2d');const pos=e=>[e.offsetX,e.offsetY];
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);P.set(e.pointerId,pos(e));if(P.size===1)moved=0;else moved=99;pin=0};
  cv.onpointermove=e=>{const a=P.get(e.pointerId);if(!a)return;const b=pos(e);if(P.size===1){moved+=Math.hypot(b[0]-a[0],b[1]-a[1]);if(moved>7){cx-=(b[0]-a[0])/k;cy+=(b[1]-a[1])/k;keep()}}P.set(e.pointerId,b);if(P.size===2){const[p,q]=[...P.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]),m=[(p[0]+q[0])/2,(p[1]+q[1])/2];if(pin){cx-=(m[0]-pin[1])/k;cy+=(m[1]-pin[2])/k;zoom(d/pin[0],...m)}pin=[Math.max(d,8),...m]}};
  const up=e=>{if(!P.delete(e.pointerId))return;pin=0;if(e.type==='pointerup'&&!P.size&&moved<=7)choose(ux(e.offsetX),uy(e.offsetY))};cv.onpointerup=cv.onpointercancel=up;
  cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)),...pos(e))},{passive:false});
  $('bmi').onclick=()=>zoom(1.6);$('bmo').onclick=()=>zoom(1/1.6);$('bmh').onclick=()=>{cx=o.x;cy=o.y;k=Math.max(k,.6);ask()};$('bmx').onclick=()=>$('bmap').close();$('bmap').onclose=()=>{o=null;P.clear()};$('bmg').onclick=()=>{const q=pick,f=o.go;$('bmap').close();if(q)f(...q)};addEventListener('resize',()=>o&&size())}
export function bigMap(a){if(!ready)wire();if(!base)sea();o=a;cx=a.x;cy=a.y;k=.6;pick=null;P.clear();$('bmn').textContent=t('Tap the map to choose a place.');$('bmg').disabled=true;$('bmap').showModal();size()}
export const _test={choose:(x,y)=>choose(x,y),px:(x,y)=>[X(x),Y(y)]};
