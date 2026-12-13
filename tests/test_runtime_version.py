from pathlib import Path
import sys,tempfile,unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from build import version_runtime
class VersionTests(unittest.TestCase):
    def test_entry_modules_dynamic_imports_and_workers_share_a_release_version(self):
        with tempfile.TemporaryDirectory() as t:
            p=Path(t);(p/'index.html').write_text('<link href="player.css"><script src="player.js"></script>');(p/'player.js').write_text("import './engine.js'; import('./fallback.js'); const w=new Worker(new URL('./worker.js',import.meta.url));")
            version_runtime(p,'release2');html=(p/'index.html').read_text();js=(p/'player.js').read_text()
            for path in ['player.css','player.js']:self.assertIn(path+'?v=release2',html)
            for path in ['engine.js','fallback.js','worker.js']:self.assertIn(path+'?v=release2',js)
if __name__=='__main__':unittest.main()
