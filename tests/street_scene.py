"""Exercise live bus geometry, scenery and fallback in a controlled browser."""
import os
import shutil
import sys
import time
from playwright.sync_api import expect, sync_playwright

def check(browser, url, lightweight=False):
    page = browser.new_page(viewport={"width": 1050, "height": 750}, ignore_https_errors=True)
    page.set_default_timeout(55000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: print(m.text[:185], flush=True) if m.type == "warning" and "ReadPixels" not in m.text else None)
    if lightweight:
        page.route("**/vendor/three.module.min.js", lambda r: r.abort())
    generation = 0
    def report(r):
        nonlocal generation
        now = int(time.time())
        generation += 1
        fix = dict(id="sample", route="500-D", bearing=80, routeId=None,
                   latitude=12.9744, longitude=77.5886+.00018*generation,
                   fixAt=now-(12 if generation==1 else 2), service="ordinary")
        r.fulfill(json=dict(mode="live", status="available", feedAt=now, vehicles=[fix]))
    page.route("**/api/bengaluru/live-vehicles*", report)
    page.goto(url, wait_until="domcontentloaded")
    get = page.locator
    expect(get(".model canvas")).to_be_visible(timeout=90000)
    expect(get("#dimension")).to_have_count(0)
    assert page.evaluate("map.getPitch()===City.tilt")
    if lightweight:
        expect(get(".model.mesh")).to_have_count(0)
        assert get(".model canvas").evaluate("el=>getComputedStyle(el).opacity")== "1"
        get(".model").click()
        expect(get("#radar-name")).to_contain_text("500-D")
    else:
        page.wait_for_function("document.querySelector('.model.mesh') && Number(document.querySelector('#map').dataset.trees)>0")
        assert page.evaluate("!!map.getLayer('street-trees') && !!map.getLayer('street-buses')")
        assert page.evaluate("typeof gsap==='object'")
        get("#fleet-open").click()
        get("#radar-refresh").click()
        get("#close-directory").click()
        page.wait_for_function("document.querySelector('.mesh')?.cityBus?.dx===0")
        assert generation>=2
        get(".map-key > summary").click()
        get("#clouds").uncheck()
        expect(get(".weather-edge")).to_be_hidden()
        get("#clouds").check()
        expect(get(".weather-edge")).to_be_visible()
        get(".map-key > summary").click()
        page.evaluate("void map.jumpTo({pitch:0})")
        page.wait_for_function("map.getPitch()===25 && document.querySelector('.mesh')")
        expect(get(".weather-edge")).to_be_visible()
        get(".map-key > summary").click()
        get("#reset-city").click()
        page.wait_for_function("map.getPitch()>45 && document.querySelector('.mesh')")
        get("#zoom-in").click()
        page.wait_for_function("map.getZoom()>17 && !map.isMoving()")
        assert page.evaluate("document.querySelector('.model .tiny-bus').getBoundingClientRect().width>0")
        get(".map-key > summary").click()
        get("#reset-city").click()
        page.wait_for_function("Math.abs(map.getZoom()-City.zoom)<.01 && !map.isMoving()")
        print("3D, zoom, cloud control, GPS transition, minimum 3D tilt and city reset passed",flush=True)
    assert not errors, errors
    page.close()

with sync_playwright() as pw:
    proxy=os.getenv("HTTPS_PROXY")
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
        args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader","--use-gl=angle"],
        proxy={"server":proxy,"bypass":"localhost,127.0.0.1"} if proxy else None)
    check(browser,sys.argv[1])
    check(browser,sys.argv[1],True)
    print("Missing module fallback passed")
    browser.close()
