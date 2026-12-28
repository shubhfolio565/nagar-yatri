"""Check bus proportions, badge clearance and pointer targets at street zooms.

Run with Python Playwright and Chromium. A 365-J near Himagiri is a browser fixture.
"""
import math
import os
import shutil
import sys
import time

from playwright.sync_api import expect, sync_playwright


def check(browser, url, lightweight):
    point = [77.59058, 12.862493]
    page = browser.new_page(viewport={"width": 1040, "height": 694}, has_touch=True,
                            ignore_https_errors=True, reduced_motion="reduce")
    page.set_default_timeout(60000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    if lightweight:
        page.route("**/vendor/three.module.min.js", lambda request: request.abort())
    bus = dict(id="test", route="365-J", bearing=14, routeId=None, longitude=point[0],
               latitude=point[1], service="ordinary")
    fleet = [bus]

    def report(request):
        now = int(time.time())
        request.fulfill(json=dict(mode="live", status="available", feedAt=now,
                                  vehicles=[dict(v, fixAt=now-8) for v in fleet]))

    page.route("**/api/bengaluru/live-vehicles*", report)
    page.goto(url, wait_until="domcontentloaded")
    page.wait_for_function('typeof ready!=="undefined" && ready && radar?.reports()?.length')
    marker = page.locator(".radar-marker.model").first
    page.evaluate("center=>void map.jumpTo({center,zoom:16.25})", point)
    expect(marker).to_be_visible()
    if not lightweight:
        page.wait_for_function('document.querySelector(".mesh")')

    def measure(zoom, bearing=-23, pitch=47):
        page.evaluate("params=>void map.jumpTo(params)", dict(zoom=zoom, bearing=bearing, pitch=pitch))
        # Marker, fallback image and mesh must all use the same ground anchor.
        values = marker.evaluate("""el=>{
          const b=el.getBoundingClientRect(), badge=el.querySelector('b').getBoundingClientRect();
          const x=b.x+22, y=b.y+22, pos=map.project(el.cityBus.point);
          const k=el.cityBus.scale, p=map.getPitch()*Math.PI/180;
          const a=(el.cityBus.bearing-map.getBearing())*Math.PI/180;
          const roof=(21*Math.abs(Math.cos(a))+7*Math.abs(Math.sin(a)))*Math.cos(p)+15*Math.sin(p);
          const hit=sign=>document.elementFromPoint(x+sign*19*k*Math.sin(a),
              y-k*(7.5*Math.sin(p)+sign*19*Math.cos(a)*Math.cos(p)))?.closest('button')===el;
          return {k,anchor:Math.hypot(x-pos.x,y-pos.y),gap:y-roof*k-badge.bottom,
            ends:hit(1)&&hit(-1),label:badge.height,
            image:el.querySelector('canvas').getBoundingClientRect().width};
        }""")
        assert values["anchor"] < 1 and values["ends"], values
        assert values["gap"] >= 3 and math.isclose(values["image"], 64*values["k"], abs_tol=.1), values
        return values

    samples = [measure(z) for z in (16.25, 18, 19, 19.5, 20, 21, 22)]
    scales = [s["k"] for s in samples]
    assert scales[0] == 1 and math.isclose(scales[-1],3.2)
    assert all(a < b for a,b in zip(scales, scales[1:]))
    assert len({s["label"] for s in samples}) == 1
    for angle, pitch in [(14, 64), (-76, 47), (104, 25)]:
        measure(22, angle, pitch)
    page.set_viewport_size(dict(width=390, height=844))
    page.evaluate("void map.resize()")
    mobile = measure(22, -76)
    assert 2.3 < mobile["k"] < scales[-1]
    # Hit the front, beyond the original 44 px button.
    box = marker.bounding_box()
    page.touchscreen.tap(box["x"]+22+18*mobile["k"], box["y"]+22-5*mobile["k"])
    expect(page.locator("#radar-name")).to_have_text("Route 365-J")
    for width, height in ((390,844),(375,667),(320,568),(568,320)):
        page.set_viewport_size(dict(width=width, height=height))
        page.evaluate("void map.resize()")
        page.wait_for_function("""() => {
          const el=document.querySelector('.model[aria-pressed=true]');
          if(!el)return false;
          const badge=el.querySelector('b').getBoundingClientRect();
          const hit=getComputedStyle(el,'::before'), box=el.getBoundingClientRect();
          const mid=box.y+parseFloat(hit.top), r=parseFloat(hit.height)/2+6;
          const top=Math.max(...['.intro','#radar-bar'].map(s=>document.querySelector(s).getBoundingClientRect().bottom));
          return Math.min(mid-r,badge.top)>top+2 && (badge.bottom<mid-r || badge.top>mid+r) &&
            Math.max(mid+r,badge.bottom)<document.querySelector('#radar-card').getBoundingClientRect().top;
        }""", timeout=12000)
    page.locator("#radar-close").click()
    page.set_viewport_size(dict(width=1040, height=694))
    page.evaluate("void map.resize()")
    fleet.append(dict(bus,id="close",route="500-D",longitude=point[0]+.000012))
    page.locator("#fleet-open").click()
    page.locator("#radar-refresh").click()
    page.locator("#close-directory").click()
    group=page.locator(".model.cluster")
    expect(group).to_have_count(1)
    assert group.evaluate("el=>el.cityBus.scale") <= 1
    group.click()
    expect(page.locator("#radar-members option")).to_have_count(2)
    assert not errors, errors
    print("PASS", "lightweight" if lightweight else "Three.js", "zoom, pitch, bearing, touch, labels, grouping", flush=True)
    page.close()


with sync_playwright() as driver:
    proxy = os.getenv("HTTPS_PROXY")
    browser = driver.chromium.launch(executable_path=shutil.which("chromium"),
        args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--use-gl=angle"],
        proxy={"server": proxy, "bypass": "localhost,127.0.0.1"} if proxy else None)
    for fallback in (False,True):
        check(browser, sys.argv[1], fallback)
    browser.close()
