from pathlib import Path
import hashlib,json
ROOT=Path(__file__).resolve().parents[1]
def check():
    out=ROOT/'dist'
    for p in out.rglob('*'):
        if p.is_symlink():raise ValueError('Symlink in release')
        if p.is_file() and (p.suffix.lower() in ['.jpg','.jpeg','.png','.mov','.mp4','.mp3'] or any(part in ['studio','qa','scripts','.cache','.git'] for part in p.relative_to(out).parts)):raise ValueError('Internal or original media in release: '+str(p))
    for a in json.loads((ROOT/'assets-lock.json').read_text())['assets']:
        p=out/a['path'];assert p.stat().st_size==a['bytes'];assert hashlib.sha256(p.read_bytes()).hexdigest()==a['sha256']
    catalog=json.loads((out/'catalog.json').read_text());ids={p['id'] for p in catalog['products']}
    for p in catalog['products']:assert (out/p['bank']).is_file()
    for gate in catalog['gates']:
        for route in gate['routes']:assert route['productId'] in ids
    text=(out/'index.html').read_text();assert not any(x in text for x in ['id="score"','id="output"','id="gallery"','id="report"','<input','<details','<canvas'])
    print('Release checks passed: no original media/studio/QA, all model hashes verified')
if __name__=='__main__':check()
