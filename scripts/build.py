"""Build only the public runtime. Download pinned model bytes; never copy studio/photos/QA."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import argparse, hashlib, json, shutil, urllib.request

ROOT=Path(__file__).resolve().parents[1]
def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()
def build(offline=False):
    lock=json.loads((ROOT/'assets-lock.json').read_text())
    def acquire(asset):
        path=ROOT/'.cache/assets'/asset['path']
        if path.exists() and path.stat().st_size==asset['bytes'] and digest(path)==asset['sha256']:return path
        if offline:raise ValueError('Missing verified asset: '+asset['path'])
        data=urllib.request.urlopen(asset['url'],timeout=120).read()
        if len(data)!=asset['bytes'] or hashlib.sha256(data).hexdigest()!=asset['sha256']:raise ValueError('Asset checksum mismatch: '+asset['path'])
        path.parent.mkdir(parents=True,exist_ok=True);tmp=path.with_suffix(path.suffix+'.tmp');tmp.write_bytes(data);tmp.replace(path);return path
    with ThreadPoolExecutor(max_workers=6) as pool:list(pool.map(acquire,lock['assets']))
    out=ROOT/'dist'
    if out.exists():shutil.rmtree(out)
    shutil.copytree(ROOT/'site',out)
    for asset in lock['assets']:
        dest=out/asset['path'];dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(ROOT/'.cache/assets'/asset['path'],dest)
    shutil.copytree(ROOT/'licenses',out/'licenses')
    for name in ['THIRD_PARTY_NOTICES.md']:shutil.copy2(ROOT/name,out/name)
    assert not any((out/x).exists() for x in ['studio','qa','.git','.cache','scripts'])
    print('Built dist:',len(list(out.rglob('*'))),'entries; pinned assets',len(lock['assets']))
    return out
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--offline',action='store_true');args=parser.parse_args();build(args.offline)
