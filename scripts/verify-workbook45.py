"""Verify the supplied edition and all decoded page pixels. Requires PyMuPDF and Pillow."""
import hashlib
import sys
from pathlib import Path

import pymupdf
from PIL import Image

source = Path(sys.argv[1])
folder = Path(__file__).resolve().parents[1] / 'assets' / 'workbook45'
if hashlib.sha256(source.read_bytes()).hexdigest() != '15181bd0cdbddf7cbb3a2fe6f409c043cbe1a593ad35b90ca829e7cb27040a78':
    raise ValueError('Unexpected Workbook PDF edition')
with pymupdf.open(source) as document:
    for number, page in enumerate(document, 6):
        scale = 1650 / page.rect.width
        pix = page.get_pixmap(matrix=pymupdf.Matrix(scale, scale))
        with Image.open(folder / f'{number}.webp') as image:
            if image.size != (pix.width, pix.height) or image.tobytes() != pix.samples:
                raise ValueError(f'Page {number} differs from the PDF render')
    print(f'{len(document)} pages verified')
