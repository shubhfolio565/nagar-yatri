import bindings from 'gtfs-realtime-bindings';
import index from './live-index.json' with {type:'json'};
import {normalize, withAge} from './fleet.mjs';
import {pollInterval, reservePoll, saveResult} from './live-cache.mjs';

const message = bindings.transit_realtime.FeedMessage;
const source = 'https://maps.reclaim.city/bengaluru/rt/vehicle_positions.';
const maxFeedAge = 300;
const trips = new Map();
for (const [routeId, direction, shapeId, ids] of index.groups) {
  const trip = {routeId, direction, shapeId};
  for (const id of ids) trips.set(id, trip);
}
const timetable = {
  services: new Map(Object.entries(index.services)),
  routes: new Map(Object.entries(index.routes)),
  routeOnly: new Map(Object.entries(index.routeOnly)),
  trips,
};

async function readFeed(fetchFeed, format) {
  const signal = AbortSignal.timeout(8000);
  try {
    const response = await fetchFeed(source + format, {
      headers: {Accept: format === 'pb' ? 'application/x-protobuf' : 'application/json'},
      signal,
    });
    if (!response.ok) return {failure: 'upstream_http_' + response.status};
    if (format === 'json') return {feed: await response.json()};
    const decoded = message.decode(new Uint8Array(await response.arrayBuffer()));
    return {feed: message.toObject(decoded, {longs: String, arrays: true})};
  } catch (error) {
    if (signal.aborted || error.name === 'TimeoutError') return {failure: 'upstream_timeout'};
    return {failure: error instanceof TypeError ? 'upstream_network' : 'invalid_feed'};
  }
}

function validate(feed, now, previousTime) {
  try {
    if (!feed?.header?.gtfsRealtimeVersion) return {failure: 'invalid_feed'};
    const data = normalize(feed, timetable, now);
    if (!data.feedAt || data.feedAt > now + 90) return {failure: 'invalid_feed_time'};
    if (previousTime <= now && data.feedAt < previousTime) return {failure: 'feed_regression'};
    if (now - data.feedAt > maxFeedAge) return {failure: 'feed_expired'};
    return data;
  } catch {
    return {failure: 'invalid_feed'};
  }
}

function unavailable(previous, checkedAt, failure, nextPoll) {
  return {
    checkedAt, nextPoll, failure, vehicles: null,
    lastSuccessAt: previous?.lastSuccessAt ?? null,
    feedAt: previous?.feedAt ?? null,
    rejected: previous?.rejected ?? null,
  };
}

export function createLiveReader({fetchFeed = fetch, clock = Date.now, warn = console.warn} = {}) {
  let cached, refresh, refreshUntil;

  async function update(db) {
    const start = clock();
    let slot;
    try {
      slot = await reservePoll(db, start, cached);
    } catch {
      // No shared lease means no new provider request. Reuse a warm
      // snapshot with its original timestamps and the normal expiry check.
      warn('Bengaluru feed cache read failed');
      const nextPoll = start + pollInterval;
      if (cached?.vehicles) return {...cached, cache: 'local', nextPoll};
      return {...unavailable(cached, Math.floor(start / 1000), 'cache_unavailable', nextPoll), cache: 'local'};
    }
    if (!slot.owner) return {...slot.result, cache: 'shared'};
    const {previous, nextPoll} = slot;
    // Both formats are the same Reclaim feed. Switch on the next scheduled
    // poll so a failed request never triggers a second immediate fetch.
    let format = previous?.format ?? 'pb';
    if (previous?.failure) format = format === 'pb' ? 'json' : 'pb';
    const read = await readFeed(fetchFeed, format);
    const checkedAt = Math.floor(clock() / 1000);
    const data = read.failure ? read : validate(read.feed, checkedAt, previous?.feedAt);
    let result;
    if (data.failure) {
      warn('Bengaluru feed', {format, reason: data.failure, checkedAt});
      result = unavailable(previous, checkedAt, data.failure, nextPoll);
    } else {
      result = {...data, checkedAt, nextPoll, lastSuccessAt: checkedAt, failure: null};
    }
    result.format = format;
    result.cache = db ? 'shared' : 'local';
    try {
      if (!await saveResult(db, result)) {
        return unavailable(cached, checkedAt, 'refreshing', clock() + 2000);
      }
    } catch {
      warn('Bengaluru feed cache write failed');
      result.cache = 'local';
    }
    return result;
  }

  return async function liveSnapshot(routeId, db) {
    let snapshot = cached;
    const start = clock();
    if (!snapshot || start >= snapshot.nextPoll) {
      // A cancelled request can leave its promise pending. Only share that
      // work for one polling window. D1 still owns the actual provider lease.
      if (!refresh || start >= refreshUntil) {
        refresh = update(db);
        refreshUntil = start + pollInterval;
      }
      const pending = refresh;
      try {
        snapshot = await pending;
        if (refresh === pending) cached = snapshot;
      } finally {
        if (refresh === pending) refresh = undefined;
      }
    }
    const now = Math.floor(clock() / 1000);
    const {checkedAt, lastSuccessAt, feedAt, rejected, vehicles, nextPoll} = snapshot;
    const failure = snapshot.failure || (now - feedAt > maxFeedAge ? 'feed_expired' : null);
    const selected = routeId && vehicles ? vehicles.filter(v => v.routeId === routeId) : vehicles;
    return {
      mode: 'live', source: 'Reclaim', cache: snapshot.cache, status: failure ? 'unavailable' : 'available',
      checkedAt, lastSuccessAt, feedAt, rejectedRecordsAtLastSuccess: rejected,
      vehicles: failure ? null : selected.map(vehicle => withAge(vehicle, now)),
      ...(failure && {reason: failure, retryAfter: Math.max(1, Math.ceil((nextPoll - clock()) / 1000))}),
    };
  };
}

export const liveSnapshot = createLiveReader();
