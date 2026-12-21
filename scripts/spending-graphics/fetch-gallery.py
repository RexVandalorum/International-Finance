"""Fetch the verified public-domain gallery sources and optimize for offline game."""
import hashlib, io, json, time, urllib.request, urllib.parse
from pathlib import Path
from PIL import Image, ImageOps
ROOT=Path(__file__).resolve().parents[2]
rows=json.loads((ROOT/'docs/gallery-sources.json').read_text())['artworks']
target=ROOT/'src/assets/spending'
target.mkdir(parents=True,exist_ok=True)
assert len(rows)==18 and len({r['id'] for r in rows})==18
for row in rows:
    file=row['file']; md5=hashlib.md5(file.encode()).hexdigest()
    url=f'https://upload.wikimedia.org/wikipedia/commons/{md5[0]}/{md5[:2]}/{urllib.parse.quote(file)}'
    req=urllib.request.Request(url,headers={'User-Agent':'TheIronBaronsGallery/1.0 (https://github.com/RexVandalorum/International-Finance; public-domain art assets)'})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req,timeout=40) as response:
                raw=response.read(50*1024*1024+1)
            assert len(raw)<=50*1024*1024
            break
        except Exception:
            if attempt==2: raise
            time.sleep(5*(attempt+1))
    with Image.open(io.BytesIO(raw)) as original:
        im=ImageOps.exif_transpose(original).convert('RGB')
        im.thumbnail((540,540),Image.Resampling.LANCZOS)
        assert min(im.size)>=150
        output=target/f"painting-{row['id']}.webp"
        im.save(output,'WEBP',quality=84,method=6)
        print(row['id'],im.size,output.stat().st_size,hashlib.sha256(output.read_bytes()).hexdigest(),flush=True)
    time.sleep(1)
assert len(list(target.glob('painting-*.webp')))==18
