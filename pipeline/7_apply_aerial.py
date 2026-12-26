"""Heights from shadows, roof colours and aerial tiles from the 12 February 2023 Maxar image (CC BY-NC 4.0)."""
import json,sys,os,re,numpy as np,collections as C
from PIL import Image,ImageDraw
from scipy import ndimage as N
OUT=sys.argv[1];r=.6103515625;A=np.load('raw/mx.npy',mmap_mode='r');P=np.load('raw/shadow_pred.npy')
if not os.path.exists('raw/buildings_step3.json'):import shutil;shutil.copy(OUT+'/buildings.json','raw/buildings_step3.json')
BL=json.load(open('raw/buildings_step3.json'));cnt=C.Counter();red=0
def ring(a):return np.cumsum(np.array(a,float).reshape(-1,2),axis=0)/10
R=[ring(b[8]) for b in BL]
if os.path.exists('raw/roof_rgb.npy'):med=np.load('raw/roof_rgb.npy')
else:
    im=Image.new('I',(A.shape[2]//2,A.shape[1]//2),0);d=ImageDraw.Draw(im);s=1/(2*r)
    for i,p in enumerate(R):d.polygon([((x+7000)*s,(7400-y)*s) for x,y in p],fill=i+1)
    F=np.array(im);F2=np.where(N.minimum_filter(F,3)==F,F,0);S=np.stack([np.asarray(A[k][:F.shape[0]*2,:F.shape[1]*2]).reshape(F.shape[0],2,F.shape[1],2).mean((1,3)) for k in range(3)])
    lum=S.mean(0);lit=np.where(lum>62,1,0);idx=np.arange(1,len(BL)+1)
    def median(v,lab,n): # one sort instead of a pass per building
        k=lab>0;l=lab[k];v=v[k];o=np.lexsort((v,l));l=l[o];v=v[o];a=np.searchsorted(l,np.arange(1,n+1));b=np.searchsorted(l,np.arange(1,n+1),'right');return np.where(b>a,v[np.minimum((a+b)//2,len(v)-1)],np.nan)
    n=len(BL);med=np.stack([median(S[k],np.where(lit>0,F2,0),n) for k in range(3)],1);all_=np.stack([median(S[k],F,n) for k in range(3)],1);m=np.isnan(med).any(1);med[m]=all_[m]
    med=np.nan_to_num(med,nan=150);np.save('raw/roof_rgb.npy',med)
NAME={'Park Forbes AVM':(1,4,12.8),'Primemall AVM':(1,4,18.),'Katolik Kilisesi':(4,1,1.2)} # reported in the press
for i,b in enumerate(BL):
    a=abs(np.sum(R[i][:,0]*np.roll(R[i][:,1],-1)-np.roll(R[i][:,0],-1)*R[i][:,1]))/2;ok,m,pr,_=P[i];pr=min(pr,31.)
    if ok and m>16 and m>2.2*pr:ok=0 # merged shadows: far taller than every neighbour
    if b[7] in NAME:b[2],b[3],h=NAME[b[7]];b[4]=round(h*10)
    elif b[2]==0 and b[5] not in(1,4,5,6):
        h=m if ok else pr
        if not ok and a<45:h=min(h,3.6)
        if h>20 and a<220:h=6.7;ok=0 # small houses beside dark ground: the shadow reading is not credible
        fl=int(np.clip(round((h-.6)/3.05),1,16));b[3]=fl;b[4]=round((fl*3.05+.6)*10);b[2]=3 if ok else 0
    elif b[2]==0 and b[5]==4 and ok:b[2]=3;b[4]=round(float(np.clip(m,4,22))*10)
    c=med[i];q=c/max(c.sum(),1);isr=q[0]>.385 and c[0]-c[2]>22;red+=isr;b[6]=(b[6]&1)|(2 if isr else 0)
    c=np.clip((c-18)*1.18,0,255);b.insert(8,int(c[0])//4*4096+int(c[1])//4*64+int(c[2])//4);cnt[b[2]]+=1
open(OUT+'/buildings.json','w').write('[\n'+',\n'.join(json.dumps(b,ensure_ascii=False,separators=(',',':')) for b in BL)+'\n]')
print(cnt,'red roofs',red/len(BL),'floors',np.bincount([b[3] for b in BL])[:18])
if os.path.exists(OUT+'/aerial/index.json'):sys.exit()
os.makedirs(OUT+'/aerial',exist_ok=True);tot=0;have=[]
cen=np.array([p.mean(0) for p in R])
for tx in range(-7000,7000,1000):
    for ty in range(-7000,7000,1000):
        if ((cen[:,0]>=tx)&(cen[:,0]<tx+1000)&(cen[:,1]>=ty)&(cen[:,1]<ty+1000)).sum()<60:continue
        x0,x1=(tx+7000)/r,(tx+8000)/r;y0,y1=(7400-ty-1000)/r,(7400-ty)/r;t=Image.fromarray(np.asarray(A[:,int(round(y0)):int(round(y1)),int(round(x0)):int(round(x1))]).transpose(1,2,0)).resize((1400,1400),Image.LANCZOS)
        a=np.asarray(t).astype(float);a=np.clip((a-14)*1.14,0,255);f=f'{OUT}/aerial/{(tx+7000)//1000}_{(ty+7000)//1000}.jpg';Image.fromarray(a.astype('u1')).save(f,quality=66,optimize=True);tot+=os.path.getsize(f);have.append([(tx+7000)//1000,(ty+7000)//1000])
json.dump(have,open(OUT+'/aerial/index.json','w'),separators=(',',':'));print('aerial',len(have),tot/1e6,'MB')
