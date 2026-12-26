"""Pavement, kerbs and crossings as real shapes, plus services for the walking tools. Run after 3_build.py."""
import json,sys,numpy as np,shapely,collections as C,pyarrow.parquet as pq,re
from shapely.geometry import LineString,Polygon,box,Point
from shapely.ops import unary_union,linemerge
from shapely.strtree import STRtree
from pyproj import Transformer
OUT=sys.argv[1];TS=400
def load(n):return json.load(open(f'{OUT}/{n}.json'))
def un(a):
    p=np.cumsum(np.array(a,float).reshape(-1,2),axis=0)/10;return p
RD=load('roads');BL=load('buildings');NAMES=load('names')
blds=[Polygon(un(r[8])).buffer(0) for r in BL];bt=STRtree(blds)
E=[(r[0],r[1]/10,r[2],un(r[4])) for r in RD];L=[LineString(e[3]) for e in E];lt=STRtree(L)
node=C.defaultdict(list)
for i,e in enumerate(E):
    if e[0]<1:continue
    for k in(0,-1):node[tuple(np.round(e[3][k]).astype(int))].append((i,k))
def ring(r):
    a=np.round(np.array(r.coords)[:-1,:2]*10).astype(int);return [int(v) for v in np.vstack([a[:1],np.diff(a,axis=0)]).ravel()]
def line(r):
    a=np.round(np.array(r.coords)[:,:2]*10).astype(int);return [int(v) for v in np.vstack([a[:1],np.diff(a,axis=0)]).ravel()]
def polys(g,m=.8):return [p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>m]
def pk(g,m=.8):return [[ring(p.exterior)]+[ring(h) for h in p.interiors if Polygon(h).area>.5] for p in polys(g,m)]
ex=load('extras');coast=[LineString(np.array(e[1]).reshape(-1,2)/10) for e in ex if e[0]=='coast']
tiles=[];stat=C.Counter()
for tx in range(-7000,7000,TS):
    for ty in range(-7000,7400,TS):
        T=box(tx,ty,tx+TS,ty+TS);q=T.buffer(14);ids=[i for i in lt.query(q) if E[i][0]>=1]
        if not ids:continue
        drive=[L[i].buffer(E[i][1]/2,quad_segs=5) for i in ids if E[i][0]<=9]
        paths=[L[i].buffer(max(E[i][1],1.8)/2,quad_segs=3) for i in ids if E[i][0] in(10,11,12,15)]
        dirt=[L[i].buffer(E[i][1]/2,quad_segs=3) for i in ids if E[i][0] in(13,14)]
        side=[L[i].buffer(E[i][1]/2+(3.0 if E[i][0] in(2,3) else 2.4 if E[i][0]==4 else 1.7),quad_segs=5) for i in ids if 2<=E[i][0]<=7]
        bi=bt.query(q);b=unary_union([blds[i] for i in bi]) if len(bi) else Polygon()
        dense=b.area/q.area
        R=unary_union(drive).buffer(1.6,quad_segs=4).buffer(-1.6,quad_segs=4) if drive else Polygon()
        W=unary_union(side+paths) if side or paths else Polygon()
        if dense>.12 and side:   # close the narrow strips between pavement and shopfront
            W=W.union(b.buffer(2.6).intersection(unary_union(side).buffer(2.6)))
        W=W.difference(R).difference(b).buffer(-.25).buffer(.25)
        D=unary_union(dirt).difference(R).difference(W) if dirt else Polygon()
        kb=R.boundary.intersection(W.buffer(.06)).intersection(T) if not R.is_empty else Polygon()
        ks=[l for l in getattr(linemerge(kb) if kb.geom_type=='MultiLineString' else kb,'geoms',[kb]) if l.geom_type=='LineString' and l.length>.6]
        # painted crossings where a main street meets others
        cr=[]
        for (nx,ny),es in node.items():
            if not(tx<=nx<tx+TS and ty<=ny<ty+TS) or len(es)<3:continue
            if not any(E[i][0] in(2,3,4) for i,_ in es):continue
            for i,k in es:
                c,w,_,p=E[i]
                if c not in(2,3,4,5,6) or L[i].length<22 or w<5:continue
                s=8.5 if k==0 else L[i].length-8.5;a=L[i].interpolate(s);z=L[i].interpolate(s+.5)
                cr.append([round(a.x*10),round(a.y*10),round(float(np.arctan2(z.y-a.y,z.x-a.x))*1000),round(w*10)])
        t=[tx,ty,pk(R.intersection(T).simplify(.06)),pk(W.intersection(T).simplify(.06)),pk(D.intersection(T).simplify(.1)),[line(l.simplify(.06)) for l in ks],cr]
        stat['cross']+=len(cr);tiles.append(t)
