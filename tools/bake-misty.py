"""Build the Misty Mountains height tile from the Arda QGIS GeoPackage.

Run with Python 3, GDAL, SciPy, NumPy and Pillow. No dependencies at runtime.
"""
import argparse
from erosion import incise
from pathlib import Path

import numpy as np
from osgeo import gdal, ogr
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates

gdal.UseExceptions()
ogr.UseExceptions()
parser = argparse.ArgumentParser()
parser.add_argument("package")
parser.add_argument("--output", type=Path, default=Path("public/terrain/misty.png"))
parser.add_argument("--tiff", type=Path, help="Optional QGIS elevation raster")
args = parser.parse_args()
db = ogr.Open(args.package)
# Two samples per map unit. QGIS uses north-positive Y.
width, height = 768, 1536
transform = (768, 0.5, 0, -16, 0, -0.5)
rng = np.random.default_rng(395)
y, x = np.indices((height, width), dtype=np.float32)


def distance(layer, where=None):
    mask = gdal.GetDriverByName("MEM").Create("", width, height, 1, gdal.GDT_Byte)
    mask.SetGeoTransform(transform)
    features = db.GetLayerByName(layer)
    features.SetAttributeFilter(where)
    gdal.RasterizeLayer(mask, [1], features, burn_values=[1])
    data = mask.ReadAsArray()
    if not data.any():
        raise ValueError("Missing features in " + layer)
    return distance_transform_edt(data == 0) * 0.5


def noise(period):
    grid = rng.standard_normal((height // period + 4, width // period + 4))
    return map_coordinates(grid, [y / period + 1, x / period + 1], order=3)


ridge = distance("TA_ranges", "id = 'misty'")
spurs = distance("TA_ranges", "id IN ('angmar','northern-spur','southern-spur')")
valley = distance("TA_rivers")
# Warp the spine at several scales before carving the mapped waterways.
u = x + 14 * noise(74) + 5 * noise(27) + 1.6 * noise(9)
v = y + 10 * noise(98) + 4 * noise(29)
r = map_coordinates(ridge, [v, u], mode="nearest", order=1)
shoulder = np.exp(-r / 48)
z = 71 * np.exp(-r / 30) + 28 * np.exp(-spurs / 20)
z += shoulder * (11 * noise(77) + 6 * noise(28))
for size, amplitude in [(46, 12), (22, 6), (10, 3), (5, 1.4)]:
    z += shoulder * amplitude * (0.65 - np.abs(noise(size)))
z *= 1 - 0.52 * np.exp(-valley / 5)
for _ in range(3):
    z = incise(z)
z = gaussian_filter(np.clip(z + 15, 6, 110), 0.85)
# Store 12 significant bits in two channels, preserving linear interpolation.
packed = np.rint(z * 32).astype(np.uint16)
rgb = np.stack((packed >> 4, (packed & 15) * 16, np.zeros_like(packed)), axis=-1)
args.output.parent.mkdir(parents=True, exist_ok=True)
Image.fromarray(rgb.astype(np.uint8)).save(args.output)
if args.tiff:
    tif = gdal.GetDriverByName("GTiff").Create(
        str(args.tiff), width, height, 1, gdal.GDT_Float32, ["COMPRESS=DEFLATE"]
    )
    tif.SetGeoTransform(transform)
    tif.GetRasterBand(1).WriteArray(z)
    tif.FlushCache()
