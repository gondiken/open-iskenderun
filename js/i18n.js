// Languages. data/words.json has one line per text: [English, Turkish, Arabic]. English is the key and the fallback.
export const LANGS={en:['English','EN'],tr:['Türkçe','TR'],ar:['العربية','ع']};
const KEY='open-iskenderun-lang';
export let lang=document.documentElement.lang in LANGS?document.documentElement.lang:'en'; // set by the small script in index.html
const M={tr:new Map(),ar:new Map()};
export async function loadWords(){for(const[e,tr,ar]of await(await fetch('data/words.json')).json()){M.tr.set(e,tr);M.ar.set(e,ar)}}
export const missing=new Set();
// {0}, {1} are filled in order. In Arabic each is isolated, so Latin names and numbers keep their own direction
export const t=(s,...a)=>{let r=s;if(lang!=='en'){r=M[lang].get(s);if(!r){missing.add(s);r=s}}return a.length?r.replace(/\{(\d)\}/g,(_,i)=>lang==='ar'?`\u2068${a[i]}\u2069`:a[i]):r};
export const all=s=>[s,M.tr.get(s)||'',M.ar.get(s)||''].join(' ');
const loc=()=>({en:'en',tr:'tr',ar:'ar-u-nu-latn'})[lang];
export const fmt=(n,o)=>n.toLocaleString(loc(),o);
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const mon=m=>t(MON[m-1]);
export const day=d=>`${+d.slice(8)} ${mon(+d.slice(5,7))} ${d.slice(0,4)}`;
// text already in the page: remember the English once, then write the chosen language over it
const T=[],A=[],B=[];
export function collect(){for(const e of document.querySelectorAll('[data-w]'))B.push([e,e.dataset.w,e.innerHTML]);
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const s=n.data.trim();if(!/[A-Za-z]{2}/.test(s)||n.parentElement.closest('script,style,[data-w],[data-same]'))continue;T.push([n,s])}
  for(const e of document.querySelectorAll('[aria-label],[placeholder]'))for(const k of['aria-label','placeholder'])if(e.hasAttribute(k)&&!e.closest('[data-same]'))A.push([e,k,e.getAttribute(k)])}
export function paint(){const h=document.documentElement;h.lang=lang;h.dir=lang==='ar'?'rtl':'ltr';for(const[n,s]of T)n.data=t(s);for(const[e,k,s]of A)e.setAttribute(k,t(s));for(const[e,k,s]of B)e.innerHTML=lang==='en'?s:t(k)}
export function setLang(l){if(!(l in LANGS))return;lang=l;try{localStorage.setItem(KEY,l)}catch{}paint()}
