// Invented IDs and coordinates for local acceptance testing.
export const timetable = {
  routes: new Map([['r-500', '500-D']]),
  trips: new Map([['t-1', {routeId: 'r-500', direction: 'Hebbala'}]]),
};

export function fixture(now = Math.floor(Date.now() / 1000)) {
  function vehicle(id, age, latitude, trip) {
    return {id: id + '-' + age, vehicle: {
      vehicle: {id}, position: {latitude, longitude: 77.60, bearing: 42},
      timestamp: String(now - age), trip,
    }};
  }
  const trip = {tripId: 't-1', routeId: 'r-500'};
  return {header: {gtfsRealtimeVersion: '2.0', timestamp: String(now)}, entity: [
    vehicle('demo-A', 12, 12.95, trip),
    vehicle('demo-A', 120, 12.94, trip),
    vehicle('demo-B', 240, 12.96, {routeId: 'r-500', tripId: 'unmapped'}),
    vehicle('demo-C', 45, 12.97, {}),
  ]};
}