open(OUT+'/streets.json','w').write('[\n'+',\n'.join(json.dumps(t,separators=(',',':')) for t in tiles)+'\n]')
print('tiles',len(tiles),stat)
# ---- services
Tr=Transformer.from_crs(4326,32637,always_xy=True).transform
def loc(b):return shapely.transform(shapely.from_wkb(b),lambda a:np.column_stack(Tr(a[:,0],a[:,1]))-[247000,4053000])
KIND={'pharmacy':['pharmacy_and_drug_store','pharmacy'],'grocery':['grocery_store','convenience_store','food_and_beverage_store','supermarket'],'bank':['bank_or_credit_union','atm'],'school':['elementary_school','middle_school','high_school','school','education','place_of_learning'],'health':['hospital','clinic','medical_center','emergency_room','healthcare_location'],'mosque':['mosque','muslim_place_of_worship'],'cafe':['cafe','coffee_shop']}
inv={v:k for k,l in KIND.items() for v in l};out=[];cc=C.Counter()
P=pq.read_table('raw/place.parquet').to_pylist()
print('cats',[c for c in C.Counter(r['basic_category'] for r in P).most_common(140) if re.search('school|hosp|clin|medic|health|mosq|wors|relig|groc|market|pharm|park|bus|trans',c[0] or '')])
fold=lambda s:s.replace('İ','i').replace('I','ı').lower()
fr=box(-7000,-7000,7000,7400)
for r in P:
    n=(r['names'] or {}).get('primary') or '';f=fold(n);k=inv.get(r['basic_category'])
    if re.search(r'\bcami|mescid',f):k='mosque'
    elif re.search(r'eczane',f):k='pharmacy'
    elif re.search(r'(\ba101\b|\bbi̇?m\b|şok market|migros|carrefour|market\b)',f) and r['basic_category'] not in('real_estate_service',):k='grocery'
    elif k=='school' and not re.search('okul|lise|kolej|anaokul|school|kreş',f):k=None
    elif k=='health' and not re.search('hastane|sağlık|tıp|klinik|poliklinik|hospital|aile',f):k=None
    if re.search('hastane',f) and not re.search('veteriner|cafe|büfe',f):k='health'
    if not k or r['confidence']<.5:continue
    p=loc(r['geometry'])
    if fr.contains(p):out.append((k,p.x,p.y,n))
for lay,cl,k in(('land_use',{'park','playground'},'park'),('land_use',{'school'},'school'),('land_use',{'hospital','clinic'},'health'),('building',{'mosque'},'mosque'),('building',{'school'},'school'),('building',{'hospital'},'health'),('infrastructure',{'bus_stop','bus_station'},'bus')):
    for r in pq.read_table(f'raw/{lay}.parquet').to_pylist():
        if r['class'] in cl:
            g=loc(r['geometry']);
            if k=='park' and g.area<400:continue
            c=g.representative_point() if g.geom_type!='Point' else g
            if fr.contains(c):out.append((k,c.x,c.y,((r['names'] or {}).get('primary') if r.get('names') else '') or ''))
keep=[]
for k,x,y,n in out:
    if any(a[0]==k and np.hypot(a[1]-x,a[2]-y)<(70 if k in('park','school','health','mosque') else 12) for a in keep):continue
    keep.append((k,x,y,n));cc[k]+=1
open(OUT+'/services.json','w').write('[\n'+',\n'.join(json.dumps([k,round(x*10),round(y*10),n[:60]],ensure_ascii=False,separators=(',',':')) for k,x,y,n in keep)+'\n]');print(cc)
