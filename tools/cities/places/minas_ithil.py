"""The restored northern-gate city in the Morgul vale before T.A. 2002.

The Silmarillion, Of the Rings of Power and the Third Age; The Lord of the
Rings, Appendix B. The exact streets and crown of the tower are not attested.
One shared terrain and building vocabulary permits a credible before/after
comparison; Isildur's original White Tree is not reconstructed here.
"""
from places.minas_morgul import build as build_vale


def build():
    return build_vale(fallen=False)
