"""Pack the CC0 Khronos BarramundiFish GLB using Pillow. Pass the upstream GLB as argv[1]."""
from io import BytesIO
from pathlib import Path
import json, struct, sys
from PIL import Image

data = Path(sys.argv[1]).read_bytes()
end = 20 + struct.unpack_from('<I', data, 12)[0]
doc = json.loads(data[20:end])
binary = data[end + 8:]
views = doc['bufferViews']
packed = bytearray(binary[:views[5]['byteOffset']])
for image in doc['images']:
    view = views[image['bufferView']]
    start = view['byteOffset']
    pixels = Image.open(BytesIO(binary[start:start + view['byteLength']])).convert('RGB')
    pixels.thumbnail((512, 512), Image.Resampling.LANCZOS)
    stream = BytesIO()
    pixels.save(stream, 'JPEG', quality=88, subsampling=0)
    image['mimeType'] = 'image/jpeg'
    view.update(byteOffset=len(packed), byteLength=stream.tell())
    packed.extend(stream.getvalue())
    packed.extend(bytes(-len(packed) % 4))
doc['buffers'][0]['byteLength'] = len(packed)
meta = json.dumps(doc, separators=(',', ':')).encode()
meta += b' ' * (-len(meta) % 4)
header = struct.pack('<4sIII4s', b'glTF', 2, 28 + len(meta) + len(packed), len(meta), b'JSON')
Path('public/models/reef.glb').write_bytes(header + meta + struct.pack('<I4s', len(packed), b'BIN') + packed)
