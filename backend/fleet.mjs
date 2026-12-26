// Contract: a full GTFS-RT JSON VehiclePositions feed, with a stable vehicle ID per fix.
function timestamp(value) {
  if (typeof value === 'string' && /^\d+$/.test(value)) value = Number(value);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

function fixQuality(fix, now) {
  if (fix === null) return 0;
  return fix <= now ? 2 : 1;
}

export function normalize(feed, timetable, now) {
  if (!feed?.header || typeof feed.header !== 'object' || !Array.isArray(feed.entity) ||
      ![undefined, 'FULL_DATASET', 0].includes(feed.header.incrementality)) {
    throw new Error('Expected a full vehicle snapshot');
  }
  const vehicles = new Map();
  let rejected = 0;
  for (const entity of feed.entity) {
    const observation = entity?.vehicle;
    const rawId = observation?.vehicle?.id;
    const id = typeof rawId === 'string' ? rawId.trim() : '';
    const {latitude, longitude, bearing} = observation?.position ?? {};
    if (!id || !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180 ||
        (latitude === 0 && longitude === 0)) {
      rejected++;
      continue;
    }
    const fix = timestamp(observation.timestamp);
    const previous = vehicles.get(id);
    if (previous) {
      const priority = fixQuality(fix, now) - fixQuality(previous.fixAt, now);
      if (priority < 0 || (priority === 0 && fix <= previous.fixAt)) continue;
    }
    const tripId = observation.trip?.tripId;
    const trip = timetable.trips.get(tripId);
    const staticRoute = trip?.routeId ?? timetable.routeOnly?.get(tripId);
    const suppliedRoute = observation.trip?.routeId;
    const routeId = suppliedRoute || staticRoute;
    const label = timetable.routes.get(routeId);
    const exact = Boolean(trip && label && routeId === trip.routeId);
    const conflict = Boolean(staticRoute && suppliedRoute && suppliedRoute !== staticRoute);
    vehicles.set(id, {
      id, latitude, longitude, fixAt: fix,
      bearing: Number.isFinite(bearing) && bearing >= 0 && bearing < 360 ? bearing : null,
      routeId: conflict || !label ? null : routeId,
      service: (!conflict && label && timetable.services?.get(routeId)) || 'unknown',
      route: conflict ? null : label ?? null,
      reportedStop: exact && typeof observation.stopId==='string' ? observation.stopId : null,
      shapeId: exact ? trip.shapeId || null : null,
      direction: exact ? trip.direction ?? null : null,
      assignment: conflict ? 'conflict' : exact ? 'trip' : label ? 'route_only' : 'unknown',
    });
  }
  if (!vehicles.size && rejected) throw new Error('No usable vehicle records');
  return {vehicles: [...vehicles.values()], rejected, feedAt: timestamp(feed.header.timestamp)};
}

export function withAge(vehicle, now) {
  const age = vehicle.fixAt === null ? null : now - vehicle.fixAt;
  const freshness = age === null ? 'unknown' : age < 0 ? 'future' : age <= 90 ? 'fresh' : 'stale';
  return {...vehicle, ageSeconds: age, freshness};
}

// One instance per server process; all requests share the same refresh and retry window.
export function createFleetCache({read, timetable, clock = Date.now, ttlMs = 15000, mode = 'test'}) {
  let snapshot, refresh, available = false, checkedAt = null, retryAt = 0;
  async function update() {
    try {
      const feed = await read();
      const receivedAt = Math.floor(clock() / 1000);
      const normalized = normalize(feed, timetable, receivedAt);
      if (snapshot?.feedAt && normalized.feedAt && normalized.feedAt < snapshot.feedAt) {
        throw new Error('Feed timestamp moved backwards');
      }
      snapshot = {...normalized, receivedAt};
      available = true;
    } catch {
      available = false;
    } finally {
      checkedAt = Math.floor(clock() / 1000);
      retryAt = clock() + ttlMs;
    }
  }
  return async function current() {
    if (clock() >= retryAt) {
      refresh ??= update().finally(() => { refresh = undefined; });
    }
    if (refresh) await refresh;
    const now = Math.floor(clock() / 1000);
    return {
      mode, status: available ? 'available' : 'unavailable', checkedAt,
      lastSuccessAt: snapshot?.receivedAt ?? null, feedAt: snapshot?.feedAt ?? null,
      rejectedRecordsAtLastSuccess: snapshot?.rejected ?? null,
      vehicles: available ? snapshot.vehicles.map(vehicle => withAge(vehicle, now)) : null,
    };
  };
}
