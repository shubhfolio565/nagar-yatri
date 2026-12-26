"""Capture one controlled report from city to street scale with real map tiles.

python tests/zoom_gallery.py SITE_URL OUTPUT_DIRECTORY
"""
import datetime
import os
from pathlib import Path
import shutil
import sys

from playwright.sync_api import sync_playwright


def run(url, output):
    output.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as driver:
        proxy = os.getenv("HTTPS_PROXY")
        browser = driver.chromium.launch(
            executable_path=shutil.which("chromium"),
            args=["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--use-gl=angle"],
            proxy={"server": proxy, "bypass": "localhost,127.0.0.1"} if proxy else None,
        )
        page = browser.new_page(viewport={"width":390, "height":844}, has_touch=True,
                                ignore_https_errors=True, reduced_motion="reduce")
        page.set_default_timeout(90000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        day = datetime.datetime.fromisoformat("2026-12-26T12:00:00+05:30")
        page.clock.set_fixed_time(day)
        vehicles = []

        def report(request):
            now = int(day.timestamp())
            request.fulfill(json=dict(mode="live", status="available", feedAt=now, checkedAt=now,
                                      vehicles=[dict(v, fixAt=now-6) for v in vehicles]))

        page.route("**/api/bengaluru/live-vehicles*", report)
        page.goto(url, wait_until="domcontentloaded")
        page.wait_for_function("""() => typeof ready!=='undefined' && ready && radar?.reports()
          && map?.isSourceLoaded('openmaptiles') && +document.querySelector('#map').dataset.trees>0""")
        # Place a simulated fix four metres beside a main road in the current tiles.
        sample = page.evaluate("""()=>{
          const segments=[];
          for(const f of map.queryRenderedFeatures({layers:['road_trunk_primary','road_secondary_tertiary']})){
            if(f.geometry.type!=='LineString')continue;
            const line=f.geometry.coordinates;
            for(let i=1;i<line.length;i++){
              const [a,b]=line[i-1],[c,d]=line[i],x=(a+c)/2,y=(b+d)/2;
              const east=111195*Math.cos(y*Math.PI/180),dx=(c-a)*east,dy=(d-b)*111195;
              if(Math.hypot(dx,dy)<25)continue;
              const angle=Math.atan2(dx,dy);
              segments.push({longitude:x+4*Math.cos(angle)/east,latitude:y-4*Math.sin(angle)/111195,
                bearing:(angle*180/Math.PI+360)%360,center:[x,y],distance:Trip.meters([x,y],City.home)});
            }
          }
          return segments.sort((a,b)=>a.distance-b.distance).find(v=>{
            const p=roadPosition(v,streetsNear([v.longitude,v.latitude]));
            return p && Trip.meters(p,v.center)<.5;
          });
        }""")
        assert sample, "Expected an unambiguous mapped road near the opening camera"
        center = sample.pop("center")
        sample.pop("distance")
        vehicles.append(dict(sample, id="test", route="500-D", service="ordinary", assignment="trip"))
        page.evaluate("c=>void map.jumpTo({center:c})", center)
        page.locator("#radar-refresh").evaluate("el=>el.click()")
        page.wait_for_selector(".model.mesh")
        scale = 0
        for zoom, name in [(12,"city"), (16.25,"neighbourhood"), (18.5,"street"), (22,"close")]:
            page.evaluate("zoom=>void map.jumpTo({zoom})", zoom)
            page.wait_for_function("map.isSourceLoaded('openmaptiles') && !map.isMoving()")
            if zoom>14:
                page.wait_for_selector(".model.mesh")
                point, size = page.locator(".model.mesh").evaluate("el=>[el.cityBus.point,el.cityBus.scale]")
                assert page.evaluate("p=>Trip.meters(...p)", [point, center])<.5, point
                assert size>scale, (size,scale)
                scale=size
            else:
                assert page.locator(".radar-marker:not(.model)").count()==1
            page.wait_for_timeout(700)
            page.screenshot(path=output/(name+".jpg"),quality=90)
            print(name, zoom, "pitch", page.evaluate("map.getPitch()"), "model scale", scale, flush=True)
        # Exercise the actual controls with the sheet open. Keeping the bus
        # between the toolbar and the sheet is part of the zoom contract.
        page.locator(".radar-marker").tap()
        page.wait_for_selector("#follow-bus")
        for action, target in [("out",21), ("in",22)]:
            page.locator("#zoom-"+action).tap()
            page.wait_for_function("z=>!map.isMoving() && Math.abs(map.getZoom()-z)<.01", arg=target)
            page.wait_for_function("""() => {
              const el=document.querySelector('.radar-marker[aria-pressed=true].mesh');
              if(!el)return false;
              const b=el.getBoundingClientRect(), tag=el.querySelector('b').getBoundingClientRect();
              return tag.top>document.querySelector('.intro').getBoundingClientRect().bottom &&
                b.bottom<document.querySelector('#radar-card').getBoundingClientRect().top &&
                el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
            }""")
        page.screenshot(path=output/"selected.jpg",quality=90)
        print("Selected bus kept clear of phone controls")
        assert not errors, errors
        browser.close()


if __name__=="__main__":
    run(sys.argv[1], Path(sys.argv[2]))
