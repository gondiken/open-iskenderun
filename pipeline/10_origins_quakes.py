"""Street-name origins and the earthquake record. usage: 10_origins_quakes.py OUT research_dir"""
import json,sys,re,math
OUT,R=sys.argv[1:3];L=[]
WHOLE={'Şehit Savcı Mehmet Türkseven Caddesi','Şehit Er Hasan Bayraktar Caddesi','Şehit Yüzbaşı Ferit Güneş Caddesi','Şehit Hakan Tan Caddesi','Şht. J. Astb. Üst. Çvş. Bekir Çelik Cad.'}
for o in json.load(open(R+'/street_origins.json')):
    t=o['text']
    if o.get('fallen'):
        if o.get('inferred'):continue # matched on name and rank only
        if o['name'] not in WHOLE:t=re.split(r'(?<=[a-zçğıöşü0-9])\. (?=[A-ZÇĞİÖŞÜ])',t)[0].rstrip('.')+'.' # nothing about families
    t=t.replace(" A local essayist counts this street among those given soldiers' and statesmen's names; that it means him is our inference.",'')
    S=[[re.sub(r', Kemal Düz.*','',s['publisher']).replace(' (compiled, not official)',''),s['url']] for s in o['sources']][:3]
    L.append({'n':[o['name'],*(o.get('also') or [])],'w':o['who'] or '','y':str(o.get('years') or ''),'d':t,'i':bool(o.get('inferred')),'s':S})
json.dump(L,open(OUT+'/origins.json','w'),ensure_ascii=False,indent=0)
Q=[]
for t,la,lo,z,m in json.load(open(R+'/quakes.json')):
    a=math.radians(la-36.587);b=math.radians(lo-36.17)*math.cos(math.radians((la+36.587)/2));Q.append([t[:10],m,round(6371*math.hypot(a,b))])
json.dump(Q,open(OUT+'/quakes.json','w'),separators=(',',':'));print(len(L),sum(len(o['n']) for o in L),len(Q));print([o['d'] for o in L if o['n'][0].startswith(('Ş','Şht'))])
