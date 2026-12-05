"""Build the route explorer from a paired Bengaluru GTFS archive."""
import csv, io, json, sys, zipfile
from collections import defaultdict
from pathlib import Path

out = Path(__file__).resolve().parents[1] / 'dist/data'
out.mkdir(exist_ok=True, parents=True)
archive = zipfile.ZipFile(sys.argv[1])
def rows(name):
    return csv.DictReader(io.TextIOWrapper(archive.open(name+'.txt'), encoding='utf-8-sig'))
def save(name, data):
    (out/name).write_text(json.dumps(data, separators=(',',':'), ensure_ascii=False))
routes = {r['route_id']:[r['route_short_name'],r['route_long_name']] for r in rows('routes')}
stops = {s['stop_id']:[s['stop_name'],float(s['stop_lon']),float(s['stop_lat'])] for s in rows('stops')}
seen = set()
patterns = {}
for t in rows('trips'):
    key = (t['route_id'], t['trip_headsign'], t['direction_id'], t['shape_id'])
    if key not in seen:
        seen.add(key)
        patterns[t['trip_id']] = key
sequences = defaultdict(list)
for t in rows('stop_times'):
    if t['trip_id'] in patterns:
        sequences[t['trip_id']].append((int(t['stop_sequence']),t['stop_id']))
shapes = defaultdict(list)
for p in rows('shapes'):
    shapes[p['shape_id']].append((int(p['shape_pt_sequence']),[float(p['shape_pt_lon']),float(p['shape_pt_lat'])]))
catalog = []
for i,(trip,(rid,head,direction,shape)) in enumerate(patterns.items()):
    ids = [s for _,s in sorted(sequences[trip]) if s in stops]
    if not ids: continue
    label,desc = routes[rid]
    catalog.append([label,head or stops[ids[-1]][0],ids,rid,shape])
save('routes.json',catalog)
save('stops.json',stops)
buckets = defaultdict(dict)
for shape,points in shapes.items():
    buckets[sum(shape.encode())%128][shape]=[xy for _,xy in sorted(points)]
for bucket,lines in buckets.items():save(f'shapes-{bucket}.json',lines)
print(len(routes),len(catalog),len(stops))
