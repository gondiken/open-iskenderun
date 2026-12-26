"""First built-up half-year (WSF Tracker, DLR/MindEarth, CC BY 4.0) on the local 10 m grid, and per building.
Value 1 = already built by July 2016; value k = first seen in the half-year ending July 2016 + (k-1) x 6 months.
usage: 8_growth.py OUT wsf_tracker.tif"""
import sys,json,numpy as np,rasterio
from PIL import Image
from rasterio.warp import transform
OUT,F=sys.argv[1:3];s=rasterio.open(F)
x,y=np.meshgrid(247000-7000+5+10*np.arange(1400),4053000+7400-5-10*np.arange(1440))
X,Y=transform('EPSG:32637',s.crs,x.ravel().tolist(),y.ravel().tolist());a=s.read(1);c=((np.array(X)-s.bounds.left)/s.res[0]).astype(int);r=((s.bounds.top-np.array(Y))/s.res[1]).astype(int)
ok=(c>=0)&(r>=0)&(c<a.shape[1])&(r<a.shape[0]);v=np.zeros(x.size,'u1');v[ok]=a[r[ok],c[ok]];v=v.reshape(x.shape);Image.fromarray(v*12).save(OUT+'/growth.png',optimize=True)
B=json.load(open(OUT+'/buildings.json'));S={}
for i,b in enumerate(B):
    p=np.cumsum(np.array(b[9]).reshape(-1,2),0).mean(0)/10;q=v[int(np.clip((7400-p[1])//10,0,1439)),int(np.clip((p[0]+7000)//10,0,1399))]
    if q>1:S[i]=int(q)
n=[int((v==k).sum()) for k in range(22)];json.dump({'ha':[round(k/100,1) for k in n],'b':S},open(OUT+'/growth.json','w'),separators=(',',':'));print(n,len(S),'to Jan 2023',sum(n[2:15])/100,'after',sum(n[15:])/100)
