"""Build worldwide overview tiles from the GeoNames dumps and Natural Earth roads.

Usage: python scripts/build_overview.py allCountries.zip alternateNamesV2.zip ne_10m_roads.zip OUTPUT
Requires GDAL's ogr2ogr. OUTPUT must be a new directory.
"""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile
import unicodedata
import zipfile

CATEGORIES = {
    b'PPLX': 'suburb', b'MUS': 'museum', b'UNIV': 'college', b'PAL': 'castle',
    b'MNMT': 'monument', b'TMPL': 'place_of_worship', b'ZOO': 'zoo', b'PRK': 'park',
}


def ascii_proper_name(primary, ascii_name):
    plain = ''.join(c for c in unicodedata.normalize('NFKD', primary)
                    if not unicodedata.combining(c))
    return ascii_name if ascii_name.isascii() and plain.casefold() == ascii_name.casefold() else ''


def build_points(gazetteer, names, dest):
    places = {}
    with zipfile.ZipFile(gazetteer) as archive, archive.open('allCountries.txt') as rows:
        for row in rows:
            columns = row.split(b'\t', 8)
            category = CATEGORIES.get(columns[7])
            if not category:
                continue
            r = row.decode().rstrip('\n').split('\t')
            places[columns[0]] = (category, ascii_proper_name(r[1], r[2]), float(r[5]),
                                  float(r[4]), int(r[14] or 0), len(set(r[3].split(','))))
    english = {}
    linked = set()
    with zipfile.ZipFile(names) as archive, archive.open('alternateNamesV2.txt') as rows:
        for row in rows:
            r = row.rstrip(b'\r\n').split(b'\t')
            gid, lang, value = r[1:4]
            if gid not in places:
                continue
            if lang == b'link' and value.startswith((b'https://en.wikipedia.org/wiki/', b'http://en.wikipedia.org/wiki/')):
                linked.add(gid)
            if lang == b'en' and value and not any(r[6:10]):
                # Prefer the primary English name over colloquial, short or historic alternatives.
                priority = (r[4] == b'1', r[5] != b'1')
                if gid not in english or priority > english[gid][0]:
                    english[gid] = (priority, value.decode())
    with (dest/'suburbs.jsonl').open('w') as suburbs, (dest/'landmarks.jsonl').open('w') as landmarks:
        for gid, (category, fallback, lon, lat, population, aliases) in places.items():
            name = english.get(gid, (None, fallback))[1]
            if fallback and len(name) <= 4 and name.islower() and len(fallback) > len(name):
                name = fallback
            if not name or (category != 'suburb' and gid not in linked):
                continue
            props = {'name': name}
            if category == 'suburb':
                props['population'] = population
            else:
                props.update(icon=category, aliases=aliases)
            feature = {'type': 'Feature', 'properties': props,
                       'geometry': {'type': 'Point', 'coordinates': [lon, lat]}}
            print(json.dumps(feature, separators=(',', ':')), file=suburbs if category == 'suburb' else landmarks)


def build(args, scratch):
    build_points(args.gazetteer, args.names, scratch)
    gpkg = str(scratch/'overview.gpkg')
    subprocess.run(['ogr2ogr', '-f', 'GPKG', gpkg, '/vsizip/' + str(args.roads.resolve()),
                    '-nln', 'roads', '-nlt', 'PROMOTE_TO_MULTI', '-select', 'scalerank', '-simplify', '0.012', '-where',
                    "type IN ('Major Highway','Beltway','Secondary Highway','Road','Unknown') AND min_zoom <= 6"], check=True)
    for layer in ['suburbs', 'landmarks']:
        subprocess.run(['ogr2ogr', '-update', gpkg, str(scratch/(layer+'.jsonl')), '-nln', layer], check=True)
    subprocess.run(['ogr2ogr', '-f', 'MVT', str(args.output), gpkg,
                    '-dsco', 'MINZOOM=4', '-dsco', 'MAXZOOM=4', '-dsco', 'EXTENT=8192',
                    '-dsco', 'COMPRESS=NO', '-dsco', 'MAX_SIZE=3000000', '-dsco', 'MAX_FEATURES=90000'], check=True)
    # A zero-length MVT is a valid protobuf Tile with no layers. Serve open-ocean views locally too.
    for x in range(16):
        folder = args.output/'4'/str(x)
        folder.mkdir(exist_ok=True)
        for y in range(16):
            (folder/f'{y}.pbf').touch(exist_ok=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ['gazetteer', 'names', 'roads', 'output']:
        parser.add_argument(key, type=Path)
    args = parser.parse_args()
    if args.output.exists():
        parser.error('Choose a new output directory.')
    with tempfile.TemporaryDirectory() as directory:
        build(args, Path(directory))
