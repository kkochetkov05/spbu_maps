"""Производные дополнительных JPG; Pillow нужен только при подготовке, не приложению."""
from pathlib import Path
import hashlib
import json
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
records = json.loads((ROOT / 'map-sources/intake-additional-2026-11-05.json').read_text())
assert len(records) == 15
for record in records:
    source = ROOT / 'map-sources' / record['path']
    data = source.read_bytes()
    assert len(data) == record['bytes']
    assert hashlib.sha256(data).hexdigest() == record['sha256'], source
    target = ROOT / 'assets/maps' / record['path']
    target.parent.mkdir(parents=True, exist_ok=True)
    image = Image.open(source).convert('RGB')
    if record['path'].startswith('vo22-unconfirmed/'):
        assert image.size == (2000, 1900)
        image = image.resize((1300, 1235))
    image.save(target, quality=95)
    assert Image.open(target).size == image.size
    assert source.read_bytes() == data
print(f'{len(records)} оригиналов проверены; производные JPEG воспроизведены отдельно')
