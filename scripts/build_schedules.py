"""Build lazy IST timetable shards from the very same Reclaim/Vonter zip used for import_gtfs.py.
Times and service calendars are ODbL. Join by pattern and verify the entire stop sequence.
"""
import csv
import io
import json
import sys
import zipfile
from collections import defaultdict
from pathlib import Path

data = Path(__file__).resolve().parents[1]/'dist/data'
routes = json.loads((data/'routes.json').read_text())
patterns = {(r[3], r[4]): i for i,r in enumerate(routes)}
assert len(patterns) == len(routes)
source = zipfile.ZipFile(sys.argv[1])

def read(name):
    return csv.DictReader(io.TextIOWrapper(source.open(name+'.txt'),encoding='utf-8-sig'))

days = 'monday tuesday wednesday thursday friday saturday sunday'.split()
cal = {c['service_id']: [int(c['start_date']), int(c['end_date']),
       sum(int(c[d]) << i for i,d in enumerate(days))] for c in read('calendar')}
if 'calendar_dates.txt' in source.namelist():
    raise ValueError('Review exceptional service dates before rebuilding')
trips = {t['trip_id']: (patterns[(t['route_id'],t['shape_id'])],t['service_id']) for t in read('trips')}
def seconds(value):
    h,m,s = map(int,value.split(':'))
    return h*3600 + m*60 + s
times = defaultdict(list)
for row in read('stop_times'):
    if row['departure_time'] != row['arrival_time']:
        raise ValueError('Separate arrival and departure times required')
    times[row['trip_id']].append((int(row['stop_sequence']),row['stop_id'],seconds(row['arrival_time'])))
shards = defaultdict(dict)
dropped = 0
for trip,(idx,service) in trips.items():
    sequence = sorted(times.pop(trip,[]))
    if [stop for _,stop,_ in sequence] != routes[idx][2]:
        dropped += 1
        continue
    values = [t for _,_,t in sequence]
    assert values == sorted(values) and values[0]<86400 and values[-1]<172800
    shards[idx%128].setdefault(idx,[]).append([*cal[service],*values])
if sum(map(len,shards.values())) != len(routes):
    raise ValueError('Missing timetable pattern')
out = data/'schedules'
out.mkdir(exist_ok=True)
(data/'schedule-counts.json').write_text(json.dumps([len(shards[i%128][i]) for i in range(len(routes))],separators=(',',':')))
for key,group in shards.items():
    # Stable identifiers also prevent an old shard from presenting times on a different route.
    records = {str(i): [routes[i][3],routes[i][4],rows] for i,rows in group.items()}
    (out/f'{key}.json').write_text(json.dumps(records,separators=(',',':')))
print(f'{len(trips)-dropped} trips across {len(routes)} patterns. Excluded {dropped} stop sequence mismatches.')
