"""Seafront height rule, as described by a local: between the coast road and the sea at most 2 floors; the first row across
the road, looking at the sea, at most 5. Recorded heights are kept. usage: 12_seafront_heights.py OUT"""
import json,math,sys
from collections import defaultdict
from PIL import Image
D=sys.argv[1]+'/';B=json.load(open(D+'buildings.json'));R=json.load(open(D+'roads.json'));S=Image.open(D+'sea.png').convert('L').load()
def un(r):
    x=y=0;p=[]
    for i in range(0,len(r),2):x+=r[i];y+=r[i+1];p.append((x/10,y/10))
    return p
sea=lambda x,y:S[min(2799,max(0,int((x+7000)/5))),min(2879,max(0,int((7400-y)/5)))]>60
def cross(a,b,c,d):
    f=lambda p,q,r:(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
    return f(a,b,c)*f(a,b,d)<0 and f(c,d,a)*f(c,d,b)<0
road=defaultdict(list);walls=defaultdict(list);C=100
def put(g,a,b,v):
    for i in range(int(min(a[0],b[0])//C),int(max(a[0],b[0])//C)+1):
        for j in range(int(min(a[1],b[1])//C),int(max(a[1],b[1])//C)+1):g[i,j].append((a,b,v))
for r in R:
    if 2<=r[0]<=5:                      # streets for cars; alleys and paths do not count as the coast road
        p=un(r[4])
        for a,b in zip(p,p[1:]):put(road,a,b,0)
P=[un(b[9]) for b in B]
for i,p in enumerate(P):
    for a,b in zip(p,p[1:]+p[:1]):put(walls,a,b,i)
def hits(g,a,b,skip=-1):
    seen=set()
    for i in range(int(min(a[0],b[0])//C),int(max(a[0],b[0])//C)+1):
        for j in range(int(min(a[1],b[1])//C),int(max(a[1],b[1])//C)+1):
            for c,d,v in g.get((i,j),()):
                if v!=skip and cross(a,b,c,d):return True
    return False
n=[0,0]
for i,b in enumerate(B):
    if b[2] in(1,2) or b[3]<3 or b[5] in(1,4,5) or b[4]>400:continue
    x=sum(q[0] for q in P[i])/len(P[i]);y=sum(q[1] for q in P[i])/len(P[i]);shore=[]
    for a in range(32):
        t=a*math.pi/16
        for r in range(10,181,5):
            q=(x+r*math.cos(t),y+r*math.sin(t))
            if sea(*q):shore.append((r,q));break
    if not shore:continue
    shore.sort();near=[q for _,q in shore[:5]]
    if shore[0][0]<=130 and not all(hits(road,(x,y),q) for q in near[:3]):cap=2
    elif any(not hits(walls,(x,y),q,i) for q in near):cap=5
    else:continue
    if b[3]>cap:
        b[2]=0;b[3]=cap;b[4]=round((cap*3.05+.55)*10);n[cap==5]+=1
open(D+'buildings.json','w').write('[\n'+',\n'.join(json.dumps(b,separators=(',',':'),ensure_ascii=False) for b in B)+'\n]\n');print('to 2 floors',n[0],'to 5 floors',n[1])
