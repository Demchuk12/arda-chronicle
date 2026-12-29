"""Dale during the late Desolation of Smaug; same terrain and settlement footprints."""
from places.dale import build as town


def build():
    return town(ruined=True)
