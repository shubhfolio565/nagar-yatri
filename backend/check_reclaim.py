"""Check one BMTC positions snapshot. Requires gtfs-realtime-bindings==3.0.0."""
import json
import time
from urllib.request import Request, urlopen
from google.transit import gtfs_realtime_pb2

URL = "https://maps.reclaim.city/bengaluru/rt/vehicle_positions.pb"


def check():
    request = Request(URL, headers={"User-Agent": "Nagar-Yatri/feed-check", "Accept": "application/x-protobuf"})
    with urlopen(request, timeout=20) as response:
        feed = gtfs_realtime_pb2.FeedMessage.FromString(response.read())
    if not feed.IsInitialized():
        raise ValueError("Incomplete GTFS-RT message")
    now = int(time.time())
    vehicles = [entity.vehicle for entity in feed.entity if entity.HasField("vehicle")]
    ages = [now - vehicle.timestamp for vehicle in vehicles if vehicle.HasField("timestamp")]
    return {"checked_at": now, "feed_at": feed.header.timestamp, "records": len(vehicles),
            "within_90_seconds": sum(0 <= age <= 90 for age in ages),
            "future": sum(age < 0 for age in ages), "missing_time": len(vehicles) - len(ages)}


if __name__ == "__main__":
    print(json.dumps(check()))
