"""Measure rendered frames in two emulated browser profiles, one at a time.

python tests/map_motion.py SITE_URL [--webkit] [--live]
No raw positions or report IDs are written to disk.
"""
import argparse
import json
import os
import shutil
import time
from playwright.sync_api import sync_playwright


def run(url, webkit, live):
    with sync_playwright() as pw:
        proxy = os.getenv("HTTPS_PROXY")
        options=dict(proxy={"server":proxy, "bypass":"localhost,127.0.0.1"} if proxy else None)
        if webkit:
            browser=pw.webkit.launch(executable_path=pw.webkit.executable_path, **options)
        else:
            browser=pw.chromium.launch(executable_path=shutil.which("chromium"), **options,
                args=["--no-sandbox","--enable-unsafe-swiftshader","--use-angle=swiftshader","--use-gl=angle"])
        profile="iPhone 13" if webkit else "Pixel 7"
        page=browser.new_page(**pw.devices[profile],ignore_https_errors=True)
        page.set_default_timeout(120000)
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        if not live:
            def sample(r):
                now=int(time.time())
                r.fulfill(json=dict(mode="live",status="available",feedAt=now,vehicles=[
                    dict(id="fixture",route="500-D",longitude=77.5886,latitude=12.9744,fixAt=now-1,bearing=25)]))
            page.route("**/api/bengaluru/live-vehicles*",sample)
        page.goto(url,wait_until="domcontentloaded")
        page.wait_for_function("typeof ready!=='undefined' && ready && radar && radar.reports()?.length")
        print("Emulated", profile,browser.version,"live" if live else "fixture",flush=True)
        assert not page.evaluate("Boolean(canvasMap)"),"WebGL unavailable"
        page.wait_for_function("map.isSourceLoaded('openmaptiles') && +document.getElementById('map').dataset.trees>0")
        print("canvas",page.evaluate("[map.getCanvas().width,map.getCanvas().height,devicePixelRatio]"),flush=True)
        for label,goal in [("zoom-in",dict(zoom=18.25)),("rotate",dict(bearing=67)),("zoom-out",dict(zoom=16.25))]:
            page.wait_for_function("map.isSourceLoaded('openmaptiles') && !map.isMoving()")
            page.wait_for_timeout(600)
            timing=page.evaluate("""goal=>new Promise(resolve=>{
              const gaps=[];
              const start=performance.now();
              let previous=start;
              function frame(){
                const t=performance.now();
                gaps.push(t-previous);previous=t;
                if(map.isMoving())return;
                map.off('render',frame);
                const elapsed=t-start;
                gaps.sort((a,b)=>a-b);
                const at=q=>Math.round(gaps[Math.ceil(gaps.length*q)-1]);
                resolve({frames:gaps.length,elapsed:Math.round(elapsed),fps:+(1000*gaps.length/elapsed).toFixed(1),
                  median:at(.5),p95:at(.95),over50:gaps.filter(x=>x>50).length,
                  zoom:map.getZoom(),bearing:map.getBearing()});
              }
              map.on('render',frame);
              map.easeTo({...goal,duration:2500});
            })""",goal)
            print(label,json.dumps(timing),flush=True)
            assert all(abs(timing[k]-v)<.02 for k,v in goal.items())
        if live:
            page.evaluate("""()=>{
              const options=radar.reports().filter(v=>v.route && v.freshness==='fresh' && Number.isFinite(v.bearing));
              const distance=v=>Trip.meters([v.longitude,v.latitude],City.home);
              const bus=options.sort((a,b)=>distance(a)-distance(b))[0];
              if(!bus)throw Error("No recent assigned vehicle");
              window.observed=bus.id;
              radar.select(bus);
            }""")
            page.locator("#follow-bus").tap()
            page.wait_for_selector(".radar-marker.mesh[aria-pressed=true]")
            page.wait_for_function("!map.isMoving()")
            print("following",page.locator("#follow-bus").get_attribute("aria-pressed"),flush=True)
            page.evaluate("""()=>{
              window.startFix=radar.reports().find(v=>v.id===window.observed).fixAt;
              window.cameraRuns=[];
              map.on('movestart',()=>cameraRuns.push({start:performance.now(),frames:0}));
              map.on('render',()=>{const run=cameraRuns.at(-1);if(run && run.elapsed===undefined)run.frames++});
              map.on('moveend',()=>{const run=cameraRuns.at(-1);if(run)run.elapsed=Math.round(performance.now()-run.start)});
            }""")
            page.wait_for_function("""()=>{
              const el=document.querySelector('.radar-marker.mesh[aria-pressed=true]');
              return el && el.dataset.radarMember===observed && !map.isMoving() &&
                radar.reports()?.some(v=>v.id===observed && v.fixAt>startFix) && cameraRuns.some(r=>r.elapsed!==undefined);
            }""",timeout=95000)
            assert page.locator('#follow-bus').get_attribute('aria-pressed')=='true'
            page.wait_for_function("""()=>{
                const el=document.querySelector('.radar-marker.mesh[aria-pressed=true]');
                if(!el || map.isMoving())return false;
                const pt=map.project(el.cityBus.point), {left,right,top,bottom}=selectionPadding();
                const root=map.getContainer();
                return Math.hypot(pt.x-(root.clientWidth+left-right)/2,pt.y-(root.clientHeight+top-bottom)/2)<3;
            }""",timeout=15000)
            print("PASS live bus centred after next fix",page.evaluate("cameraRuns.map(r=>[r.frames,r.elapsed])"),flush=True)
        assert not errors,errors
        browser.close()


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("url")
    parser.add_argument("--webkit",action="store_true")
    parser.add_argument("--live",action="store_true")
    args=parser.parse_args()
    run(args.url,args.webkit,args.live)
