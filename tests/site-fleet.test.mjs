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

test('the live request keeps its poll alive and preserves shared backoff', async () => {
  const db = {
    prepare() {
      return {
        bind: () => ({first: async () => null}),
        first: async () => ({nextPoll: Date.now()+20000, failure:'upstream_timeout', refreshing:0}),
      };
    },
  };
  let pending;
  const response = await worker.fetch(new Request('https://test.invalid/api/bengaluru/live-vehicles'),
    {DB: db}, {waitUntil(promise) { pending = promise; }});
  assert.ok(pending instanceof Promise);
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.deepEqual(body, JSON.parse(JSON.stringify(await pending)));
  assert.equal(body.reason, 'upstream_timeout');
  assert.equal(body.vehicles, null);
  assert.equal(response.headers.get('Retry-After'), String(body.retryAfter));
});
