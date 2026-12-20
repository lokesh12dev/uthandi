"""Create an offline Mac download and verify the app after extracting the ZIP."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZIP_STORED
import subprocess
import tempfile

root = Path(__file__).resolve().parents[1]
out = root / 'outputs'
app = out / 'macos/Forge Uthandi.app'
package = out / 'Forge-Uthandi-Mac.zip'
resources = app / 'Contents/Resources/Game'
files = sorted(path for path in app.rglob('*') if path.is_file())
assert (resources / 'index.html').exists()
assert (resources / 'assets/stream/m8-v2.bin').exists()
with ZipFile(package, 'w', ZIP_STORED) as archive:
    for path in files:
        assert not path.is_symlink() and path.name != '.DS_Store'
        archive.write(path, path.relative_to(app.parent))
with tempfile.TemporaryDirectory() as folder:
    subprocess.run(['ditto', '-x', '-k', package, folder], check=True)
    extracted = Path(folder) / app.name
    subprocess.run(['codesign','--verify','--strict','--deep',extracted],check=True)
    for path in files:
        assert (extracted / path.relative_to(app)).read_bytes() == path.read_bytes(),path
    binary = extracted / 'Contents/MacOS/ForgeUthandi'
    assert set(subprocess.check_output(['lipo','-archs',binary],text=True).split())=={'arm64','x86_64'}
    subprocess.run([binary,'--verify-game'],cwd=root/'work',timeout=125,check=True)
checksum = sha256(package.read_bytes()).hexdigest()
package.with_suffix('.zip.sha256').write_text(f'{checksum}  {package.name}\n')
print(len(files), 'files verified', package.stat().st_size, 'bytes', checksum)
