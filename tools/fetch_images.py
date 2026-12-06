import json,urllib.parse,urllib.request,re,sys,os,time,unicodedata
UA={'User-Agent':'AutomaterApp/1.0'}
d=json.load(open('tools/catalog.json',encoding='utf-8'))
os.makedirs('tools/cand',exist_ok=True)
def slug(s):
    s=s.lower().replace('æ','ae').replace('ø','oe').replace('å','aa')
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode()
    return re.sub(r'[^a-z0-9]+','-',s).strip('-')
def toks(s): return set(re.findall(r'[a-z0-9æøå]+',(s or '').lower()))
res={}
for g in d:
    for name,q in g['items']:
        sl=slug(g['g']+'-'+name)
        url='https://search.openfoodfacts.org/search?'+urllib.parse.urlencode({'q':q,'page_size':20,'fields':'code,product_name,brands,image_front_url,image_front_small_url'})
        try:
            hits=json.load(urllib.request.urlopen(urllib.request.Request(url,headers=UA),timeout=30))['hits']
        except Exception as e:
            print('ERR',sl,e); res[sl]=None; continue
        qt=toks(q); best=None;bs=-1
        for h in hits:
            img=h.get('image_front_url')
            if not img: continue
            ht=toks(h.get('product_name'))|toks(' '.join(h.get('brands') or []))
            s=len(qt&ht)/len(qt)
            if s>bs: bs=s;best=h
        if best and bs>=0.5:
            try:
                data=urllib.request.urlopen(urllib.request.Request(best['image_front_url'],headers=UA),timeout=30).read()
                open(f'tools/cand/{sl}.jpg','wb').write(data)
                res[sl]={'name':best.get('product_name'),'score':round(bs,2),'code':best.get('code')}
            except Exception as e:
                res[sl]=None; print('DLERR',sl,e)
        else: res[sl]=None
        print(sl,'->',res[sl]); sys.stdout.flush(); time.sleep(0.5)
json.dump(res,open('tools/cand/result.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
