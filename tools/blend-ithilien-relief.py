"""Preserve unrelated Mordor geography after adding Ithilien waterways and hills.

Run after `python tools/bake-terrain.py mordor` with the preceding release
available as --base. Only the new waterways and Emyn Arnen's local
neighborhoods are blended; distant mountains keep byte-identical relief.
"""
import argparse
import importlib.util
import json
from pathlib import Path
import subprocess

HERE = Path(__file__).parent
spec = importlib.util.spec_from_file_location("blend_harbors", HERE / "blend-harbor-relief.py")
blend = importlib.util.module_from_spec(spec)
spec.loader.exec_module(blend)
BASE = "bb5c2b9977a2f2fe9900fe9e50fcf5171a3a989b"

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default=BASE)
    opts = parser.parse_args()
    geography = json.loads(subprocess.check_output(["node", "tools/export-geography.mjs", "TA-3019"]))
    rivers = {river["id"]: river["d"] for river in geography["rivers"]}
    paths = [rivers["morgulduin"], rivers["henneth-stream"], "M1294 984 L1304 982 L1312 990"]
    blend.localize(opts.base, "mordor", 1280, 608, 688, 672, 2, paths)
