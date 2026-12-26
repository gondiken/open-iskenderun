// What a building gets: sun on each side, the sea from each floor, and what is within a short walk.
import * as T from 'three';
import {D,H,clamp,sunAt,wrap} from './core.js';
import {S} from './look.js';
import {G2,raster,heightAt,clear,placesNear} from './tools.js';
const SIDE=['east','north-east','north','north-west','west','south-west','south','south-east'];
const BOX=o=>[Math.min(...o.rings[0].map(p=>p[0])),Math.min(...o.rings[0].map(p=>p[1])),Math.max(...o.rings[0].map(p=>p[0])),Math.max(...o.rings[0].map(p=>p[1]))];
// is the sun (or a line of sight) clear from x,y at height z above sea level?
function clearSun(x,y,z,s){const g=Math.hypot(s[0],s[2]);if(s[1]<=.02)return false;const ux=s[0]/g,uy=s[2]/g,k=s[1]/g;
  for(let d=1.5;d<140;d+=2){const v=heightAt(x+ux*d,y+uy*d);if(v>0&&H(x+ux*d,y+uy*d)+v>z+d*k)return false}
  for(let d=150;d<13000;d+=d<2000?60:200){const X=x+ux*d,Y=y+uy*d;if(Math.abs(X)>6990||Y<-6990||Y>7390)break;if(H(X,Y)>z+d*k)return false}return true}
function sides(o){const m=new Map(),r=o.rings[0];for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<1.5)continue;const n=Math.atan2(-(b[0]-a[0]),b[1]-a[1]),k=((Math.round(n/(Math.PI/2)-.0001-(sides.o||0))%4)+4)%4;const s=m.get(k)||m.set(k,{L:0,sx:0,sy:0,P:[]}).get(k);s.L+=L;s.sx+=Math.cos(n)*L;s.sy+=Math.sin(n)*L;const c=Math.max(1,Math.min(4,Math.round(L/6)));for(let j=0;j<c;j++){const t=(j+.5)/c;s.P.push([a[0]+(b[0]-a[0])*t+Math.cos(n)*.6,a[1]+(b[1]-a[1])*t+Math.sin(n)*.6,n,L/c])}}return[...m.values()].filter(s=>s.L>3).map(s=>({...s,a:Math.atan2(s.sy,s.sx)}))}
export function sunHours(o,floor,season){const z=o.b+Math.min(o.h-.6,floor*3.05+1.5),R=sides(o).map(s=>({name:SIDE[((Math.round(s.a/(Math.PI/4))%8)+8)%8],a:s.a,L:s.L,h:0,P:s.P}));for(let t=5;t<21;t+=.5){const s=sunAt(t,season);if(s[1]<=.02)continue;for(const q of R){let on=0,w=0;for(const[x,y,n,l]of q.P){w+=l;if(Math.cos(n)*s[0]+Math.sin(n)*s[2]>.05&&clearSun(x,y,z,s))on+=l}q.h+=.5*on/w}}return R.sort((a,b)=>b.L-a.L).slice(0,4).map(({P,...q})=>q)}
// directions in which open water is visible from the edge of the building at eye height
export function sea(o,floor){const eye=o.b+floor*3.05+1.6,N=120,out=[];for(let i=0;i<N;i++){const a=i/N*2*Math.PI,ux=Math.cos(a),uy=Math.sin(a);let mx=-9,hit=0;const x=o.x+ux*o.R*.7,y=o.y+uy*o.R*.7;let d=2;for(;d<9000;d+=d<300?2:d<1500?6:40){const X=x+ux*d,Y=y+uy*d;if(Math.abs(X)>6990||Y<-6990||Y>7390){break}if(D.seaPx(X,Y)){if(-eye/d>mx){hit=d;break}continue}const g=Math.max(0,H(X,Y)),v=near1(o,X,Y)?0:heightAt(X,Y);mx=Math.max(mx,(g+Math.max(0,v)-eye)/d)}out.push(hit)}return out}
const near1=(o,x,y)=>Math.hypot(x-o.x,y-o.y)<o.R*.7+1;
export const share=v=>v.filter(Boolean).length/v.length;
export function report(o){const b=BOX(o);raster(b[0]-1500,b[1]-1500,b[2]+1500,b[3]+1500);const top=Math.max(0,o.fl-1),v=[];for(let f=0;f<=top;f++)v.push(sea(o,f));const last=v[top],sets={};
  for(const k of['21 Jun','21 Mar','21 Dec']){let t=12;while(t<22&&sunAt(t,k)[1]>.012)t+=.02;const s=sunAt(t,k),a=Math.atan2(s[2],s[0]),i=Math.round(((a/(2*Math.PI))%1+1)%1*last.length)%last.length;sets[k]={t,over:!!last[i]}}
  // fan of sea view
  clear();const P=[],I=[],z=o.b+o.h+1;last.forEach((d,i)=>{if(!d)return;const w=Math.PI/last.length,a=i/last.length*2*Math.PI,k=P.length/3,q=Math.min(d+250,9000);P.push(o.x,z,-o.y);for(const e of[-w,w]){const X=o.x+Math.cos(a+e)*q,Y=o.y+Math.sin(a+e)*q;P.push(X,3,-Y)}I.push(k,k+1,k+2)});
  if(I.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);const m=new T.Mesh(g,new T.MeshBasicMaterial({color:0x2f8fff,transparent:true,opacity:.34,side:T.DoubleSide,depthWrite:false,depthTest:false,fog:false}));m.renderOrder=6;G2.add(m)}S.redraw();
  let first=-1;for(let f=0;f<=top;f++)if(share(v[f])>.012){first=f;break}
  return{top,first,sea:share(last),dist:Math.min(...last.filter(Boolean),1e9),sets,winter:sunHours(o,Math.floor(top/2),'21 Dec'),summer:sunHours(o,Math.floor(top/2),'21 Jun'),near:placesNear(o.x,o.y)}}
