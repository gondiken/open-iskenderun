"""Turn the raw downloads into the page's data files. Run in a folder holding raw/."""
import json,re,numpy as np,shapely,pyarrow.parquet as pq,collections as C,sys
from scipy import ndimage as N
from shapely.strtree import STRtree
from shapely.geometry import box,LineString,Point
from shapely.ops import unary_union,substring
from pyproj import Transformer
from PIL import Image,ImageDraw,ImageFilter
OUT=sys.argv[1]
T=Transformer.from_crs(4326,32637,always_xy=True).transform
OX,OY=247000,4053000                 # local origin, UTM 37N metres
BX=(-7000,-7000,7000,7400)           # local bounds
W,H=BX[2]-BX[0],BX[3]-BX[1]; frame=box(*BX)
rng=np.random.default_rng(7)
R=lambda n:pq.read_table(f'raw/{n}.parquet').to_pylist()
def loc(b):
    return shapely.transform(shapely.make_valid(shapely.from_wkb(b)),lambda a:np.column_stack(T(a[:,0],a[:,1]))-[OX,OY])
nm=lambda r:(r['names'] or {}).get('primary') if r.get('names') else None
def ras(a): # 10 m raster on 239000,4062000 -> crop to frame
    x=int((BX[0]+OX-239000)/10);y=int((4062000-(BX[3]+OY))/10);return a[...,y:y+H//10,x:x+W//10]
def dump(n,rows):
    open(f'{OUT}/{n}.json','w').write('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in rows)+'\n]');print(n,len(rows))
def polys(g):
    if g.is_empty:return []
    return [p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>1]
def ring(r,s=10):
    a=np.round(np.array(r.coords)[:-1,:2]*s).astype(int);return [int(v) for v in np.vstack([a[:1],np.diff(a,axis=0)]).ravel()]
# ---- sea
ocean=unary_union([loc(r['geometry']) for r in R('water') if r['class'] in('ocean',)]).intersection(frame)
print('ocean km2',ocean.area/1e6)
# ---- buildings
raw=[r for r in R('building')]
G=[loc(r['geometry']) for r in raw];B=[];
for r,g in zip(raw,G):
    for p in polys(g)[:1]:
        if p.area<12 or not frame.contains(p):continue
        q=p.simplify(.35);B.append((r,shapely.geometry.polygon.orient(q if q.geom_type=='Polygon' and q.area>8 else p)))
print('buildings',len(B))
geo=[b[1] for b in B];cx=np.array([g.centroid.x for g in geo]);cy=np.array([g.centroid.y for g in geo]);ar=np.array([g.area for g in geo])
ix=((cx-BX[0])/10).astype(int);iy=((BX[3]-cy)/10).astype(int)
D=np.zeros((H//10,W//10),'f4');np.add.at(D,(iy,ix),ar);dens=N.uniform_filter(D,15)/100
btree=STRtree(geo)
# ---- terrain, 40 m, city smoothed because radar elevation includes roofs
t=ras(np.load('raw/terr.npy')).astype('f4')
urb=N.gaussian_filter(np.clip(dens*6,0,1),8);z=N.gaussian_filter(N.percentile_filter(t,30,9),7)*urb+N.gaussian_filter(t,2.)*(1-urb)
sm=Image.new('L',(W//5,H//5),0);dr=ImageDraw.Draw(sm);px=lambda c,s=5:[((x-BX[0])/s,(BX[3]-y)/s) for x,y in np.array(c)[:,:2]]
for p in polys(ocean):
    dr.polygon(px(p.exterior.coords),fill=255)
    for h in p.interiors:dr.polygon(px(h.coords),fill=0)
sea=np.array(sm.resize((W//10,H//10),Image.BOX))/255
z=np.maximum(z,1.8);dist=N.distance_transform_edt(sea<.5);k=np.clip(dist/14,0,1);z=1.8*(1-k)+z*k
S=40;gy,gx=np.mgrid[BX[3]:BX[1]-1:-S,BX[0]:BX[2]+1:S]
zg=N.map_coordinates(z,[(BX[3]-gy)/10-.5,(gx-BX[0])/10-.5],order=1,mode='nearest')
json.dump(dict(x0=BX[0],y1=BX[3],step=S,nx=zg.shape[1],ny=zg.shape[0],dm=[int(v) for v in np.round(zg*10).ravel()]),open(OUT+'/terrain.json','w'),separators=(',',':'));print('terrain',zg.shape,zg.min(),zg.max())
# ---- streets: split at connectors to give a walkable graph
WID=dict(motorway=10,trunk=9,primary=9,secondary=8.5,tertiary=7,residential=5.6,unclassified=5.6,living_street=4.6,unknown=4.5,service=3.6,pedestrian=6,footway=2,cycleway=2.2,path=1.6,track=3,steps=2)
CL=list(WID);roads=[];names=[];nid={}
for r in R('segment'):
    if r['subtype'] not in('road','rail'):continue
    g=loc(r['geometry']);
    if g.geom_type!='LineString' or not g.intersects(frame):continue
    L=g.length;c=r['class'];n=nm(r);
    if L<2:continue
    cuts=sorted({0.,1.,*[k['at'] for k in (r['connectors'] or [])]}) if r['subtype']=='road' else [0.,1.]
    br=any('is_bridge' in (f['values'] or []) for f in (r.get('road_flags') or []))
    if n and n not in nid:nid[n]=len(names);names.append(n)
    for a,b in zip(cuts,cuts[1:]):
        s=substring(g,a*L,b*L)
        if s.length<1 or not frame.contains(s):continue
        s=s.simplify(.4)
        if r['subtype']=='rail':roads.append([-1,1.7*10,-1,0,s]);continue
        w=WID.get(c,4.5);ts=np.linspace(.12,.88,max(3,int(s.length/12)));P=shapely.line_interpolate_point(s,ts,normalized=True)
        d=shapely.distance(P,btree.geometries.take(btree.nearest(P)));cl=np.percentile(d,15)
        if c not in('motorway','trunk'):w=max(2.2 if w<4 else 3.2,min(w,2*(cl-.4)))
        roads.append([CL.index(c) if c in CL else 9,round(w*10),nid.get(n,-1),int(br),s])
rl=[r[4] for r in roads];rtree=STRtree(rl)
def path(l):
    a=np.round(np.array(l.coords)[:,:2]*10).astype(int);return [int(v) for v in np.vstack([a[:1],np.diff(a,axis=0)]).ravel()]
dump('roads',[[a,b,c,d,path(l)] for a,b,c,d,l in roads]);dump('names',names)
# ---- land use, landmarks
LU=[(r,loc(r['geometry']).intersection(frame)) for r in R('land_use')]
ind=unary_union([g for r,g in LU if r['class'] in('industrial','commercial','military')]);shapely.prepare(ind)
# ---- places on facades
KEEP=dict(food='restaurant casual_eatery cafe coffee_shop fast_food_restaurant bar bakery food_and_beverage_store convenience_store grocery_store dessert_shop',shop='fashion_and_apparel_store hardware_home_and_garden_store electronics_store shopping flowers_and_gifts_store shopping_mall furniture_store specialty_store jewelry_store books_music_and_video_store',care='pharmacy_and_drug_store hospital',money='bank_or_credit_union',stay='hotel')
cat={v:i for i,(k,s) in enumerate(KEEP.items()) for v in s.split()};signs=[];used=C.Counter();shop=set();seen=set()
for r in sorted(R('place'),key=lambda r:-r['confidence']):
    c=cat.get(r.get('basic_category'));n=nm(r)
    if c is None or r['confidence']<.6 or not n or len(n)>34 or n in seen:continue
    p=loc(r['geometry']);
    if not frame.contains(p):continue
    i=int(btree.nearest(p));g=geo[i]
    if g.distance(p)>18:continue
    e=np.array(g.exterior.coords)[:,:2];best=None
    for a,b in zip(e,e[1:]):
        l=np.hypot(*(b-a))
        if l<3.5:continue
        m=(a+b)/2;nrm=np.array([(b-a)[1],-(b-a)[0]])/l;q=Point(m+nrm*3);d=rl[rtree.nearest(q)].distance(q)
        if best is None or d-min(l,12)*.2<best[0]:best=(d-min(l,12)*.2,d,a,b,l)
    if best is None or best[1]>22:continue
    _,_,a,b,l=best;slot=used[i];mx=max(1,int(l//4.2))
    if slot>=mx:continue
    used[i]+=1;w=min(l/mx-.3,6.5);m=a+(b-a)*((slot+.5)/mx);seen.add(n);shop.add(i)
    signs.append([round(m[0]*10),round(m[1]*10),round(float(np.arctan2(*(b-a)[::-1]))*1000),round(w*10),c,n])
dump('signs',signs)
# ---- building attributes
s22=ras(np.load('raw/s2_2022.npy')).astype(float);red=(s22[0]/(s22.sum(0)+1))[iy,ix]
ctr=np.array([T(36.1655,36.5885)[0]-OX,T(36.1655,36.5885)[1]-OY]);dc=np.hypot(cx-ctr[0],cy-ctr[1]);dn=dens[iy,ix]
near=rtree.nearest(shapely.points(cx,cy));mainr=np.array([roads[i][0] in(1,2,3,4) and rl[i].distance(Point(x,y))<28 for i,x,y in zip(near,cx,cy)])
TY=dict(mosque=1,religious=1,school=2,education=2,university=2,kindergarten=2,hospital=3,medical=3,industrial=4,warehouse=4,greenhouse=5,agricultural=5,church=6,cathedral=6,chapel=6)
rows=[];cnt=C.Counter()
for i,(r,g) in enumerate(B):
    A=ar[i];n=nm(r);ty=TY.get(r['class'],TY.get(r['subtype'],0));low=(n or '').lower().replace('i̇','i')
    if re.search(r'şadırvan|abdest',low):ty=0
    elif re.search(r'\bcami',low):ty=1
    elif re.search('kilise|katedral',low):ty=6
    if ty==0 and A>700 and ind.contains(g.centroid):ty=4
    u=rng.random()
    if r['height'] and r['height']>=2:h=r['height'];fl=max(1,round(h/3.1));kn=2
    elif r['num_floors']:fl=r['num_floors'];h=fl*3.05+.6;kn=1
    else:
        kn=0;core=np.clip(1.25-dc[i]/2600,0,1)*np.clip(dn[i]*3.2,0,1)
        f=(1+(A>75)*(.6+u)+core*(A>95)*(2.2+2*u)+mainr[i]*(A>110)*(.8+.8*u)+(A>260)*.6)
        if A<45:f=1
        if ty==4 or A>1500:f=2
        if ty in(1,6):f=2.4
        if ty in(2,3):f=3+u
        if ty==5:f=1
        fl=max(1,int(round(f)));fl=min(fl,7);h=fl*3.05+.6
        if ty==4:h=6.5+3*u
    s=r['sources'][0];osm=s['dataset']=='OpenStreetMap';m=re.match(r'([wrn])(\d+)',s['record_id'] or '') if osm else None
    date=int((s['update_time'] or '0').replace('-','')[:6] or 0) if osm else 0
    cnt[(kn,'q' if 202302<=date<=202305 else 'pre' if 0<date<202302 else 'post' if date else 'none')]+=1
    fg=(1 if i in shop or (mainr[i] and dn[i]>.24 and A>70) else 0)|(2 if red[i]>.385 else 0)
    rows.append((int((cx[i]+7000)//500)*100+int((cy[i]+7000)//500),[m[0] if m else 0,date,kn,fl,round(h*10),ty,fg,n or 0,*[ring(x) for x in [g.exterior,*[k for k in g.interiors if shapely.Polygon(k).area>15]]]]))
rows.sort(key=lambda r:r[0]);dump('buildings',[r[1] for r in rows]);print(cnt,'red',np.mean(red>.385))
# ---- trees from 1 m canopy heights
ch=np.load('raw/chm.npy')[0].astype('f4');x0=int((BX[0]+OX-239000)/2);y0=int((4062000-BX[3]-OY)/2);ch=ch[y0:y0+H//2,x0:x0+W//2]
pk=(N.maximum_filter(ch,5)==ch)&(ch>=3);yy,xx=np.where(pk);X=BX[0]+xx*2+rng.random(len(xx))*2;Y=BX[3]-yy*2-rng.random(len(xx))*2;hh=ch[yy,xx]
ur=N.maximum_filter((D>0).astype('u1'),13)[(yy//5).clip(0,H//10-1),(xx//5).clip(0,W//10-1)]>0;print('peaks',len(X),'urban',ur.sum())
keep=np.where(ur,rng.random(len(X))<min(1,110000/ur.sum()),rng.random(len(X))<30000/(~ur).sum());X,Y,hh=X[keep],Y[keep],hh[keep]
P=shapely.points(X,Y);bad=np.zeros(len(P),bool);bad[btree.query(P,predicate='dwithin',distance=1.)[0]]=1
q=rtree.query(P,predicate='dwithin',distance=2.6)[0];bad[q]=1;bad|=shapely.contains_xy(ocean,X,Y);X,Y,hh=X[~bad],Y[~bad],hh[~bad]
o=np.lexsort((Y//500,X//500));cells=C.defaultdict(list)
for i in o:cells[(int(X[i]//500),int(Y[i]//500))]+=[round((X[i]-X[i]//500*500)*2),round((Y[i]-Y[i]//500*500)*2),int(min(hh[i],22))]
dump('trees',[[a,b,v] for (a,b),v in cells.items()]);print('trees',len(X))
# ---- extras: power, tanks, piers, coast, water, ships, rail stations, spots
ex=[];I=R('infrastructure');xy=lambda g:[round(g.x*10),round(g.y*10)]
for r in I:
    g=loc(r['geometry']);c=r['class']
    if not g.intersects(frame):continue
    if c=='power_tower':ex.append(['tower',xy(g)])
    elif c=='power_line' and g.geom_type=='LineString':
        for l in getattr(g.intersection(frame),'geoms',[g.intersection(frame)]):ex.append(['line',[round(v*10) for p in l.coords for v in p[:2]]])
    elif c in('storage_tank','silo'):
        k=g.centroid;ex.append(['tank',xy(k)+[round(np.sqrt(g.area/np.pi)*10),1 if c=='silo' else 0]])
    elif c=='pier':
        for p in polys(g if g.area>1 else g.buffer(3,cap_style=2)):ex.append(['pier',ring(p.exterior)])
    elif c=='minaret':ex.append(['minaret',xy(g)])
for p in polys(ocean):
    for rg in [p.exterior,*p.interiors]:
        a=np.array(LineString(rg.coords).simplify(.8).coords);run=[]
        for q in a:
            if abs(q[0]-BX[0])<1 or abs(q[0]-BX[2])<1 or abs(q[1]-BX[1])<1 or abs(q[1]-BX[3])<1:
                if len(run)>1:ex.append(['coast',[round(v*10) for p2 in run for v in p2]])
                run=[]
            else:run.append(q)
        if len(run)>1:ex.append(['coast',[round(v*10) for p2 in run for v in p2]])
ld=frame.difference(ocean)   # moles and breakwaters are too thin for the 5 m mask, so draw them as solids
for p in polys(ld.difference(ld.buffer(-9).buffer(11)).buffer(-.4).buffer(.4)):
    if p.area>120 and p.length/2>25 and p.within(ocean.buffer(26)):ex.append(['pier',ring(p.simplify(.5).exterior)])
br=s22.sum(0);bg=N.median_filter(br,25);open_=N.binary_erosion(sea>.99,iterations=12);lab,nn=N.label((br-bg>110)&open_,np.ones((3,3)));ns=0
for i in range(1,nn+1):
    yy,xx=np.where(lab==i)
    if not 4<=len(xx)<150:continue
    M=np.cov(np.stack([xx,-yy]).astype(float));w,v=np.linalg.eigh(M);ln=np.clip(np.sqrt(w[1]*12)*10,40,300);ex.append(['ship',[round((BX[0]+xx.mean()*10+5)*10),round((BX[3]-yy.mean()*10-5)*10),round(float(np.arctan2(v[1,1],v[0,1]))*1000),round(ln*10)]]);ns+=1
print('ships',ns)
for r in R('division'):
    g=loc(r['geometry'])
    if r['subtype'] in('macrohood','neighborhood','microhood','locality') and frame.contains(g):ex.append(['hood',xy(g),re.sub(r' (Mah\.|Mahallesi)$','',nm(r))])
seenh=set();ex=[e for e in ex if e[0]!='hood' or not(e[2] in seenh or seenh.add(e[2]))]
for r in R('land'):
    if r['class']=='peak' and nm(r):
        g=loc(r['geometry']);
        if frame.contains(g):ex.append(['peak',xy(g),nm(r)])
SP=[('Anıt Meydanı',LU),('İskenderun Millet Parkı',LU),('İskenderun Teknik Üniversitesi',LU),('İskenderun Devlet Hastanesi',LU)]
for n,_ in SP:
    gs=[g for r,g in LU if nm(r)==n and not g.is_empty]
    if gs:ex.append(['spot',xy(max(gs,key=lambda g:g.area).representative_point()),n])
for r,g in B:
    if nm(r) and (nm(r) in('Nihal Atakaş Camii','Katolik Kilisesi','Deniz Müzesi','Park Forbes AVM','Primemall AVM','İskenderun Belediyesi','İskenderun Adalet Sarayı')):ex.append(['spot',xy(g.centroid),nm(r)])
dump('extras',ex);print(C.Counter(e[0] for e in ex),[e for e in ex if e[0]=='spot'])
# ---- ground textures
wc=ras(np.load('raw/wc.npy'))[0];pal={10:(128,160,96),20:(170,176,118),30:(196,196,136),40:(208,192,132),50:(222,212,192),60:(214,200,170),80:(120,176,190),90:(140,176,130),100:(170,180,130)}
im=np.zeros((*wc.shape,3),'f4')
for k,v in pal.items():im[wc==k]=v
im[wc==0]=(214,200,170);urbm=np.clip(dens*5,0,1)[...,None];im=im*(1-urbm*.75)+np.array((224,214,194))*urbm*.75
lum=s22.mean(0);im*=(1+(np.clip(lum,20,190)-95)/95*.13)[...,None]
gi=Image.fromarray(np.clip(im,0,255).astype('u1')).filter(ImageFilter.GaussianBlur(1)).resize((W//5,H//5),Image.BICUBIC);dg=ImageDraw.Draw(gi)
col=dict(park=(150,190,108),grass=(158,192,112),pitch=(108,170,96),playground=(222,190,130),cemetery=(140,170,112),farmland=None,orchard=(150,176,96),quarry=(226,216,200),stadium=(150,190,120),pedestrian=(232,222,206),meadow=(178,192,120),flowerbed=(206,150,120),school=(228,214,184),hospital=(230,216,204),industrial=(206,202,194),recreation_ground=(158,192,112))
for r,g in sorted(LU,key=lambda q:-q[1].area):
    if col.get(r['class']):
        for p in polys(g):dg.polygon(px(p.exterior.coords),fill=col[r['class']])
for r in R('water'):
    if r['class'] in('river','water','pond','reservoir','swimming_pool'):
        for p in polys(loc(r['geometry']).intersection(frame)):dg.polygon(px(p.exterior.coords),fill=(92,168,190))
gi.save(OUT+'/ground.jpg',quality=86);Image.merge('RGB',[sm.filter(ImageFilter.GaussianBlur(.8)),sm.filter(ImageFilter.GaussianBlur(14)),Image.new('L',sm.size)]).save(OUT+'/sea.png')
for y in(2022,2026):
    a=ras(np.load(f'raw/s2_{y}.npy')).transpose(1,2,0).astype('f4');a=255*(np.clip(a/255*1.12,0,1)**.85);Image.fromarray(a.astype('u1')).save(f'{OUT}/sat{y}.jpg',quality=88)
