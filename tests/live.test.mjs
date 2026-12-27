import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {createRequire} from 'node:module';
import index from '../backend/live-index.json' with {type: 'json'};
import {createLiveReader} from '../backend/live.mjs';

const start = 1800000000;
const require = createRequire(new URL('../backend/package.json', import.meta.url));
const message = require('gtfs-realtime-bindings').transit_realtime.FeedMessage;
const [routeId, direction, shape, [tripId]] = index.groups.find(([id]) => index.routes[id] === '500-D');
const [alternateTrip, alternateRoute] = Object.entries(index.routeOnly)[0];

function snapshot(time) {
  const entity = [tripId, alternateTrip].map((id, i) => ({
    id: String(i),
    vehicle: {
      vehicle: {id: 'bus-' + i}, trip: {tripId: id}, stopId: 'platform',
      position: {latitude: 12.9, longitude: 77.6}, timestamp: String(time - 85),
    },
  }));
  return {header: {gtfsRealtimeVersion: '2.0', timestamp: String(time)}, entity};
}

function binary(data) {
  return new Response(message.encode(message.fromObject(data)).finish());
}

// Run the deployment migration and the production SQL against SQLite.
function database(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const folder = new URL('../drizzle/', import.meta.url);
  const journal = JSON.parse(readFileSync(new URL('meta/_journal.json', folder)));
  for (const entry of journal.entries) db.exec(readFileSync(new URL(entry.tag + '.sql', folder), 'utf8'));
  return {
    prepare(sql) {
      const statement = db.prepare(sql);
      return {
        first: async () => statement.get() ?? null,
        bind(...args) {
          const values = args.map(arg => arg instanceof ArrayBuffer ? new Uint8Array(arg) : arg);
          return {first: async () => statement.get(...values) ?? null};
        },
      };
    },
  };
}

test('workers share one poll and recalculate ages and route filters on cached positions', async t => {
  const db = database(t);
  let now = start * 1000, polls = 0;
  const reader = () => createLiveReader({
    clock: () => now,
    fetchFeed: async () => { polls++; return binary(snapshot(start)); },
  });
  const first = reader();
  const [city, route] = await Promise.all([first(null, db), first(routeId, db)]);
  assert.equal(city.vehicles.length, 2);
  assert.equal(route.vehicles.length, 1);
  assert.equal(route.vehicles[0].direction, direction);
  assert.equal(route.vehicles[0].shapeId, shape);
  assert.equal(route.vehicles[0].freshness, 'fresh');
  now += 6000;
  const second = reader();
  const older = await second(null, db);
  assert.equal(older.vehicles[0].freshness, 'stale');
  const [partial] = (await second(alternateRoute, db)).vehicles;
  assert.equal(partial.assignment, 'route_only');
  assert.deepEqual([partial.shapeId, partial.direction, partial.reportedStop], [null, null, null]);
  assert.deepEqual((await reader()('unknown', db)).vehicles, []);
  assert.equal(polls, 1);
});

test('competing cold workers respect the lock, share an outage and recover via JSON', async t => {
  const db = database(t);
  let now = start * 1000;
  const calls = [];
  const reader = () => createLiveReader({
    clock: () => now, warn() {},
    fetchFeed: async url => {
      calls.push(url.split('.').at(-1));
      return calls.length === 1 ? new Response(null, {status: 522}) : Response.json(snapshot(now / 1000));
    },
  });
  const [a, b] = await Promise.all([reader()(null, db), reader()(null, db)]);
  assert.equal(a.reason, 'upstream_http_522');
  assert.equal(b.reason, 'refreshing');
  assert.equal(b.retryAfter, 2);
  now += 10000;
  const down = await reader()(null, db);
  assert.equal(down.reason, 'upstream_http_522');
  assert.equal(down.retryAfter, 20);
  assert.equal(down.vehicles, null);
  now += 20000;
  const back = await reader()(routeId, db);
  assert.equal(back.status, 'available');
  assert.equal(back.vehicles.length, 1);
  assert.deepEqual(calls, ['pb','json']);
});

test('bad input, a timeout or an expired snapshot cannot masquerade as zero buses', async t => {
  const db = database(t);
  let now = start * 1000;
  const responses = [
    () => binary(snapshot(start)),
    () => { throw new DOMException('expired','TimeoutError'); },
    () => Response.json(snapshot(start - 1)),
    () => new Response('not a protobuf'),
    () => Response.json(snapshot(start + 10000)),
    () => binary(snapshot(start + 1)),
    () => Response.json({...snapshot(now / 1000), entity: []}),
  ];
  const read = createLiveReader({clock: () => now, warn() {}, fetchFeed: () => responses.shift()()});
  assert.equal((await read(null, db)).status, 'available');
  for (const reason of ['upstream_timeout','feed_regression','invalid_feed','invalid_feed_time','feed_expired']) {
    now += 70000;
    const failure = await read(null, db);
    assert.equal(failure.reason, reason);
    assert.equal(failure.lastSuccessAt, start);
    assert.equal(failure.vehicles, null);
  }
  now += 30000;
  assert.deepEqual((await read(null, db)).vehicles, []);
});

