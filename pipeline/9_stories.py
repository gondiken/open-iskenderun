"""Places with a past: research notes -> data/stories.json in local metres. usage: 9_stories.py OUT stories.json"""
import json,sys
from pyproj import Transformer
OUT,F=sys.argv[1:3];T=Transformer.from_crs(4326,32637,always_xy=True)
DROP={'halkevi','french-hospital','vallaury-customs','frogman-1943'} # guessed location or weak sourcing
ERA={'quake':{'train-homes','cay-sinking','subsidence','flood-march','quake-1822','port-fire','lifeship','savas-lost','st-nicholas','karasun-manuk','shore-1916'},'empire':{'digby-1628','pigeon-post','marsh-canal','failed-drain','station-1913','doris-1914','esentepe','park-forbes-dig','catoni'},'hatay':{'telegram-1918','kanatli-1938','hatay-indiana','sokmen','old-post-office','french-barracks'}}
L=[]
for s in json.load(open(F)):
    if s['id'] in DROP or s['lat'] is None:continue
    x,y=T.transform(s['lon'],s['lat']);e=next((k for k,v in ERA.items() if s['id'] in v),'modern')
    L.append({'t':s['title'],'y':s['year'],'e':e,'d':s['text'],'p':s['place'],'x':round(x-247000),'n':round(y-4053000),'a':s['loc_confidence']!='exact','s':[[q['publisher'].replace(' (English)','').replace(' (journal host)','').replace(' (paper host)',''),q['url']] for q in s['sources'] if 'x.com' not in q['url'] and 'tumblr' not in q['url'] and 'fandom' not in q['url']][:3]})
json.dump(L,open(OUT+'/stories.json','w'),ensure_ascii=False,indent=0);print(len(L),{e:sum(q['e']==e for q in L) for e in('empire','hatay','modern','quake')},[q['t'] for q in L if not q['s']])
