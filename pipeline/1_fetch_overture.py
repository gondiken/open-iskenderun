import requests,re,sys,json,io,os
import pyarrow.parquet as pq, pyarrow as pa, pyarrow.compute as pc
from concurrent.futures import ThreadPoolExecutor
B="https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/"
REL="2026-12-16.0"; X0,Y0,X1,Y1=36.08,36.50,36.28,36.68
S=requests.Session(); S.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=64,max_retries=5))
class F(io.RawIOBase):
    def __init__(s,k,n): s.u=B+k;s.n=n;s.p=0
    def seekable(s):return True
    def readable(s):return True
    def seek(s,o,w=0): s.p=o if w==0 else (s.p+o if w==1 else s.n+o);return s.p
    def tell(s):return s.p
    def size(s):return s.n
    def read(s,n=-1):
        if n<0:n=s.n-s.p
        if n==0:return b''
        r=S.get(s.u,headers={'Range':f'bytes={s.p}-{s.p+n-1}'},timeout=120);r.raise_for_status()
        s.p+=len(r.content);return r.content
def ls(p):
    out=[];t=None
    while 1:
        q={'list-type':'2','prefix':p}
        if t:q['continuation-token']=t
        x=S.get(B,params=q).text
        out+=[(a,int(b)) for a,b in re.findall(r'<Key>([^<]*)</Key>.*?<Size>(\d+)</Size>',x,re.S)]
        m=re.search(r'<NextContinuationToken>([^<]*)',x)
        if not m:return out
        t=m[1]
def one(kn):
    f=pq.ParquetFile(F(*kn)); m=f.metadata; idx={m.schema.column(i).path:i for i in range(m.num_columns)}
    g=[]
    for i in range(m.num_row_groups):
        r=m.row_group(i); s={c:r.column(idx['bbox.'+c]).statistics for c in('xmin','xmax','ymin','ymax')}
        if s['xmin'].min<=X1 and s['xmax'].max>=X0 and s['ymin'].min<=Y1 and s['ymax'].max>=Y0:g.append(i)
    if not g:return None
    t=f.read_row_groups(g); b=t['bbox'].combine_chunks()
    k=pc.and_(pc.and_(pc.less_equal(b.field('xmin'),X1),pc.greater_equal(b.field('xmax'),X0)),pc.and_(pc.less_equal(b.field('ymin'),Y1),pc.greater_equal(b.field('ymax'),Y0)))
    return t.filter(k)
for a in sys.argv[1:]:
    ks=[k for k in ls(f'release/{REL}/theme='+a.replace('/','/type=')+'/') if k[0].endswith('.parquet')]
    with ThreadPoolExecutor(24) as ex: r=[t for t in ex.map(one,ks) if t is not None and len(t)]
    t=pa.concat_tables(r,promote_options='permissive') if r else None
    print(a,len(ks),'files',t and t.num_rows,flush=True)
    if t:pq.write_table(t,'raw/'+a.split('/')[1]+'.parquet')
