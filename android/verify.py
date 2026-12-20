"""Check the actual signed APK against the clean game build, including binary assets."""
from pathlib import Path
from zipfile import ZipFile
from hashlib import sha256
import struct
root=Path(__file__).resolve().parents[1]/'outputs'
content=root/'android-content'
apk=root/'Forge-Uthandi.apk'
with ZipFile(apk) as z:
    files={x for x in z.namelist() if not x.endswith('/')}
    assert {'AndroidManifest.xml','classes.dex','resources.arsc'} <= files
    game={s.removeprefix('assets/game/') for s in files if s.startswith('assets/game/')}
    expected={f.relative_to(content).as_posix() for f in content.rglob('*') if f.is_file() and f.name!='.DS_Store'}
    assert game==expected,game^expected
    assert not any(s.endswith(('.apk','.p12','.jks','.pass','sw.js','download.html')) for s in files)
    for f in game:
        data=z.read('assets/game/'+f)
        assert data==(content/f).read_bytes(), f
        if (f.startswith('assets/stream/metro/') and f.endswith('.glb.bin')) or f=='assets/stream/m8-v2.bin':
            assert data[:4]==b'glTF' and struct.unpack_from('<I',data,8)[0]==len(data),f
    print(len(game),'packaged game files verified')
    print(apk.stat().st_size,'bytes',sha256(apk.read_bytes()).hexdigest())
