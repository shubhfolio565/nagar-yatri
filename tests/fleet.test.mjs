import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createFleetCache, normalize} from '../backend/fleet.mjs';
import {fixture, timetable} from '../backend/fixture.mjs';
import {serveFleet} from '../backend/server.mjs';

const start = 1800000000;

test('HTTP clients share a snapshot; failures return unknown counts, then recover', async t => {
  let now = start * 1000, reads = 0, failed = true, empty = false;
  const current = createFleetCache({clock: () => now, timetable, read: async () => {
    reads++;
    await new Promise(resolve => setTimeout(resolve, 15));
    if (failed) throw new Error('fixture unavailable');
    const feed = fixture(now / 1000);
    if (empty) feed.entity = [];
    return feed;
  }});
  const server = serveFleet(current);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); return new Promise(resolve => server.close(resolve)); });
  const url = 'http://127.0.0.1:' + server.address().port + '/api/bengaluru/vehicles';
  async function get() {
    const res = await fetch(url);
    return {code: res.status, ...await res.json()};
  }
  const cold = await get();
  assert.equal(cold.code, 503);
  assert.equal(cold.vehicles, null);
  assert.equal(cold.lastSuccessAt, null);
  failed = false;
  now += 15000;
  const responses = await Promise.all(Array.from({length: 8}, get));
  assert.equal(reads, 2);
  assert.ok(responses.every(r => r.code === 200 && r.mode === 'test' && r.vehicles.length === 3));
  const [a,b,c] = responses[0].vehicles;
  assert.deepEqual([a.fixAt,a.freshness,a.direction], [start+3,'fresh','Hebbala']);
  assert.deepEqual([b.freshness,b.assignment,b.direction], ['stale','route_only',null]);
  assert.deepEqual([c.route,c.assignment], [null,'unknown']);
  assert.deepEqual([a.service,b.service,c.service], ['ordinary','ordinary','unknown']);
  now += 7000;
  assert.equal((await get()).vehicles[0].ageSeconds, 19);
  assert.equal(reads, 2);
  failed = true;
  now += 8000;
  const outage = await get();
  assert.deepEqual([outage.code,outage.vehicles,outage.lastSuccessAt], [503,null,start+15]);
  await get();
  assert.equal(reads, 3);
  failed = false;
  empty = true;
  now += 15000;
  const recovered = await get();
  assert.deepEqual([recovered.code,recovered.vehicles], [200,[]]);
});

test('valid fixes outrank missing and future duplicates regardless of order', () => {
  const feed = fixture(start);
  const good = feed.entity[0];
  const future = structuredClone(good), missing = structuredClone(good);
  future.vehicle.timestamp = start+20;
  delete missing.vehicle.timestamp;
  for (const entity of [[good,future,missing],[missing,future,good]]) {
    const {vehicles} = normalize({...feed,entity}, timetable,start);
    assert.equal(vehicles.length, 1);
    assert.equal(vehicles[0].fixAt, start-12);
  }
});

test('ages use vehicle timestamps, retain missing and future, and include the 90s boundary', async () => {
  const feed = fixture(start);
  feed.entity.shift();
  feed.entity[0].vehicle.timestamp = start-90;
  delete feed.entity[1].vehicle.timestamp;
  feed.entity[2].vehicle.timestamp = start+2;
  let now = start*1000;
  const get = createFleetCache({clock: () => now,read: () => feed,timetable});
  assert.deepEqual((await get()).vehicles.map(v=>v.freshness), ['fresh','unknown','future']);
  now += 1000;
  assert.equal((await get()).vehicles[0].freshness, 'stale');
});

test('bad records are counted; conflicts lose their route and direction', () => {
  const feed = fixture(start);
  feed.entity[0].vehicle.trip.routeId = 'different';
  feed.entity.push({vehicle:{position:{latitude:0,longitude:0}}});
  const result = normalize(feed, timetable, start);
  assert.equal(result.rejected, 1);
  assert.equal(result.vehicles[0].assignment,'conflict');
  assert.equal(result.vehicles[0].route,null);
  assert.equal(result.vehicles[0].direction,null);
});

test('malformed, differential and out-of-order snapshots cannot replace a good snapshot', async () => {
  let now = start*1000, feed = fixture(start);
  const get = createFleetCache({clock: () => now, read: () => feed, timetable});
  await get();
  for (const bad of [{}, {header:{},entity:[{}]}, {...feed,header:{incrementality:'DIFFERENTIAL'}}, fixture(start-1)]) {
    now += 15000;
    feed = bad;
    const result = await get();
    assert.deepEqual([result.status,result.vehicles,result.lastSuccessAt],['unavailable',null,start]);
  }
});

test('only matched trips carry the feed-reported stop into the map', () => {
 const feed = fixture(start);
 for (const entity of feed.entity) entity.vehicle.stopId = 'reported-stop';
 const {vehicles} = normalize(feed, timetable, start);
 for (const bus of vehicles) {
  assert.equal(bus.reportedStop, bus.assignment === 'trip' ? 'reported-stop' : null);
 }
});

test('ignores placeholder coordinates and trims fleet IDs before deduplication', () => {
  const feed = fixture(start);
  feed.entity[1].vehicle.vehicle.id = '  demo-A  ';
  feed.entity[2].vehicle.position = {latitude: 0, longitude: 0};
  const result = normalize(feed, timetable, start);
  assert.equal(result.rejected, 1);
  assert.deepEqual(result.vehicles.map(bus => bus.id), ['demo-A', 'demo-C']);
});
