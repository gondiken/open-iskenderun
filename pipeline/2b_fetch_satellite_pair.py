import re
s=open('ras.py').read().split('def s2')[0];exec(s)
P='https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
def best(y):
    c=[]
    for m in(6,7,8,9):
        x=requests.get(P,params={'list-type':'2','prefix':f'sentinel-s2-l2a-cogs/37/S/BA/{y}/{m}/','delimiter':'/'}).text;c+=re.findall(r'<CommonPrefixes><Prefix>([^<]*)',x)
    def meta(p):
        try:
            j=requests.get(P+p+p.split('/')[-2]+'.json').json();return(j['properties'].get('eo:cloud_cover',99),j['bbox'],p)
        except Exception:return None
    with ThreadPoolExecutor(16) as ex:r=[a for a in ex.map(meta,c) if a and a[1][0]<=36.07 and a[1][2]>=36.3]
    r.sort(key=lambda a:(abs(int(a[2].split('_')[2][4:])-802)>40,a[0]));print(y,[a[::2] for a in r[:3]]);return r[0][2]
for y in(2022,2026):
    p=best(y);warp([f'/vsicurl/{P}{p}TCI.tif'],10,Resampling.cubic,'uint8',f's2_{y}',(1,2,3));open(f'raw/s2_{y}.txt','w').write(p)
from PIL import Image
a=[Image.fromarray(np.load(f'raw/s2_{y}.npy').transpose(1,2,0)) for y in(2022,2026)]
o=Image.new('RGB',(1650,850))
for i,im in enumerate(a):o.paste(im.resize((825,850)),(825*i,0))
o.save('shots/s2.png')
b=Image.new('RGB',(1500,750))
for i,im in enumerate(a):b.paste(im.crop((620,480,920,780)).resize((750,750)),(750*i,0))
b.save('shots/s2z.png')
