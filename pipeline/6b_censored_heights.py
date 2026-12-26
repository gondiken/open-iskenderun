"""Kaplan-Meier heights for buildings without a clean shadow. Shadows cut off by a neighbour count as lower bounds."""
import numpy as np,json
from scipy.spatial import cKDTree
from scipy.stats import spearmanr
BL=json.load(open('raw/buildings_step3.json'));H=np.load('raw/shadow_h.npy')
def ring(a):return np.cumsum(np.array(a,float).reshape(-1,2),axis=0)/10
R=[ring(b[8]) for b in BL];c=np.array([p.mean(0) for p in R]);a=np.array([abs(np.sum(p[:,0]*np.roll(p[:,1],-1)-np.roll(p[:,0],-1)*p[:,1]))/2 for p in R]);ty=np.array([b[5] for b in BL]);kn=np.array([b[2] for b in BL]);h=np.array([b[4]/10 for b in BL])
ok=(H[:,1]>.55)&(H[:,0]>=2)&(H[:,0]<48);nbm=np.median(H[cKDTree(c[ok]).query(c,k=9)[1]*0+np.where(ok)[0][cKDTree(c[ok]).query(c,k=9)[1]],0],1);ok&=~((H[:,0]>16)&(H[:,0]>2.2*nbm));cens=~ok&(H[:,2]>2);print('events',ok.sum(),'censored',cens.sum(),np.percentile(H[cens,2],[10,50,90]))
v=np.where(ok,np.minimum(H[:,0],40),H[:,2]);use=(ok|cens)&(ty!=4)&(ty!=5)
X=np.column_stack([c/60,np.log(a+1)*2.2]);ix=np.where(use)[0];d,nb=cKDTree(X[ix]).query(X,k=30);W=np.exp(-d/1.3);W[ix[nb]==np.arange(len(R))[:,None]]=0
V=v[ix][nb];E=ok[ix][nb];o=np.argsort(V+(~E)*1e-3,1);V,E,W=(np.take_along_axis(q,o,1) for q in(V,E,W));risk=np.cumsum(W[:,::-1],1)[:,::-1];S=np.cumprod(1-np.where(E,W/np.maximum(risk,1e-12),0),1)
def q(u):j=S<=u[:,None];return np.maximum(np.where(j.any(1),V[np.arange(len(V)),j.argmax(1)],np.max(np.where(W>.02,V,0),1)),np.where(cens,H[:,2],0))
r=np.random.default_rng(3).random(len(R));m=(kn>0)&(h>=3)
for n,u in(('median',np.full(len(R),.5)),('spread',.32+.36*r)):p=q(u);print(n,'MAE %.1f medAE %.1f bias %.1f rho %.2f'%(np.abs(p-h)[m].mean(),np.median(np.abs(p-h)[m]),(p-h)[m].mean(),spearmanr(p[m],h[m])[0]))
t=ok&(kn>0)&(h>=3);e=np.abs(H[t,0]-h[t]);print('measured and recorded',t.sum(),'medAE %.1f'%np.median(e),'within 3.1m',(e<3.1).sum())
np.save('raw/shadow_pred.npy',np.column_stack([ok,H[:,0],p,H[:,2]]))
