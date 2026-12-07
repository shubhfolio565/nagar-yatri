import bindings from 'gtfs-realtime-bindings';
import index from './live-index.json' with {type:'json'};
import {createFleetCache} from './fleet.mjs';

const message = bindings.transit_realtime.FeedMessage;
const source = 'https://maps.reclaim.city/bengaluru/rt/vehicle_positions.pb';
const trips = new Map();
for (const [routeId, direction, shapeId, ids] of index.groups) {
  const trip = {routeId, direction, shapeId};
  for (const id of ids) trips.set(id, trip);
}
const timetable = {services:new Map(Object.entries(index.services)), routes:new Map(Object.entries(index.routes)), trips};

async function read() {
  const response = await fetch(source, {
    headers:{Accept:'application/x-protobuf'}, signal:AbortSignal.timeout(8000)
  });
  if (!response.ok) throw Error('Feed returned HTTP ' + response.status);
  const decoded = message.decode(new Uint8Array(await response.arrayBuffer()));
  return message.toObject(decoded, {longs:String, arrays:true});
}

const current = createFleetCache({read, timetable, ttlMs:30000, mode:'live'});
export async function liveSnapshot(routeId) {
  const data = await current();
  return {...data, source:'Reclaim', vehicles:routeId && data.vehicles ?
    data.vehicles.filter(vehicle => vehicle.routeId === routeId) : data.vehicles};
}
