"""Ground that changed between the summers of 2022 and 2026, from median Sentinel-2 composites."""
import sys,json,numpy as np,re
sys.argv=sys.argv
src=open(sys.argv[2]).read().split('def dsm')[0];exec(src)
from scipy import ndimage as N
OUT=sys.argv[1];P='https://sentinel-cogs.s3.us-west-2.amazonaws.com/';import requests
def scenes(y):
    c=[]
    for m in(6,7,8,9):
        x=requests.get(P,params={'list-type':'2','prefix':f'sentinel-s2-l2a-cogs/37/S/BA/{y}/{m}/','delimiter':'/'}).text;c+=re.findall(r'<CommonPrefixes><Prefix>([^<]*)',x)
    def meta(p):
        try:j=requests.get(P+p+p.split('/')[-2]+'.json').json();return(j['properties'].get('eo:cloud_cover',99),p,j['bbox'],j['properties'].get('earthsearch:boa_offset_applied'))
        except Exception:return None
    with ThreadPoolExecutor(16) as ex:r=[a for a in ex.map(meta,c) if a and a[2][0]<=36.07 and a[2][2]>=36.3]
    r.sort(key=lambda a:a[0]);print(y,[(round(a[0],1),a[1][-28:-1],a[3]) for a in r[:5]]);return r[:5]
def stack(y):
    S=scenes(y);out={}
    def one(j):
        s,b=j;warp([f'/vsicurl/{P}{s[1]}{b}.tif'],10,Resampling.bilinear,'float32',f'c_{y}_{b}_{s[1].split('/')[-2]}');return np.load(f'raw/c_{y}_{b}_{s[1].split('/')[-2]}.npy')[0]
    J=[(s,b) for b in('B02','B04','B08','B11') for s in S]
    with ThreadPoolExecutor(8) as ex:R=list(ex.map(one,J))
    for i,b in enumerate(('B02','B04','B08','B11')):out[b]=np.median(np.stack(R[i*5:i*5+5]),axis=0)
    return out
if __name__=='__main__':
    a,b=stack(2022),stack(2026);np.savez_compressed('raw/change.npz',**{f'{k}_{y}':v for y,d in((2022,a),(2026,b)) for k,v in d.items()})
    for k in a:print(k,np.median(a[k]),np.median(b[k]))
    X0,Y0=239000,4062000;ox,oy=800,-1600   # crop to the model frame: 240000..254000, 4046000..4060400
    c=lambda k,d:d[k][160:1600,100:1500]
    nd=lambda d:(c('B08',d)-c('B04',d))/(c('B08',d)+c('B04',d)+1);bs=lambda d:(c('B11',d)+c('B04',d)-c('B08',d)-c('B02',d))/(c('B11',d)+c('B04',d)+c('B08',d)+c('B02',d)+1)
    br=lambda d:(c('B02',d)+c('B04',d))/2
    dn=nd(b)-nd(a);db=bs(b)-bs(a);dl=br(b)-br(a);dn-=np.median(dn);dl-=np.median(dl)
    wc=np.load('raw/wc.npy')[0][160:1600,100:1500];crop=N.uniform_filter((wc==40).astype('f4'),7)>.35
    land=(np.array(__import__('PIL.Image',fromlist=['x']).open(OUT+'/sea.png'))[::2,::2,0]<60)
    lost=(dn<-.16)&(dl>120)&land&~crop;green=(dn>.2)&land&~crop;bright=(np.abs(dl)>650)&(nd(a)<.3)&land&~crop;fill=(~land)&N.binary_dilation(land,iterations=25)&(br(b)-br(a)>450)&(nd(b)>-.12)
    out=[];img=np.zeros((*lost.shape,4),'u1')
    for kind,m,co in((0,lost,(240,80,47)),(1,green,(60,150,70)),(2,bright&~lost&~green,(140,70,190)),(3,fill,(20,120,210))):
        m=N.binary_opening(N.binary_closing(m,np.ones((3,3))),np.ones((2,2)));lab,n=N.label(m,np.ones((3,3)));sz=N.sum(m,lab,range(1,n+1))
        for i in np.where(sz>=40)[0]:
            yy,xx=np.where(lab==i+1);img[yy,xx]=(*co,200)
            if sz[i]>=120:out.append([kind,int(sz[i]),int((-7000+xx.mean()*10+5)*10),int((7400-yy.mean()*10-5)*10),int(max(np.ptp(xx),np.ptp(yy))*10)])
        print(kind,'patches',int((sz>=40).sum()),'ha',sz[sz>=40].sum()/100)
    out.sort(key=lambda r:-r[1]);print(out[:14],len(out));json.dump(out[:60],open(OUT+'/change.json','w'),separators=(',',':'))
    from PIL import Image;Image.fromarray(img).save(OUT+'/change.png')
    A=np.array(Image.open(OUT+'/sat2026.jpg').convert('RGB')).astype(float);al=img[...,3:]/255*.75;Image.fromarray((A*(1-al)+img[...,:3]*al).astype('u1')).save('shots/change.png')
