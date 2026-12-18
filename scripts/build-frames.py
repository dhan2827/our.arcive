"""Rebuild frame WebP assets and manifest from the original transparent PNGs.

Requires Pillow, numpy, and opencv-python. Run: python scripts/build-frames.py
"""
from pathlib import Path
import json
import os
import shutil
import tempfile

import cv2
import numpy as np
from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(os.environ.get('OUR_ARCIVE_FRAME_SOURCE', r'D:\frame-baru-raw\frame'))
DEST = ROOT / 'public' / 'frames'
MANIFEST = ROOT / 'src' / 'data' / 'frames-manifest.json'
AUDIT = ROOT / 'FRAME_AUDIT.md'

def describe(stem):
    clean = stem
    if stem.startswith(('01-', '02-', '03-', '04-', '05-', '06-', '07-', '08-')):
        clean = stem[3:]
    clean = clean.removesuffix('-3-pose')
    labels = {
        'dongker-3-pose-transparan': 'Dongker · Klasik',
        'the-1975-just-look': 'The 1975 · Just Look',
        'the-1975-about-you': 'The 1975 · About You',
        'fr': 'FR · Arsip', 'fr2': 'FR · Bingkai',
        'danbiru': 'Dan Biru', 'neckdeep': 'Neck Deep',
    }
    label = labels.get(clean) or labels.get(stem)
    if not label:
        label = clean.replace('alkateri-', 'Alkateri · ').replace('dongker-', 'Dongker · ').replace('-', ' ').title()
    category = 'alkateri' if 'alkateri' in stem else 'dongker' if 'dongker' in stem else 'the1975' if 'the-1975' in stem else 'poster' if stem[:2] in {'01','02','03','04','05','06'} and stem.split('-', 1)[1] in {'breaking-news','bestie-quote','friend-series','stories-that-grow','bestie-of-the-week','daily-motivation'} else 'lainnya'
    return label, category

def slots_from_alpha(image):
    alpha = np.asarray(image.getchannel('A'))
    transparent = (alpha < 8).astype(np.uint8)
    count, _, stats, _ = cv2.connectedComponentsWithStats(transparent, 8)
    frame_area = image.width * image.height
    candidates = []
    for x, y, w, h, area in stats[1:]:
        if area < frame_area * .018 or w < image.width * .12 or h < image.height * .08:
            continue
        candidates.append({'x': int(x), 'y': int(y), 'w': int(w), 'h': int(h), 'radius': 0})
    candidates.sort(key=lambda slot: (round(slot['y'] / max(1, image.height * .12)), slot['x'], slot['y']))
    return candidates

def main():
    files = sorted(SOURCE.glob('*.png'))
    if len(files) != 24:
        raise RuntimeError(f'Expected 24 source PNGs, found {len(files)}')
    with tempfile.TemporaryDirectory(dir=ROOT / 'public', prefix='.frames-build-') as temp:
        output = Path(temp)
        (output / 'thumbs').mkdir()
        manifest = []
        for source in files:
            image = Image.open(source).convert('RGBA')
            slots = slots_from_alpha(image)
            if not 1 <= len(slots) <= 5:
                raise RuntimeError(f'Unexpected slot count {len(slots)}: {source.name}')
            stem = source.stem
            expected = {'01-breaking-news': 1, '02-bestie-quote': 5, '03-friend-series': 3,
                        '04-stories-that-grow': 2, '05-bestie-of-the-week': 2,
                        '06-daily-motivation': 5, '07-the-1975-just-look': 4,
                        '08-the-1975-about-you': 2}.get(stem, 3)
            if len(slots) != expected:
                raise RuntimeError(f'Expected {expected} slots, found {len(slots)}: {source.name}')
            label, category = describe(stem)
            layout = 'poster' if image.width / image.height > .5 else 'strip'
            name = f'{stem}.webp'
            image.save(output / name, 'WEBP', lossless=True, method=6, exact=True)
            if ImageChops.difference(image, Image.open(output / name).convert('RGBA')).getbbox():
                raise RuntimeError(f'Lossless pixel check failed: {source.name}')
            thumb = image.copy()
            thumb.thumbnail((380, 1140), Image.Resampling.LANCZOS)
            thumb.save(output / 'thumbs' / name, 'WEBP', quality=82, method=5)
            manifest.append({'id': stem, 'name': label, 'category': category, 'layout': layout,
                             'poseCount': len(slots), 'slotCount': len(slots), 'canvasWidth': image.width,
                             'canvasHeight': image.height, 'file': f'/frames/{name}',
                             'thumbnail': f'/frames/thumbs/{name}', 'slots': slots})
            print(f'{source.name}: {image.width}x{image.height}, {len(slots)} slots, {source.stat().st_size} -> {(output / name).stat().st_size}')
        if DEST.resolve() != (ROOT / 'public' / 'frames').resolve():
            raise RuntimeError('Unexpected output path')
        if DEST.exists():
            shutil.rmtree(DEST)
        shutil.move(str(output), str(DEST))
        MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        rows = ['# Audit 24 frame', '', '| File WebP | Label UI | Dimensi | Layout / slot | PNG lama → WebP baru |', '| --- | --- | --- | --- | --- |']
        for frame in manifest:
            stem = frame['id']
            old_size = (SOURCE / f'{stem}.png').stat().st_size
            new_size = (DEST / f'{stem}.webp').stat().st_size
            rows.append(f"| `{stem}.webp` | {frame['name']} | {frame['canvasWidth']}×{frame['canvasHeight']} | {frame['layout']} / {frame['poseCount']} | {old_size:,} → {new_size:,} B |")
        total = sum(path.stat().st_size for path in DEST.rglob('*') if path.is_file())
        rows.extend(['', f'Total `public/frames/` termasuk thumbnail: **{total:,} B ({total / 1048576:.2f} MiB)**.',
                     'Seluruh WebP utama disimpan lossless dengan alpha asli; thumbnail memakai WebP kualitas 82.', ''])
        AUDIT.write_text('\n'.join(rows), encoding='utf-8')

if __name__ == '__main__':
    main()
