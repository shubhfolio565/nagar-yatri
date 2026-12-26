import {liveSnapshot} from './live.mjs';
import {createFleetCache} from './fleet.mjs';
import {fixture, timetable} from './fixture.mjs';

const current = createFleetCache({read: fixture, timetable});
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const live = url.pathname === '/api/bengaluru/live-vehicles';
    if (!live && url.pathname !== '/api/bengaluru/vehicles') return env.ASSETS.fetch(request);
    if (request.method !== 'GET') return new Response(null, {status: 405, headers: {Allow: 'GET'}});
    const snapshot = live ? await liveSnapshot(url.searchParams.get('route'), env?.DB) : await current();
    // A single test request can fail without affecting another rider's shared cache.
    const outage = !live && url.searchParams.get('simulate') === 'outage';
    return Response.json(outage ? {...snapshot, status: 'unavailable', vehicles: null} : snapshot, {
      status: outage || snapshot.status !== 'available' ? 503 : 200,
      headers: {
        'Cache-Control': 'no-store',
        ...(snapshot.retryAfter && {'Retry-After': String(snapshot.retryAfter)}),
      },
    });
  }
};
