// Data, ground height, street graph and spatial lookups. No drawing here.
// Local frame: metres from UTM 37N (247000, 4053000). In 3D: x = east, y = up, z = south.
export const $=i=>document.getElementById(i),BX=[-7000,-7000,7000,7400],D2R=Math.PI/180;
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const rnd=s=>{let a=(s*2654435761)>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
export const still=matchMedia('(prefers-reduced-motion:reduce)').matches,small=Math.min(innerWidth,innerHeight)<600;
export {fmt} from './i18n.js';
export const D={TR:null,BL:null,RD:null,NAMES:null,SIGNS:null,EX:null,TREES:null,SRV:null,CH:null,tiles:new Map(),seaPx:()=>false};
const SIZE={terrain:.5,buildings:3.58,roads:.76,names:.02,signs:.07,trees:1.3,extras:.02,services:.05,change:.01},tot=Object.values(SIZE).reduce((a,b)=>a+b)*1e6;let got=0;
export async function getJSON(n,count=true){
  const r=await fetch(`data/${n}.json`);if(!r.ok)throw Error(n+' '+r.status);if(!count)return r.json();
  const rd=r.body.getReader(),parts=[];
  for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;$('pb').style.width=Math.min(94,got/tot*94)+'%'}
  return JSON.parse(await new Blob(parts).text());
}
export const pause=()=>new Promise(r=>setTimeout(r));
// exactly the drawn terrain triangles
export function H(x,n){
  const TR=D.TR,u=clamp((x-TR.x0)/TR.step,0,TR.nx-1.001),v=clamp((TR.y1-n)/TR.step,0,TR.ny-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*TR.nx+i,d=TR.dm;
  const p=d[k],q=d[k+1],r=d[k+TR.nx],s=d[k+TR.nx+1];
  return(a+b<=1?p+(q-p)*a+(r-p)*b:s+(r-s)*(1-a)+(q-s)*(1-b))/10;
}
const unring=r=>{let x=0,y=0;const p=[];for(let j=0;j<r.length;j+=2){x+=r[j];y+=r[j+1];p.push([x/10,y/10])}return p};
export {unring};
// ---- buildings
export const cellB=new Map(),ck=(x,n)=>Math.floor(x/50)+','+Math.floor(n/50);
export function decodeBuildings(BL){
  for(let i=0;i<BL.length;i++){const r=BL[i],o={i,osm:r[0],date:r[1],kn:r[2],fl:r[3],h:r[4]/10,ty:r[5],fg:r[6],name:r[7]||'',rc:r[8],rings:[]};
    for(let k=9;k<r.length;k++){const p=unring(r[k]);let a=0;for(let j=0;j<p.length;j++){const q=p[(j+1)%p.length];a+=p[j][0]*q[1]-q[0]*p[j][1]}if((a<0)===(k===9))p.reverse();o.rings.push(p);if(k===9)o.area=Math.abs(a/2)}
    let cx=0,cy=0,b=1e9,R=0;for(const[x,y]of o.rings[0]){cx+=x;cy+=y;b=Math.min(b,H(x,y))}o.x=cx/o.rings[0].length;o.y=cy/o.rings[0].length;o.b=b-.05;for(const[x,y]of o.rings[0])R=Math.max(R,Math.hypot(x-o.x,y-o.y));o.R=R;
    o.sd=o.osm?parseInt(o.osm.slice(1))%251:i%251;o.dc=!o.date?0:o.date<202302?1:o.date<=202305?2:3;BL[i]=o;const c=ck(o.x,o.y);(cellB.get(c)||cellB.set(c,[]).get(c)).push(o)}
}
export const near=(x,n,r,f)=>{for(let a=Math.floor((x-r)/50);a<=Math.floor((x+r)/50);a++)for(let b=Math.floor((n-r)/50);b<=Math.floor((n+r)/50);b++)for(const o of cellB.get(a+','+b)||[])if(Math.hypot(o.x-x,o.y-n)<r)f(o)};
export function inside(o,x,y){let c=false;const r=o.rings[0];for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[d,e]=r[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c}
export const blocked=(x,y)=>{let h=null;near(x,y,75,o=>{if(!h&&Math.hypot(o.x-x,o.y-y)<=o.R&&inside(o,x,y))h=o});return h};
export function nearestB(x,y){let b=null,d=1e9;near(x,y,70,o=>{const r=o.rings[0];for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length],dx=q[0]-p[0],dy=q[1]-p[1],t=clamp(((x-p[0])*dx+(y-p[1])*dy)/(dx*dx+dy*dy||1),0,1),e=Math.hypot(p[0]+dx*t-x,p[1]+dy*t-y);if(e<d){d=e;b=o}}});return b}
export const hipped=o=>o.rings.length===1&&o.rings[0].length===4&&(o.fg&2)&&o.ty<4&&o.ty!==1&&o.area<420&&o.fl<6;
// ---- streets
export const edges=[],nodes=[],cellE=new Map();const ek=(x,n)=>Math.floor(x/100)+','+Math.floor(n/100);
export function at(e,d){d=clamp(d,0,e.L);let i=1;while(i<e.s.length-1&&e.s[i]<d)i++;const a=e.p[i-1],b=e.p[i],l=e.s[i]-e.s[i-1]||1,t=(d-e.s[i-1])/l;return[lerp(a[0],b[0],t),lerp(a[1],b[1],t),(b[0]-a[0])/l,(b[1]-a[1])/l]}
export function decodeRoads(RD){const snap=new Map(),node=(x,y)=>{const a=Math.round(x),b=Math.round(y);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const n=snap.get((a+i)+','+(b+j));if(n!==undefined&&Math.hypot(nodes[n].x-x,nodes[n].y-y)<1.3)return n}nodes.push({x,y,e:[]});snap.set(a+','+b,nodes.length-1);return nodes.length-1};
  for(const r of RD){const p=unring(r[4]),s=[0];for(let i=1;i<p.length;i++)s.push(s[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
    const e={c:r[0],w:r[1]/10,n:r[2],p,s,L:s.at(-1),id:edges.length};edges.push(e);if(e.c>1){e.a=node(...p[0]);e.b=node(...p.at(-1));nodes[e.a].e.push(e.id);nodes[e.b].e.push(e.id)}
    for(let d=0;d<=e.L+39;d+=40){const q=at(e,d),k=ek(q[0],q[1]);(cellE.get(k)||cellE.set(k,new Set).get(k)).add(e)}}}
export const walkable=e=>e.a!==undefined&&e.c!==14;
export function edgesIn(x,y,r){const S=new Set();for(let a=Math.floor((x-r)/100);a<=Math.floor((x+r)/100);a++)for(let b=Math.floor((y-r)/100);b<=Math.floor((y+r)/100);b++)for(const e of cellE.get(a+','+b)||[])S.add(e);return S}
export function project(e,x,y){let bd=1e9,s=0;for(let i=1;i<e.p.length;i++){const[p,q]=[e.p[i-1],e.p[i]],dx=q[0]-p[0],dy=q[1]-p[1],l=dx*dx+dy*dy||1,t=clamp(((x-p[0])*dx+(y-p[1])*dy)/l,0,1),d=Math.hypot(p[0]+dx*t-x,p[1]+dy*t-y);if(d<bd){bd=d;s=e.s[i-1]+t*Math.sqrt(l)}}return{e,d:bd,s}}
export function edgeNear(x,y,ok=()=>true,R=400){for(let r=60;;r*=2.5){let b=null;for(const e of edgesIn(x,y,r))if(ok(e)){const q=project(e,x,y);if(!b||q.d<b.d)b=q}if(b&&b.d<=r||r>=R)return b}}
// ---- WGS84 from UTM 37N
export function lonlat(x,y){const E=(x+247000-5e5)/.9996,N=(y+4053000)/.9996,a=6378137,e=.00669438,e1=(1-Math.sqrt(1-e))/(1+Math.sqrt(1-e)),mu=N/(a*(1-e/4-3*e*e/64-5*e**3/256)),p=mu+(1.5*e1-27*e1**3/32)*Math.sin(2*mu)+(21*e1*e1/16)*Math.sin(4*mu)+(151*e1**3/96)*Math.sin(6*mu),s=Math.sin(p),c=Math.cos(p),t=s/c,ep=e/(1-e),C1=ep*c*c,n=a/Math.sqrt(1-e*s*s),r=a*(1-e)/(1-e*s*s)**1.5,d=E/n;
  return[39+(d-(1+2*t*t+C1)*d**3/6)/c/D2R,(p-n*t/r*(d*d/2-(5+3*t*t+10*C1)*d**4/24))/D2R]}
// ---- places
export const spots=[],hoods=[];
export function hoodAt(x,y){let b='',d=1e9;for(const h of hoods){const e=Math.hypot(h.x-x,h.y-y);if(e<d&&h.n!=='İskenderun'){d=e;b=h.n}}return b}
export const fold=s=>s.toLocaleLowerCase('tr').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f]/g,'').replace(/ة/g,'ه').replace(/ى/g,'ي');
// ---- sun over İskenderun, local time UTC+3
export function sunAt(hour,season){const dec={'21 Jun':23.44,'21 Mar':0,'21 Dec':-23.44}[season]*D2R,ph=36.587*D2R,h=(hour-12.59)*15*D2R,y=Math.sin(ph)*Math.sin(dec)+Math.cos(ph)*Math.cos(dec)*Math.cos(h);
  return[-Math.cos(dec)*Math.sin(h),y,Math.cos(ph)*Math.sin(dec)-Math.sin(ph)*Math.cos(dec)*Math.cos(h)]} // east, up, north
