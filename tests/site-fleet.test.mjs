import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../backend/site-worker.mjs';

test('worker serves fixture vehicles, isolates test outages, and delegates map assets', async () => {
  const get = (path, env) => worker.fetch(new Request('https://test.invalid'+path), env);
  const path = '/api/bengaluru/vehicles';
  const data = await (await get(path)).json();
  assert.equal(data.mode, 'test');
  const route = data.vehicles.filter(v => v.route === '500-D');
  assert.deepEqual(route.map(v => v.freshness), ['fresh', 'stale']);
  assert.equal(data.vehicles.length, 3);
  assert.equal(route[1].direction, null);
  const outage = await get(path+'?simulate=outage');
  assert.equal(outage.status, 503);
  assert.equal((await outage.json()).vehicles, null);
  assert.equal((await get(path)).status, 200);
  const assets = {fetch: req => new Response(new URL(req.url).pathname)};
  assert.equal(await (await get('/data/stops.json',{ASSETS:assets})).text(), '/data/stops.json');
});