test('every exact live trip group agrees with the paired route and schedule count', () => {
  const read = file => JSON.parse(readFileSync(new URL('../dist/data/'+file+'.json',import.meta.url)));
  const catalog = read('routes');
  const counts = read('schedule-counts');
  const groups = new Map(index.groups.map(group => [group[0]+'/'+group[2],group]));
  const tripIds = new Set(Object.keys(index.routeOnly));
  assert.equal(groups.size, catalog.length);
  for (const [i, [name, head, , id, shapeId]] of catalog.entries()) {
    const group = groups.get(id+'/'+shapeId);
    assert.equal(index.routes[id], name);
    assert.equal(group[1], head);
    assert.equal(group[3].length, counts[i]);
    for (const trip of group[3]) {
      assert.ok(!tripIds.has(trip));
      tripIds.add(trip);
    }
  }
});

test('the five-minute feed limit applies to cache hits as well as network reads', async () => {
  let now = start * 1000;
  const read = createLiveReader({clock: () => now, fetchFeed: () => binary(snapshot(start - 299))});
  assert.equal((await read()).status, 'available');
  now += 2000;
  const expired = await read();
  assert.equal(expired.reason, 'feed_expired');
  assert.equal(expired.vehicles, null);
});

test('a timed-out poll cannot overwrite the next worker’s result', async t => {
  const db = database(t);
  let now = start * 1000, release, ready;
  const started = new Promise(resolve => { ready = resolve; });
  const slow = createLiveReader({clock: () => now, warn() {}, fetchFeed: () => {
    ready();
    return new Promise(resolve => { release = resolve; });
  }});
  const fast = () => createLiveReader({clock: () => now, fetchFeed: () => binary(snapshot(now / 1000))});
  const pending = slow(null, db);
  await started;
  now += 31000;
  const newer = await fast()(null, db);
  release(binary(snapshot(start)));
  assert.equal((await pending).status, 'unavailable');
  assert.equal((await fast()(null, db)).feedAt, newer.feedAt);
});

test('an abandoned refresh cannot block the next lease on the same worker', async t => {
  const db = database(t);
  let now = start * 1000, polls = 0, release;
  const blocked = new Promise(resolve => { release = resolve; });
  const read = createLiveReader({
    clock: () => now, warn() {},
    fetchFeed: () => ++polls === 1 ? blocked : binary(snapshot(now / 1000)),
  });
  const first = read(null, db);
  await new Promise(setImmediate);
  assert.equal(polls, 1);
  now += 29999;
  const joined = read(routeId, db);
  await new Promise(setImmediate);
  assert.equal(polls, 1);
  now++;
  const next = read(null, db);
  await new Promise(setImmediate);
  assert.equal(polls, 2);
  assert.equal((await next).feedAt, start + 30);
  release(binary(snapshot(start)));
  assert.equal((await first).status, 'unavailable');
  assert.equal((await joined).status, 'unavailable');
  assert.equal((await read(null, db)).feedAt, start + 30);
  assert.equal(polls, 2);
});

test('a storage outage never lets separate workers poll without a lease', async t => {
  const db = database(t);
  const down = {prepare() { throw new Error('D1 is temporarily unavailable'); }};
  let now = start * 1000, polls = 0;
  const reader = () => createLiveReader({
    clock: () => now, warn() {},
    fetchFeed() { polls++; return binary(snapshot(now / 1000)); },
  });
  const warm = reader(), cold = reader();
  await warm(null, db);
  now += 30000;
  const [local, empty] = await Promise.all([warm(routeId, down), cold(null, down)]);
  assert.equal(local.cache, 'local');
  assert.equal(local.checkedAt, start);
  assert.equal(local.vehicles.length, 1);
  assert.equal(local.vehicles[0].freshness, 'stale');
  assert.equal(empty.reason, 'cache_unavailable');
  assert.equal(empty.vehicles, null);
  assert.equal(empty.retryAfter, 30);
  assert.equal(polls, 1);
  now += 270000;
  assert.equal((await warm(null, down)).status, 'available');
  now += 1000;
  assert.equal((await warm(null, down)).reason, 'feed_expired');
  assert.equal(polls, 1);
  now += 29000;
  assert.equal((await cold(null, db)).cache, 'shared');
  assert.equal((await warm(null, db)).feedAt, now / 1000);
  assert.equal(polls, 2);
});
