from pathlib import Path
import copy,json,sys,tempfile,unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from store import register,read,Conflict,SPACE
ROOT=Path(__file__).resolve().parents[1]
class StoreTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name);(self.root/'site').mkdir();(self.root/'site/catalog.json').write_bytes((ROOT/'site/catalog.json').read_bytes());self.original,self.revision=read(self.root)
        def vector(n):return [1.0]+[0.0]*(n-1)
        refs=[{'name':'private-original-photo.jpeg','dino':vector(384),'mobile':vector(1024)} for _ in range(3)]
        self.payload={'id':'test-object','name':'次のプロダクト','gateId':'next-game','brand':'Next Game','headline':['別の鍵を、','かざして。'],'instruction':'鍵を中央へ。','destination':'https://example.org/next/','references':refs,'featureSpace':SPACE,'revision':self.revision}
    def tearDown(self):self.tmp.cleanup()
    def test_add_independent_gate_and_no_original_filenames(self):
        register(self.root,self.payload);c,_=read(self.root);self.assertEqual(c['gates'][0],self.original['gates'][0]);self.assertEqual(c['products'][0],self.original['products'][0]);b=json.loads((self.root/'site/products/test-object/references.json').read_text());self.assertEqual(b['references'][0]['name'],'view-001');self.assertEqual(len(list((self.root/'.studio-backups').iterdir())),1)
    def test_stale_revision_cannot_overwrite_another_registration(self):
        register(self.root,self.payload)
        with self.assertRaises(Conflict):register(self.root,self.payload)
    def test_existing_id_requires_explicit_replace(self):
        self.payload['id']='cream-charm'
        with self.assertRaises(Conflict):register(self.root,self.payload)
        self.assertEqual(read(self.root)[1],self.revision)
    def test_path_injection_and_non_https_are_rejected(self):
        for key,value in [('id','../../secret'),('gateId','../gate'),('destination','javascript:alert(1)')]:
            bad=copy.deepcopy(self.payload);bad[key]=value
            with self.assertRaises(ValueError):register(self.root,bad)
        self.assertEqual(read(self.root)[1],self.revision)
    def test_invalid_features_do_not_write_data(self):
        self.payload['references'][0]['dino'][0]=float('nan')
        with self.assertRaises(ValueError):register(self.root,self.payload)
        self.assertFalse((self.root/'.studio-backups').exists())
    def test_existing_product_can_route_to_another_game_without_changing_first_gate(self):
        self.payload['id']='cream-charm';self.payload['replace']=True;register(self.root,self.payload);c,_=read(self.root);self.assertEqual(c['gates'][0],self.original['gates'][0]);self.assertEqual(c['gates'][1]['routes'][0]['destination'],self.payload['destination'])
if __name__=='__main__':unittest.main()
