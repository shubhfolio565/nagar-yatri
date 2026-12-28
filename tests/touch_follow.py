"""Chromium touch gestures and synthetic two-finger input in WebKit.

python3 tests/touch_follow.py SITE_URL [--canvas | --webkit-pinch]
"""
import argparse
import math
import os
import shutil
import time

from playwright.sync_api import expect, sync_playwright


def run(url, canvas, webkit):
    with sync_playwright() as driver:
        proxy = os.getenv("HTTPS_PROXY")
        flags = ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--use-gl=angle"]
        if canvas:
            flags.append("--disable-webgl")
        options=dict(proxy={"server":proxy,"bypass":"127.0.0.1,localhost"} if proxy else None)
        if webkit:
            browser=driver.webkit.launch(executable_path=driver.webkit.executable_path, **options)
            page=browser.new_page(**driver.devices['iPhone 13'],ignore_https_errors=True)
        else:
            browser=driver.chromium.launch(executable_path=shutil.which("chromium"),args=flags,**options)
            page=browser.new_page(viewport={"width":390,"height":844},has_touch=True,is_mobile=True,
                                  ignore_https_errors=True)
        page.set_default_timeout(90000)
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        bus = dict(id="fixture",route="500-D",bearing=23,longitude=77.5886,latitude=12.9744,fixAt=int(time.time())-7)
        failures=[]
        def feed(request):
            if failures:
                request.fulfill(status=failures.pop(0),content_type="text/plain",body="Temporary failure")
                return
            request.fulfill(json=dict(mode="live",status="available",feedAt=int(time.time()),vehicles=[bus]))
        page.route("**/api/bengaluru/live-vehicles*",feed)
        page.goto(url,wait_until="domcontentloaded")
        page.wait_for_function("typeof ready!=='undefined' && ready && radar?.reports()?.length")
        assert page.evaluate("Boolean(canvasMap)")==canvas
        marker = page.locator(".radar-marker")
        marker.tap()
        track = page.locator("#follow-bus")
        track.tap()
        expect(track).to_have_attribute("aria-pressed","true")
        cdp = None if webkit else page.context.new_cdp_session(page)
        def sample():
            page.wait_for_timeout(700)
            page.wait_for_function("canvasMap ? !canvasMap.moving() : !map.isMoving()", timeout=15000)
            return page.evaluate("""() => {
                const v=radar.reports()[0], p=[v.longitude,v.latitude];
                const pad=selectionPadding(), root=document.getElementById('map');
                const [x,y]=canvasMap?canvasMap.project(p):[map.project(p).x,map.project(p).y];
                return {zoom:canvasMap?canvasMap.zoom():map.getZoom(),bearing:canvasMap?0:map.getBearing(),
                 error:Math.hypot(x-(root.clientWidth+pad.left-pad.right)/2,
                      y-(root.clientHeight+pad.top-pad.bottom)/2),
                 follow:document.getElementById('follow-bus').getAttribute('aria-pressed')};
            }""")
        def dispatch(kind,points):
            if cdp:
                cdp.send('Input.dispatchTouchEvent',dict(type=kind,
                    touchPoints=[dict(x=x,y=y,id=j+1) for j,(x,y) in enumerate(points)]))
                return
            # WebKit has no CDP touch injection. Supply touch lists to the
            # real map handlers. This does not exercise OS event delivery.
            page.evaluate("""([type,points])=>{
              const target=map.getCanvas();
              const touches=points.map(([clientX,clientY],identifier)=>({identifier,clientX,clientY,target}));
              const event=new Event(type,{bubbles:true,cancelable:true});
              target.dispatchEvent(Object.assign(event,{touches,targetTouches:touches,changedTouches:touches}));
            }""",[kind.lower(),points])
        def gesture(pan):
            for i in range(9):
                angle=.11*i
                dx,dy=(42+i*8)*math.cos(angle),(42+i*8)*math.sin(angle)
                points=[(145+i*12,210)] if pan else [(185-dx,195-dy),(185+dx,195+dy)]
                dispatch("touchMove" if i else "touchStart",points)
                page.wait_for_timeout(75 if webkit else 55)
            dispatch("touchEnd",[])
        before=sample()
        print("start",before,flush=True)
        if not canvas:
            # This pinch starts well above the followed bus. Sampling only
            # after release would miss a swing away and a second camera move.
            page.evaluate("""()=>{
              const anchor=displayPoint(radar.reports()[0]),pixel=map.project(anchor);
              window.pinchDrift=[];
              map.on('move',()=>pinchDrift.push(map.project(anchor).dist(pixel)));
            }""")
        gesture(False)
        after=sample()
        print("pinch + turn",after,flush=True)
        assert after["zoom"] > before["zoom"]+.2,after
        if not canvas:
            assert abs(after["bearing"]-before["bearing"])>8,after
            offsets=page.evaluate("pinchDrift")
            assert offsets and max(offsets)<3,offsets
            assert page.evaluate("!map.transformCameraUpdate"),"Pinch pivot still active"
            print("Maximum pinch drift (CSS pixels)",round(max(offsets),2),flush=True)
        assert after["follow"]=="true" and after["error"]<3,after
        if webkit:
            assert not errors,errors
            browser.close()
            return
        # A single interrupted poll should not cancel a deliberate Follow.
        failures.append(500)
        bus.update(longitude=77.5887,fixAt=int(time.time())-1)
        with page.expect_response(lambda r:"/live-vehicles" in r.url):
            page.locator("#radar-refresh").evaluate("el=>el.click()")
        page.wait_for_function("!document.getElementById('radar-refresh').hasAttribute('aria-busy')",timeout=18000)
        assert not failures and track.get_attribute("aria-pressed")=="true","One HTTP 500 lost Follow"
        # The response headers can precede both JSON parsing and painting
        # the updated OpenLayers overlay. Wait for that observation to land.
        page.wait_for_function("""fix=>{
            const v=radar.reports()?.[0], marker=document.querySelector('.radar-marker');
            if(v?.fixAt!==fix || !marker || marker.cityBus?.point[0]!==v.longitude)return false;
            const b=marker.getBoundingClientRect(),root=document.getElementById('map');
            const {left,right,top,bottom}=selectionPadding();
            return Math.abs(b.x+b.width/2-(root.clientWidth+left-right)/2)<3 &&
                   Math.abs(b.y+b.height/2-(root.clientHeight+top-bottom)/2)<3;
        }""",arg=bus["fixAt"],timeout=15000)
        viewed=sample()
        print("new fix",viewed,flush=True)
        assert abs(viewed["zoom"]-after["zoom"])<.05 and viewed["error"]<3 and viewed["follow"]=="true"
        gesture(True)
        expect(track).to_have_attribute("aria-pressed","false",timeout=12000)
        print("PASS one-finger pan releases follow")
        track.tap()
        expect(track).to_have_attribute("aria-pressed","true")
        failures.extend([500,500])
        page.locator("#radar-refresh").evaluate("el=>el.click()")
        expect(page.locator("#radar-count")).to_have_text("Positions unavailable",timeout=18000)
        assert not failures
        expect(track).to_have_attribute("aria-pressed","false")
        expect(marker).to_have_count(0)
        expect(page.locator("#radar-report-state")).to_contain_text("Last known fix")
        assert not errors,errors
        print("PASS single HTTP 500 recovers, repeated failure stops Follow and shows the last known fix")
        browser.close()


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("url")
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument("--canvas",action="store_true")
    mode.add_argument("--webkit-pinch",action="store_true")
    args=parser.parse_args()
    run(args.url,args.canvas,args.webkit_pinch)
