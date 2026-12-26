import os,sys,re,json
os.environ.update(CURL_CA_BUNDLE='/root/.ccr/ca-bundle.crt',GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',AWS_NO_SIGN_REQUEST='YES',GDAL_HTTP_MAX_RETRY='4')
import rasterio,numpy as np,requests,math
from rasterio.warp import reproject,Resampling,transform_bounds
from rasterio.transform import from_origin
from concurrent.futures import ThreadPoolExecutor
# common UTM37N frame
from pyproj import Transformer
T=Transformer.from_crs(4326,32637,always_xy=True)
print('sw',T.transform(36.08,36.51),'ne',T.transform(36.27,36.67))
X0,Y0,X1,Y1=239000,4045000,255500,4062000
def warp(urls,res,rs,dt,name,bands=(1,),src_nodata=None):
    w,h=int((X1-X0)/res),int((Y1-Y0)/res);out=np.zeros((len(bands),h,w),dt);tr=from_origin(X0,Y1,res,res)
    for u in urls:
        try:
            with rasterio.open(u) as s:
                for i,b in enumerate(bands):
                    reproject(rasterio.band(s,b),out[i],dst_transform=tr,dst_crs='EPSG:32637',resampling=rs,init_dest_nodata=False,src_nodata=src_nodata)
        except Exception as e: print(name,u[-60:],str(e)[:150])
    np.save(f'raw/{name}.npy',out);print(name,out.shape,out.min(),out.mean(),out.max(),flush=True)
def dsm(): warp(['/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N36_00_E036_00_DEM/Copernicus_DSM_COG_10_N36_00_E036_00_DEM.tif'],10,Resampling.cubic,'float32','dsm')
def wc(): warp(['/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N36E036_Map.tif'],10,Resampling.nearest,'uint8','wc')
def terr():
    z=13;n=2**z;import io;from PIL import Image
    f=lambda lo,la:((lo+180)/360*n,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n)
    a,b=f(36.05,36.70),f(36.30,36.48);xs=range(int(a[0]),int(b[0])+1);ys=range(int(a[1]),int(b[1])+1)
    im=np.zeros((256*len(ys),256*len(xs)),'float32')
    for j,y in enumerate(ys):
        for i,x in enumerate(xs):
            p=np.array(Image.open(io.BytesIO(requests.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png').content)).convert('RGB'),float)
            im[j*256:j*256+256,i*256:i*256+256]=p[...,0]*256+p[...,1]+p[...,2]/256-32768
    c=20037508.342789244;r=2*c/n/256
    w,h=1650,1700;o=np.zeros((h,w),'float32')
    reproject(im,o,src_transform=from_origin(xs[0]*256*r-c,c-ys[0]*256*r,r,r),src_crs='EPSG:3857',dst_transform=from_origin(X0,Y1,10,10),dst_crs='EPSG:32637',resampling=Resampling.cubic)
    np.save('raw/terr.npy',o);print('terr',o.min(),o.max(),flush=True)
def chm():
    z=9;n=512;q=set()
    for lo in(36.06,36.29):
        for la in(36.49,36.69):
            x=int((lo+180)/360*n);y=int((1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n)
            q.add(''.join(str((x>>i&1)+2*(y>>i&1)) for i in range(8,-1,-1)))
    print(q);warp([f'/vsicurl/https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/{k}.tif' for k in q],2,Resampling.max,'uint8','chm')
def s2():
    P='https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
    def l(p):
        x=requests.get(P,params={'list-type':'2','prefix':p,'delimiter':'/'}).text
        return re.findall(r'<CommonPrefixes><Prefix>([^<]*)',x)
    c=[]
    for t in('37/S/BA','36/S/YF','37/S/BV'):
        for m in(6,7,8,9): c+=l(f'sentinel-s2-l2a-cogs/{t}/2026/{m}/')
    print(len(c),'scenes');rs=[]
    def meta(p):
        try:
            j=requests.get(P+p+p.split('/')[-2]+'.json').json();return (j['properties'].get('eo:cloud_cover',99),j['bbox'],p)
        except Exception as e:return None
    with ThreadPoolExecutor(16) as ex:rs=[r for r in ex.map(meta,c) if r and r[1][0]<=36.09 and r[1][2]>=36.27 and r[1][1]<=36.51 and r[1][3]>=36.67]
    rs.sort(key=lambda r:r[0]);print(rs[:5]);
    if rs: warp([f'/vsicurl/{P}{rs[0][2]}TCI.tif'],10,Resampling.cubic,'uint8','s2',(1,2,3));open('raw/s2.txt','w').write(rs[0][2])
with ThreadPoolExecutor(5) as ex:
    for f in [ex.submit(g) for g in(dsm,wc,terr,chm,s2)]:
        try:f.result()
        except Exception as e:print('ERR',repr(e)[:300])
