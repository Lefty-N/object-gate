"""Local-only registration store. Browser images are never written or uploaded."""
from pathlib import Path
from urllib.parse import urlparse
import copy, datetime, hashlib, json, math, re, threading

SPACE='dinov2-small-fp32_mobilenetv1-224_magictouch-v2'
SLUG=re.compile(r'^[a-z0-9][a-z0-9-]{0,63}$')
LOCK=threading.RLock()
class Conflict(ValueError):pass
def text(value,limit=120):
    if not isinstance(value,str) or not value.strip() or len(value)>limit:raise ValueError('入力内容を確認してください。')
    return value
def slug(value):
    if not isinstance(value,str) or not SLUG.fullmatch(value):raise ValueError('IDは小文字の英数字とハイフンにしてください。')
    return value
def url(value):
    u=urlparse(text(value,2048))
    if u.scheme!='https' or not u.netloc or u.username or u.password or any(c.isspace() for c in value):raise ValueError('遷移先にはHTTPSのURLを指定してください。')
    return value
def bank(references,space):
    if space!=SPACE or not isinstance(references,list) or not 3<=len(references)<=60:raise ValueError('異なる角度の参照画像を3枚以上登録してください。')
    clean=[]
    for i,r in enumerate(references):
        item={'name':'view-%03d'%(i+1)}
        for key,size in [('dino',384),('mobile',1024)]:
            values=r.get(key)
            if not isinstance(values,list) or len(values)!=size or any(type(n) not in (int,float) or not math.isfinite(n) for n in values) or abs(math.sqrt(sum(n*n for n in values))-1)>.002:raise ValueError('参照データの形式が一致しません。')
            item[key]=values
        clean.append(item)
    return {'schemaVersion':1,'featureSpace':SPACE,'references':clean}
def read(root):
    p=Path(root)/'site/catalog.json';data=p.read_bytes();return json.loads(data),hashlib.sha256(data).hexdigest()
def atomic(path,data):
    path.parent.mkdir(parents=True,exist_ok=True);tmp=path.with_suffix(path.suffix+'.tmp');tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n');tmp.replace(path)
def register(root,payload):
    root=Path(root)
    with LOCK:
        catalog,revision=read(root)
        if payload.get('revision')!=revision:raise Conflict('他の変更があります。管理画面を再読み込みしてください。')
        pid=slug(payload.get('id'));gid=slug(payload.get('gateId'));name=text(payload.get('name'));brand=text(payload.get('brand'),80);dest=url(payload.get('destination'))
        headline=payload.get('headline');instruction=text(payload.get('instruction'),160)
        if not isinstance(headline,list) or not 1<=len(headline)<=2:raise ValueError('見出しを1〜2行で指定してください。')
        for line in headline:text(line,80)
        data=bank(payload.get('references'),payload.get('featureSpace'))
        existing=next((p for p in catalog['products'] if p['id']==pid),None)
        if existing and payload.get('replace') is not True:raise Conflict('登録済みのIDです。更新する場合は確認欄を選択してください。')
        gate=next((g for g in catalog['gates'] if g['id']==gid),None)
        if gate and (gate['brand']!=brand or gate['headline']!=headline or gate['instruction']!=instruction) and payload.get('updateGate') is not True:raise Conflict('入口の表示も変更する場合は確認欄を選択してください。')
        backup=root/'.studio-backups'/(datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'))
        backup.mkdir(parents=True);atomic(backup/'catalog.json',catalog)
        oldbank=root/'site/products'/pid/'references.json'
        if oldbank.exists():atomic(backup/'references.json',json.loads(oldbank.read_text()))
        product={'id':pid,'name':name,'bank':f'products/{pid}/references.json','thresholds':existing['thresholds'] if existing else {'dino':.75,'mobile':.70}}
        if existing:catalog['products'][catalog['products'].index(existing)]=product
        else:catalog['products'].append(product)
        if gate is None:
            gate={'id':gid,'brand':brand,'headline':headline,'instruction':instruction,'routes':[]};catalog['gates'].append(gate)
        else:gate.update(brand=brand,headline=headline,instruction=instruction)
        route=next((r for r in gate['routes'] if r['productId']==pid),None)
        if route:route['destination']=dest
        else:gate['routes'].append({'productId':pid,'destination':dest})
        atomic(oldbank,data);atomic(root/'site/catalog.json',catalog)
        if (root/'dist').exists():atomic(root/'dist/products'/pid/'references.json',data);atomic(root/'dist/catalog.json',catalog)
        return read(root)[1]
