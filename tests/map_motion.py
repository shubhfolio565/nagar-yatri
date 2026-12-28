"""Measure rendered frames in two emulated browser profiles, one at a time.

python tests/map_motion.py SITE_URL [--webkit] [--live | --interrupt | --buffers]
No raw positions or report IDs are written to disk.
"""
import argparse
import json
import os
import shutil
import time
from playwright.sync_api import TimeoutError as PlaywrightTimeout, sync_playwright


def interrupt_scene(page):
    """Start the first zoom as soon as a new street build takes the main thread."""
    page.wait_for_function("!map.isMoving() && document.querySelector('.radar-marker.mesh')")
    page.evaluate("""()=>{
      const root=map.getContainer(),query=map.querySourceFeatures;
      const state=window.interruption={swaps:[],frames:0};
      const observer=new MutationObserver(()=>{
        if(!state.request)return;
        state.swaps.push(map.getZoom());
        if(map.getZoom()===18.25 && !map.isMoving()){
          state.ready=+root.dataset.trees>0 && +root.dataset.facades>0;
          observer.disconnect();
          map.querySourceFeatures=query;
        }
      });
      observer.observe(root,{attributes:true,attributeFilter:['data-trees']});
      map.querySourceFeatures=function(id,options){
        if(id==='openmaptiles' && !state.request){
          state.request=performance.now();
          setTimeout(()=>{
            state.delay=Math.round(performance.now()-state.request);
            function frame(){
              if(!state.frames++)state.first=Math.round(performance.now()-state.request);
              if(!map.isMoving())map.off('render',frame);
            }
            map.on('render',frame);
            map.easeTo({zoom:18.25,duration:1200});
          },0);
        }
        return query.call(this,id,options);
      };
      map.jumpTo({bearing:map.getBearing()+2});
    }""")
    page.wait_for_function("interruption.ready && !map.isMoving() && document.querySelector('.radar-marker.mesh')",
                           timeout=30000)
    state=page.evaluate("interruption")
    print("Zoom interrupted scenery build",state,flush=True)
    assert state["swaps"]==[18.25],state
    assert state["frames"]>0 and page.evaluate("map.getLayer('city-blocks').type==='fill-extrusion'")


def check_buffers(page):
    """Compare three draws before a new neighbourhood can replace the first."""
    page.wait_for_function("!map.isMoving() && document.querySelector('.model.mesh') && +map.getContainer().dataset.facades>0")
    initial,close,restored=page.evaluate("""()=>{
      const gl=map.getCanvas().getContext('webgl2');
      const trees=map.getLayer('street-trees').implementation, bus=map.getLayer('street-buses').implementation;
      let part=null, stats;
      for(const [layer,name] of [[trees,'trees'],[bus,'bus']]){
        const draw=layer.render;
        layer.render=function(...args){part=name;draw.apply(this,args);part=null};
      }
      for(const method of ['drawElements','bufferSubData']){
        const original=gl[method];
        gl[method]=function(...args){
          if(part==='trees'&&method==='drawElements')stats.indices+=args[1];
          if(part==='bus'&&method==='bufferSubData')stats.bytes+=args[4]?args[4]*args[2].BYTES_PER_ELEMENT:args[2].byteLength;
          return original.apply(this,args);
        };
      }
      return [16.25,18.25,16.25].map(zoom=>{
        stats={zoom,indices:0,bytes:0};
        map.jumpTo({zoom});map.redraw();
        return stats;
      });
    }""")
    print("Buffered street scene",initial,close,restored,flush=True)
    assert 0 < close["indices"] < initial["indices"] and restored == initial
    # Four matrices and two RGB colours per vehicle with a known heading.
    assert initial["bytes"]==close["bytes"]==(4*16+2*3)*4


