import numpy as np,json,sys
from scipy import ndimage as N
from scipy.stats import spearmanr
from multiprocessing import Pool

A=np.load('raw/mx.npy',mmap_mode='r');r=.6103515625
L=(A[0].astype('f4')*.3+A[1]*.4+A[2]*.3)
bl=N.uniform_filter(L[::8,::8],41)  # ~200 m local mean
GR=(A[1]>A[0]*1.18)&(A[1]>A[2]*1.08)&(A[1]>45)
L[GR]=np.maximum(L[GR],400) # vegetation is dark but is not shadow
def lum(e,n): # local metres
    c=((e+7000)/r).astype(int).clip(0,L.shape[1]-1);q=((7400-n)/r).astype(int).clip(0,L.shape[0]-1);return L[q,c],bl[(q//8).clip(0,bl.shape[0]-1),(c//8).clip(0,bl.shape[1]-1)]
BL=json.load(open('raw/buildings_step3.json'))
def ring(a):return np.cumsum(np.array(a,float).reshape(-1,2),axis=0)/10
R=[ring(b[8]) for b in BL]
# footprint mask at 1 m
from PIL import Image,ImageDraw
im=Image.new('I',(14000,14400),0);d=ImageDraw.Draw(im)
for i,p in enumerate(R):d.polygon([(x+7000,7400-y) for x,y in p],fill=i+1)
F=np.array(im)
S=np.array([-.465,.885]);DD=np.arange(0,72,.75)
def meas(i):
    p=R[i];q=np.roll(p,-1,0);e=q-p;l=np.hypot(*e.T)+1e-9;ar=np.sum(p[:,0]*q[:,1]-q[:,0]*p[:,1]);n=np.stack([e[:,1],-e[:,0]],1)/l[:,None]*(1 if ar>0 else -1);pts=[]
    for a,b,k,m in zip(p,q,l,n):
        if m@S>.25 and k>2:
            t=np.arange(.8,k-.8,1.2)/k;pts.append(a+np.outer(t,b-a))
    if not pts:return (0.,0.,0.)
    P=np.concatenate(pts);G=P[:,None,:]+S*DD[None,:,None]+S*.8;v,m=lum(G[...,0],G[...,1]);f=F[(7400-G[...,1]).astype(int).clip(0,14399),(G[...,0]+7000).astype(int).clip(0,13999)];
    blocked=np.maximum.accumulate((f>0)&(f!=i+1),axis=1);dark=(v<m*.62).astype(float);dark[blocked|(f>0)]=np.nan
    c=np.sum(~np.isnan(dark),0);w=np.nansum(dark,0);C0=[];best=(0,0,0);free=np.argmax(c<max(3,.25*len(P))) if (c<max(3,.25*len(P))).any() else len(DD)
    for j in range(4,free-6):
        a=w[1:j].sum()/max(c[1:j].sum(),1);b=w[j+1:j+8].sum()/max(c[j+1:j+8].sum(),1);s=a-b
        if a>.7 and w[1:max(j-1,2)].min()/max(c[1:max(j-1,2)].min(),1)>=0:C0.append((DD[j],s))
    if C0:
        m=max(x[1] for x in C0);best=next(((d,s,len(P)) for d,s in C0 if s>=.88*m and s>0),(0,0,0))
    fr=max(free-1,0);lb=DD[fr]/1.428 if fr>4 and w[1:fr].sum()/max(c[1:fr].sum(),1)>.8 else 0
    return (float(best[0])/1.428,float(best[1]),float(lb))
if __name__=='__main__':
    with Pool(4) as p:H=p.map(meas,range(len(BL)),chunksize=200)
    bad=[(i,h) for i,h in enumerate(H) if h is None or len(h)!=3];print(len(bad),bad[:3]);H=np.array([h if h is not None and len(h)==3 else (0.,0.,0.) for h in H]);np.save("raw/shadow_h.npy",H)
    kn=np.array([b[2] for b in BL]);h=np.array([b[4]/10 for b in BL]);ty=np.array([b[5] for b in BL]);print('measured share',(H[:,1]>.4).mean(),(H[:,1]>.55).mean())
    for th in(.3,.45,.6,.7):
        k=(kn>0)&(H[:,1]>th)&(h>=3);e=H[k,0]-h[k];print(th,k.sum(),'rho %.2f'%spearmanr(H[k,0],h[k])[0],'med err %.1f'%np.median(e),'MAE %.1f'%np.abs(e).mean(),'medAE %.1f'%np.median(np.abs(e)),'within 1 floor %.0f%%'%((np.abs(e)<3.1).mean()*100),'| guess baseline')

    ok=(H[:,1]>.55)&(H[:,0]>=2)&(H[:,0]<48);c=np.array([p.mean(0) for p in R]);a=np.array([abs(np.sum(p[:,0]*np.roll(p[:,1],-1)-np.roll(p[:,0],-1)*p[:,1]))/2 for p in R])
    from scipy.spatial import cKDTree
    X=np.column_stack([c/90,np.log(a+1)*2.2]);use=ok&(ty!=4)&(ty!=5)
    ix=np.where(use)[0];t=cKDTree(X[ix]);dist,nb=t.query(X,k=14)
    hv=np.minimum(H[ix,0],40);W=np.exp(-dist/1.2)
    self_=ix[nb]==np.arange(len(R))[:,None];W2=np.where(self_,0,W)
    def wmed(v,w):o=np.argsort(v,1);v=np.take_along_axis(v,o,1);w=np.take_along_axis(w,o,1);cs=np.cumsum(w,1);j=(cs>=cs[:,-1:]*.5).argmax(1);return v[np.arange(len(v)),j]
    pred=wmed(hv[nb],W2+1e-9);np.save('raw/shadow_pred.npy',np.column_stack([ok,H[:,0],pred,H[:,2]]))
    z=use;print('measured',ok.sum(),'neighbour vs measured (left out): MAE %.1f rho %.2f'%(np.abs(pred-H[:,0])[z].mean(),spearmanr(pred[z],H[z,0])[0]),'| old guess MAE %.1f rho %.2f'%(np.abs(h-H[:,0])[z].mean(),spearmanr(h[z],H[z,0])[0]))
    k=(kn>0)&(h>=3);print('neighbours vs recorded n',k.sum(),'MAE %.1f medAE %.1f rho %.2f'%(np.abs(pred-h)[k].mean(),np.median(np.abs(pred-h)[k]),spearmanr(pred[k],h[k])[0]));print('lower bound share',(H[:,2]>pred+2)[~ok].mean(),np.percentile(pred,[5,25,50,75,95]))
