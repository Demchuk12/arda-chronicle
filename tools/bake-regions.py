"""Build paired overview and regional elevation rasters using the Arda GIS layers."""
import argparse
from pathlib import Path

import numpy as np
from osgeo import gdal, ogr
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from erosion import incise

gdal.UseExceptions()
ogr.UseExceptions()
parser = argparse.ArgumentParser()
parser.add_argument('package')
parser.add_argument('regions', nargs='*')
args = parser.parse_args()
db = ogr.Open(args.package)
output = Path('public/terrain')
output.mkdir(parents=True, exist_ok=True)

# Bounds use the web atlas convention. The smaller height classes are foothills.
# Keep the interior of each tile clear of unrelated ridges.
regions = [
    ('beleriand', 'FA', -448, -64, 768, 864, 2, [
        (72, 'ered-engrin ered-wethrin'), (48, 'west-hithlum nevrast echoriath ered-gorgoroth'),
        (32, 'dorthonion himring andram falas-hills')]),
    ('numenor', 'SA', -688, 544, 480, 448, 2, [(69, 'meneltarma')]),
    ('aman', 'SA', -1248, 0, 800, 1728, 1, [
        (83, 'pelori-north pelori-south'), (99, 'taniquetil'),
        (37, 'pelori-northern-spurs pelori-southern-spurs')]),
    ('gondor', 'TA', 672, 808, 608, 320, 2, [(64, 'white')]),
    ('mordor', 'TA', 1280, 608, 688, 672, 2, [(61, 'ash shadow'), (91, 'orodruin')]),
    ('north', 'TA', 1024, -96, 896, 416, 2, [(59, 'grey'), (84, 'erebor'), (37, 'iron-hills')]),
    ('lindon', 'TA', 288, 128, 384, 688, 2, [(52, 'blue blue-south'), (27, 'emyn-uial')]),
    ('harad', 'TA', 1376, 1280, 544, 864, 1, [(57, 'harad'), (42, 'near-harad')]),
    ('east', 'TA', 1968, -96, 528, 1248, 1, [(74, 'eastern'), (48, 'mountains-of-the-moon')]),
    ('sun', 'SA', 2496, -32, 448, 1696, 1, [(82, 'walls-of-sun')]),
]


def bake(name, era, left, top, w, h, scale, ranges):
    width, height = w * scale, h * scale
    rng = np.random.default_rng(sum((i+1)*ord(c) for i,c in enumerate(name)))
    y, x = np.indices((height, width), dtype=np.float32)

    def distance(kind, names=None):
        mask = gdal.GetDriverByName('MEM').Create('', width, height, 1, gdal.GDT_Byte)
        mask.SetGeoTransform((left, 1 / scale, 0, -top, 0, -1 / scale))
        layer = db.GetLayerByName(era + '_' + kind)
        layer.SetAttributeFilter('id IN (' + ','.join(repr(c) for c in names.split()) + ')' if names else None)
        gdal.RasterizeLayer(mask, [1], layer, burn_values=[1])
        data = mask.ReadAsArray()
        if not data.any():
            if names:
                raise ValueError(names)
            return np.full(x.shape, 500)
        return distance_transform_edt(data == 0) / scale

    def noise(size):
        period = size * scale
        grid = rng.standard_normal((height // period + 4, width // period + 4))
        return map_coordinates(grid, [y / period + 1, x / period + 1], order=3)

    u = x + scale * (6 * noise(37) + 3 * noise(13) + noise(5))
    v = y + scale * (5 * noise(43) + 3 * noise(18) + noise(4))
    z = np.zeros_like(x)
    for peak, ids in ranges:
        d = distance('ranges', ids)
        warped = map_coordinates(d, [v, u], mode='nearest', order=1)
        # Anchor isolated summits to the labelled peak.
        if ids in ('erebor', 'meneltarma', 'orodruin', 'taniquetil'):
            warped = .8 * d + .2 * warped
        z = np.maximum(z, peak * np.exp(-warped / (12 + peak * .24)))
    envelope = np.minimum(1, z / 25)
    z += envelope * (8 * noise(43) + 3 * noise(16))
    for size, amplitude in [(26, 10), (12, 5), (5, 2.7), (3, 1.2)]:
        z += envelope * amplitude * (.68 - abs(noise(size)))
    z *= 1 - .55 * np.exp(-distance('rivers') / 5)
    for _ in range(3):
        z = incise(z)
    z = gaussian_filter(np.maximum(0, z), .88)
    # Blend back to the existing field over the outer 40 map units.
    edge = np.minimum(np.minimum(x, width-1-x), np.minimum(y, height-1-y))
    blend = np.clip(edge / (40 * scale), 0, 1)
    blend *= blend * (3 - 2 * blend)
    for suffix, factor in [('', 1), ('-overview', 2 * scale)]:
        def average(a):
            return a.reshape(height // factor, factor, width // factor, factor).mean((1, 3))
        packed = np.rint(average(z) * 16).astype(np.uint16)
        rgb = np.stack((packed >> 4, (packed & 15) * 16, average(blend) * 255), axis=-1)
        Image.fromarray(rgb.astype(np.uint8)).save(output / (name + suffix + '.png'))
    print(name, width, height, flush=True)


for region in regions:
    if not args.regions or region[0] in args.regions:
        bake(*region)
