from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit,unquote
import argparse,json,secrets,sys
from store import read,register,Conflict

ROOT=Path(__file__).resolve().parents[1]
TOKEN=secrets.token_urlsafe(32)
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(ROOT/'dist'),**kwargs)
    def valid_host(self):return self.headers.get('Host') in [f'127.0.0.1:{self.server.server_port}',f'localhost:{self.server.server_port}']
    def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
    def translate_path(self,path):
        route=unquote(urlsplit(path).path)
        for prefix,folder in [('/studio/','studio'),('/qa/','qa')]:
            if route.startswith(prefix):
                rel=Path(route[len(prefix):])
                if '..' in rel.parts:return str(ROOT/folder/'NOT_FOUND')
                return str(ROOT/folder/rel)
        return super().translate_path(path)
    def reply(self,code,data):
        raw=json.dumps(data,ensure_ascii=False).encode();self.send_response(code);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Content-Length',str(len(raw)));self.end_headers();self.wfile.write(raw)
    def do_GET(self):
        if not self.valid_host():self.send_error(403);return
        if self.path=='/api/catalog':
            catalog,revision=read(ROOT);self.reply(200,{'catalog':catalog,'revision':revision,'token':TOKEN});return
        super().do_GET()
    def do_POST(self):
        origin=self.headers.get('Origin');allowed=[f'http://127.0.0.1:{self.server.server_port}',f'http://localhost:{self.server.server_port}']
        if not self.valid_host() or origin not in allowed or self.headers.get('X-Object-Gate-Token')!=TOKEN or self.path!='/api/products':self.send_error(403);return
        try:
            count=int(self.headers.get('Content-Length','0'))
            if not 0<count<=4_000_000:raise ValueError('データが大きすぎます。')
            data=json.loads(self.rfile.read(count));revision=register(ROOT,data);self.reply(200,{'revision':revision,'gateId':data['gateId']})
        except Conflict as e:self.reply(409,{'error':str(e)})
        except (ValueError,KeyError,TypeError) as e:self.reply(400,{'error':str(e)})
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=8910);args=parser.parse_args()
    if not (ROOT/'dist/index.html').exists():sys.exit('先に python3 scripts/build.py を実行してください。')
    print(f'Preview: http://127.0.0.1:{args.port}/\nStudio: http://127.0.0.1:{args.port}/studio/',flush=True)
    ThreadingHTTPServer(('127.0.0.1',args.port),Handler).serve_forever()
