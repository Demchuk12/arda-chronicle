"""Localize the north tile rebake around the changed Forest River, tributary and mountains.

Run after PYTHONPATH=... python tools/bake-terrain.py north. Preserve prior
height and alpha outside compact feathered corridors; this is not a new world map.
"""
import argparse
import importlib.util
import json
from pathlib import Path
import subprocess

HERE = Path(__file__).parent
spec = importlib.util.spec_from_file_location('blend_harbors', HERE / 'blend-harbor-relief.py')
blend = importlib.util.module_from_spec(spec)
spec.loader.exec_module(blend)
BASE = 'd06dabd866b29fea025ba076e340d08e0d087688'

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', default=BASE)
    args = parser.parse_args()
    geography = json.loads(subprocess.check_output(['node', 'tools/export-geography.mjs', 'TA-3019']))
    rivers = {r['id']: r['d'] for r in geography['rivers']}
    paths = [
        # Changed old lower reach and former unnamed western branch.
        'M1409 208 Q1440 224 1454 208 T1516 216 L1548 224 M1304 215 Q1341 192 1359 211 T1409 208',
        'M1409 208' + rivers['forest-river'].split('1409 208', 1)[1],
        rivers['enchanted-river'], rivers['long-marshes-backwaters'],
        'M1352 292 L1398 314 L1434 346',
    ]
    blend.localize(args.base, 'north', 1024, -96, 896, 416, 2, paths)