def run(url, webkit, live, interrupt=False, buffers=False):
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
        page.on("console",lambda message:errors.append(message.text) if message.type=="warning" and
                message.text.startswith(("Using the lightweight street view","Street details unavailable",
                                         "Detailed streets unavailable")) else None)
        if not live:
            bus=dict(id="fixture",route="500-D",longitude=77.5886,latitude=12.9744,bearing=25,fixAt=int(time.time())-10)
            def sample(r):
                now=int(time.time())
                r.fulfill(json=dict(mode="live",status="available",feedAt=now,vehicles=[bus]))
            page.route("**/api/bengaluru/live-vehicles*",sample)
        page.goto(url,wait_until="domcontentloaded")
        page.wait_for_function("typeof ready!=='undefined' && ready && radar && radar.reports()?.length")
        print("Emulated", profile,browser.version,"live" if live else "fixture",flush=True)
        assert not page.evaluate("Boolean(canvasMap)"),"WebGL unavailable"
        page.wait_for_function("map.isSourceLoaded('openmaptiles') && +document.getElementById('map').dataset.trees>0")
        print("canvas",page.evaluate("[map.getCanvas().width,map.getCanvas().height,devicePixelRatio]"),flush=True)
        if interrupt or buffers:
            if buffers:
                check_buffers(page)
            else:
                interrupt_scene(page)
            assert not errors,errors
            browser.close()
            return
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
            # Prefer an observed moving bus. A fresh report can be stationary at a terminus.
            page.evaluate("()=>{window.firstReports=new Map(radar.reports().map(v=>[v.id,v]))}")
            page.wait_for_function("""()=>{
              const options=radar.reports()?.filter(v=>{
                const before=firstReports.get(v.id);
                if(!before || !(v.fixAt>before.fixAt) || !v.route || v.route!==before.route ||
                   !Number.isFinite(v.bearing) || v.freshness!=='fresh' || v.ageSeconds>75)return false;
                const moved=Trip.meters([v.longitude,v.latitude],[before.longitude,before.latitude]);
                return moved>20 && moved<370;
              });
              if(!options?.length)return false;
              const distance=v=>Trip.meters([v.longitude,v.latitude],City.home);
              radar.select(options.sort((a,b)=>distance(a)-distance(b))[0]);
              return true;
            }""",polling=1000,timeout=150000)
        else:
            page.evaluate("radar.select(radar.reports()[0])")
        page.locator("#follow-bus").tap()
        page.wait_for_selector(".radar-marker.mesh[aria-pressed=true]")
        page.wait_for_function("!map.isMoving()")
        print("Following selected bus",flush=True)
        page.evaluate("""()=>{
          window.observed=document.querySelector('.radar-marker.mesh[aria-pressed=true]').dataset.radarMember;
          window.followZoom=map.getZoom();
          window.motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
          window.cameraRuns=[];
          // Count intermediate frames separately from the final render after moveend.
          const ease=map.easeTo;
          map.easeTo=function(options,...args){
            cameraRuns.push({duration:options.duration,start:performance.now(),frames:0});
            return ease.call(this,options,...args);
          };
          window.drift=[];
          function checkAnchor(starting){
            const run=cameraRuns.at(-1);
            if(!run || run.elapsed!==undefined)return;
            if(!starting)run.frames++;
            const el=document.querySelector('.radar-marker[aria-pressed=true]');
            // A new marker may be waiting for its first WebGL pass.
            if(!el?.cityBus)return;
            const root=map.getContainer(), {left,right,top,bottom}=selectionPadding();
            const x=(root.clientWidth+left-right)/2,y=(root.clientHeight+top-bottom)/2;
            const model=el.cityBus,p=map.project(model.point);
            drift.push(Math.hypot(p.x+(model.dx||0)-x,p.y+(model.dy||0)-y));
            if(starting)return;
            const b=el.getBoundingClientRect(),box=root.getBoundingClientRect();
            drift.push(Math.hypot(b.x+b.width/2-box.x-x,b.y+b.height/2-box.y-y));
          }
          map.on('movestart',()=>checkAnchor(true));
          map.on('render',()=>checkAnchor(false));
          map.on('moveend',()=>{const run=cameraRuns.at(-1);if(run)run.elapsed=Math.round(performance.now()-run.start)});
        }""")
        if not live:
            # Rotation and zoom should orbit the selected bus in a single move.
            for control,dz,turn in [("zoom-in",1,0),("turn-city",0,45),("zoom-out",-1,0)]:
                start_zoom,start_angle=page.evaluate("""()=>{
                  window.trackedButton=document.querySelector('.radar-marker.mesh[aria-pressed=true]');
                  cameraRuns.length=0;drift.length=0;
                  return [map.getZoom(),map.getBearing()];
                }""")
                page.locator("#"+control).evaluate("el=>el.click()")
                page.wait_for_function("!map.isMoving() && cameraRuns.length>0 && cameraRuns.at(-1).elapsed!==undefined")
                page.wait_for_timeout(400)
                offsets=page.evaluate("drift")
                assert offsets and max(offsets)<3,(control,offsets)
                assert page.evaluate("trackedButton && trackedButton===document.querySelector('.radar-marker.mesh[aria-pressed=true]')"),control
                assert page.evaluate("cameraRuns.length===1 && !map.isMoving()"),control
                zoom,angle=page.evaluate("[map.getZoom(),map.getBearing()]")
                assert abs(zoom-start_zoom-dz)<.02 and abs(angle-start_angle-turn)<.02,control
                print("PASS",control,"follow drift (CSS pixels)",round(max(offsets),2),flush=True)
        cases=["live"] if live else ["short","mid-zoom","reduced motion","long","next fix"]
        for case in cases:
            page.evaluate("""()=>{
              window.startBus=radar.reports().find(v=>v.id===observed);
              cameraRuns.length=0;
              drift.length=0;
            }""")
            if not live:
                page.emulate_media(reduced_motion="reduce" if case=="reduced motion" else "no-preference")
                # WebKit updates existing media queries on a later rendering turn.
                page.wait_for_function("reduce=>motionPreference.matches===reduce",arg=case=="reduced motion")
                if case=="long":
                    # The next GPS fix is outside the current tiles. A parallel road
                    # appears 4 m away only once the camera reaches it.
                    bus.update(assignment="trip",bearing=90)
                    page.evaluate("""()=>{
                      window.streetsNear=([x,y])=>{
                        if(Math.abs(map.getCenter().lng-x)>.001)return [];
                        return [{kind:'primary',line:[[x-.001,y+.00004],[x+.001,y+.00004]]}];
                      };
                    }""")
                bus.update(longitude=bus["longitude"]+(.006 if case=="long" else .00019),
                           fixAt=max(bus["fixAt"]+1,int(time.time())-3))
                if case=="mid-zoom":
                    page.evaluate("""()=>{
                      followZoom=map.getZoom()+.5;
                      map.easeTo({around:displayPoint(startBus),zoom:followZoom,duration:1600});
                      const refresh=document.getElementById('radar-refresh');
                      refresh.click();
                      const done=new MutationObserver(()=>{
                        if(refresh.hasAttribute('aria-busy'))return;
                        window.arrivedDuringZoom=map.isZooming();
                        done.disconnect();
                      });
                      done.observe(refresh,{attributes:true,attributeFilter:['aria-busy']});
                    }""")
                else:
                    page.locator("#radar-refresh").evaluate("el=>el.click()")
            try:
                page.wait_for_function("""()=>{
                  const el=document.querySelector('.radar-marker.mesh[aria-pressed=true]');
                  const v=radar.reports()?.find(v=>v.id===observed);
                  if(v?.fixAt>startBus.fixAt && window.seenFix!==v.fixAt){
                    window.seenFix=v.fixAt;
                    window.arrivalAge=Math.floor(Date.now()/1000)-v.fixAt;
                  }
                  if(!el || el.dataset.radarMember!==observed || map.isMoving() || !v ||
                     !(v.fixAt>startBus.fixAt) || !cameraRuns.length || cameraRuns.at(-1).elapsed===undefined ||
                     (v.longitude===startBus.longitude && v.latitude===startBus.latitude))return false;
                  if(Trip.meters(el.cityBus.point,displayPoint(v))>1)return false;
                  const pt=map.project(el.cityBus.point), {left,right,top,bottom}=selectionPadding();
                  const root=map.getContainer();
                  return Math.hypot(pt.x-(root.clientWidth+left-right)/2,pt.y-(root.clientHeight+top-bottom)/2)<3;
                }""",timeout=150000 if live else 15000)
            except PlaywrightTimeout:
                if live:
                    # API availability alone does not guarantee a fresh position.
                    # Report selection and freshness without saving IDs or coordinates.
                    state=page.evaluate("""()=>{
                      const v=radar.reports()?.find(v=>v.id===observed);
                      const el=document.querySelector('.radar-marker.mesh[aria-pressed=true]');
                      return {present:!!v,selected:el?.dataset.radarMember===observed,
                        following:document.getElementById('follow-bus').getAttribute('aria-pressed'),
                        age:v?.fixAt ? Math.floor(Date.now()/1000-v.fixAt) : null,
                        ageWhenFirstSeen:v?.fixAt===window.seenFix ? window.arrivalAge : null,
                        newer:!!v && v.fixAt>startBus.fixAt,
                        moved:!!v && (v.longitude!==startBus.longitude || v.latitude!==startBus.latitude),
                        driftPx:el?.cityBus ? (()=>{
                          const p=map.project(el.cityBus.point),root=map.getContainer();
                          const {left,right,top,bottom}=selectionPadding();
                          return +Math.hypot(p.x-(root.clientWidth+left-right)/2,p.y-(root.clientHeight+top-bottom)/2).toFixed(2);
                        })() : null,
                        cameraMoves:cameraRuns.length};
                    }""")
                    print("Live follow timed out",state,flush=True)
                raise
            assert page.locator('#follow-bus').get_attribute('aria-pressed')=='true'
            assert page.evaluate("Math.abs(map.getZoom()-followZoom)<.05")
            if case=="long":
                # Re-reading the exact same report must not move the marker either.
                page.wait_for_timeout(650)
                page.locator("#radar-refresh").evaluate("el=>el.click()")
                page.wait_for_function("!document.getElementById('radar-refresh').hasAttribute('aria-busy')")
                assert page.evaluate("displayPoint(radar.reports()[0])[1]===startBus.latitude")
            if case=="next fix":
                assert page.evaluate("displayPoint(radar.reports()[0])[1]>startBus.latitude")
            runs=page.evaluate("cameraRuns.map(({duration,frames,elapsed})=>({duration,frames,elapsed}))")
            if case in ("short","mid-zoom","next fix"):
                offsets=page.evaluate("drift")
                assert offsets and max(offsets)<3,offsets
                print("Maximum follow drift (CSS pixels)",round(max(offsets),2),flush=True)
            if not live:
                expected=[380] if case in ("short","next fix") else [0]
                if case=="mid-zoom":
                    assert page.evaluate("window.arrivedDuringZoom"),"Feed did not overlap the zoom"
                    expected=[1600,380]
                assert [r["duration"] for r in runs]==expected,runs
            print("PASS",case,"bus centred after new position",runs,flush=True)
        if not live:
            # A fresh coordinate can differ by less than one screen pixel.
            # A newer but already stale fix must not steer the camera either.
            for stale in (False,True):
                page.evaluate("cameraRuns.length=0")
                if stale:
                    page.clock.set_fixed_time(time.time()+180)
                bus.update(longitude=bus["longitude"]+(.00019 if stale else .0000001),
                           fixAt=max(bus["fixAt"]+1,int(time.time())-3))
                page.locator("#radar-refresh").evaluate("el=>el.click()")
                page.wait_for_function("""fix=>{
                  const el=document.querySelector('.radar-marker.mesh[aria-pressed=true]');
                  const v=radar.reports()?.[0];
                  return el && v?.fixAt===fix && el.cityBus.point[0]===v.longitude && !map.isMoving();
                }""",arg=bus["fixAt"])
                assert page.evaluate("cameraRuns.length===0 && document.getElementById('follow-bus').getAttribute('aria-pressed')==='true'")
                assert page.locator('.radar-marker[aria-pressed=true]').evaluate("el=>el.classList.contains('old')")==stale
                print("PASS no recenter for", "stale report" if stale else "subpixel update",flush=True)
        assert not errors,errors
        browser.close()


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("url")
    parser.add_argument("--webkit",action="store_true")
    scenario=parser.add_mutually_exclusive_group()
    scenario.add_argument("--live",action="store_true")
    scenario.add_argument("--interrupt",action="store_true")
    scenario.add_argument("--buffers",action="store_true")
    args=parser.parse_args()
    run(args.url,args.webkit,args.live,args.interrupt,args.buffers)
