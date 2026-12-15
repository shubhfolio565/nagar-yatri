"""Build adult INR estimates from the paired Reclaim/Vonter BMTC GTFS archive.

Run after import_gtfs.py and build_schedules.py. Requires GTFS Fares v1
with route-specific zone pairs grouped by route, single tickets only.
https://maps.reclaim.city/gtfs/bengaluru.zip · https://github.com/Vonter/bmtc-gtfs
Adapted fare data under ODbL 1.0. See docs/fares.md.
"""
import argparse
import base64
import csv
from collections import Counter, defaultdict
from datetime import datetime
from decimal import Decimal
import hashlib
import io
import itertools
import json
from pathlib import Path
import zipfile

SHARDS = 32


def csv_rows(archive, table):
    with archive.open(table + '.txt') as raw:
        yield from csv.DictReader(io.TextIOWrapper(raw, encoding='utf-8-sig'))


def verify_patterns(archive, routes):
    """Pin each matrix to an actual trip with the same ordered platform IDs."""
    patterns = {(route[3], route[4]): i for i, route in enumerate(routes)}
    first = {}
    for trip in csv_rows(archive, 'trips'):
        first.setdefault((trip['route_id'], trip['shape_id']), trip['trip_id'])
    if len(patterns) != len(routes) or patterns.keys() != first.keys():
        raise ValueError('Route/shape mismatch. Rebuild routes and schedules from the same GTFS.')
    by_trip = {trip: patterns[key] for key, trip in first.items()}
    order = defaultdict(list)
    for stop in csv_rows(archive, 'stop_times'):
        i = by_trip.get(stop['trip_id'])
        if i is not None:
            order[i].append((int(stop['stop_sequence']), stop['stop_id']))
    for i, route in enumerate(routes):
        if [stop for _, stop in sorted(order[i])] != route[2]:
            raise ValueError(f'Platform sequence mismatch on pattern {i}')


def fare_prices(archive):
    prices = {}
    for attr in csv_rows(archive, 'fare_attributes'):
        price = Decimal(attr['price'])
        if attr['currency_type'] != 'INR' or attr['agency_id'] != 'BMTC' or attr['transfers'] != '0':
            raise ValueError('Review currency, agency and transfer policy before importing')
        if price < 0 or price != int(price) or attr['fare_id'] in prices:
            raise ValueError('Review nonstandard fare or duplicate fare_id')
        prices[attr['fare_id']] = int(price)
    table = [None] + sorted(set(prices.values()))
    if len(table) > 256:
        raise ValueError('Price index no longer fits one byte')
    return table, {code: table.index(price) for code, price in prices.items()}


def quoted_pairs(rules, codes, counts):
    """An ambiguous or invalid rule can never be replaced by a later quote."""
    result = {}
    for rule in rules:
        counts['rules'] += 1
        pair = rule['origin_id'], rule['destination_id']
        if not all(pair) or rule['contains_id']:
            raise ValueError('Review wildcard or intermediate-zone rules before importing')
        value = codes[rule['fare_id']]
        if pair in result and result[pair] != value:
            if result[pair]:
                counts['conflicts'] += 1
            result[pair] = 0
        else:
            result[pair] = value
    return result


def encode(platforms, zones, pairs):
    # Fares v1 cannot distinguish two visits to the same zone on one pattern.
    stops = [zones[stop] for stop in platforms]
    visits = Counter(stops)
    unique = [zone if zone and visits[zone] == 1 else None for zone in stops]
    # Upper triangle, i < j in boarding order. Index 0 always means unavailable.
    return bytes(pairs.get((a, b), 0) for a, b in itertools.combinations(unique, 2))


def build(archive, routes, out):
    verify_patterns(archive, routes)
    info, = csv_rows(archive, 'feed_info')
    start, end = (info[key] for key in ('feed_start_date', 'feed_end_date'))
    if datetime.strptime(start, '%Y%m%d') > datetime.strptime(end, '%Y%m%d'):
        raise ValueError('Invalid feed validity period')
    zones = {s['stop_id']: s['zone_id'] for s in csv_rows(archive, 'stops')}
    table, codes = fare_prices(archive)
    counts = Counter(patterns=len(routes), conflicts=0)
    by_route = defaultdict(list)
    shards = [{} for _ in range(SHARDS)]
    for i, route in enumerate(routes):
        by_route[route[3]].append(i)
        n = len(route[2])
        counts['possible_pairs'] += n * (n - 1) // 2
    # Stream one route at a time instead of loading millions of quotes.
    seen = set()
    rules = csv_rows(archive, 'fare_rules')
    for rid, group in itertools.groupby(rules, key=lambda row: row['route_id']):
        if rid in seen or rid not in by_route:
            raise ValueError(f'Review unsorted or unknown route {rid}')
        seen.add(rid)
        pairs = quoted_pairs(group, codes, counts)
        for i in by_route[rid]:
            _, _, ids, _, shape = routes[i]
            data = encode(ids, zones, pairs)
            matched = len(data) - data.count(0)
            if matched:
                counts['priced_pairs'] += matched
                counts['priced_patterns'] += 1
                shards[i % SHARDS][i] = [rid, shape, ids, base64.b64encode(data).decode('ascii')]
    if not seen:
        raise ValueError('No usable fare data')
    out.mkdir(parents=True, exist_ok=True)
    for i, patterns in enumerate(shards):
        shard = dict(start=int(start), end=int(end), prices=table, patterns=patterns)
        (out / f'{i}.json').write_text(json.dumps(shard, sort_keys=True, separators=(',', ':')))
    print(f"Feed {info['feed_version']} ({start}–{end}), {len(seen)} route IDs covered")
    print(dict(counts))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('gtfs', type=Path)
    parser.add_argument('--data', type=Path, default=Path(__file__).resolve().parents[1] / 'dist/data')
    parser.add_argument('--out', type=Path)
    args = parser.parse_args()
    with args.gtfs.open('rb') as source:
        print('GTFS SHA-256:', hashlib.file_digest(source, 'sha256').hexdigest())
    with zipfile.ZipFile(args.gtfs) as gtfs:
        build(gtfs, json.loads((args.data / 'routes.json').read_text()), args.out or args.data / 'fares')
