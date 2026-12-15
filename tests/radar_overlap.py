"""Run against an existing site with Playwright, system Chromium and controlled feed responses.

python tests/radar_overlap.py SITE_URL OUTPUT_DIRECTORY [--canvas]
"""
import argparse
import json
import os
from pathlib import Path
import shutil
import time
from playwright.sync_api import expect, sync_playwright


def run(url, output, canvas):
    output.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as driver:
        flags = ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"]
        if canvas:
            flags.append("--disable-webgl")
        proxy = os.environ.get("HTTPS_PROXY")
        browser = driver.chromium.launch(
            executable_path=shutil.which("chromium"), args=flags,
            proxy={"server": proxy, "bypass": "127.0.0.1,localhost"} if proxy else None,
        )
        page = browser.new_page(
            viewport={"width": 393 if canvas else 1280, "height": 851 if canvas else 830},
            reduced_motion="reduce", has_touch=canvas, ignore_https_errors=True,
        )
        now = int(time.time())
        vehicles = [
            dict(id=str(i+1), route=name, routeId=None, shapeId=None,
                 longitude=77.5946+offset, latitude=12.9716,
                 bearing=None if i==1 else 90, direction=None,
                 fixAt=now-(180 if i==1 else 8), service="unknown")
            for i,(name,offset) in enumerate([("500-D",0),("V-500D",0),(None,.004),("KIA-8",-.006),("G-9",.009)])
        ]
        data = {"mode":"live", "status":"available", "feedAt":now, "vehicles":vehicles}
        state = {"code":200}
        page.route("**/api/bengaluru/live-vehicles*", lambda route: route.fulfill(json=data, status=state["code"]))

        def refresh():
            with page.expect_response(lambda res: "/api/bengaluru/live-vehicles" in res.url):
                page.locator("#radar-refresh").evaluate("el=>el.click()")

        page.goto(url,wait_until="domcontentloaded")
        page.wait_for_function('typeof routes!=="undefined" && routes.length && ready',timeout=90000)
        # Start over the fixture at overview scale, independent of the new city camera.
        page.evaluate("() => canvasMap ? canvasMap.go([77.5946,12.9716],13,0) : void map.jumpTo({center:[77.5946,12.9716],zoom:13})")
        cluster=page.locator(".radar-marker.cluster").first
        expect(cluster).to_be_visible(timeout=60000)
        def activate(button):
            if canvas:
                button.tap()
            else:
                button.click()
        activate(cluster)
        expect(page.locator('[aria-label^="Choose from"]')).to_be_visible()
        activate(page.locator('[aria-label^="Choose from"]'))
        expect(page.locator("#follow-bus")).to_be_focused()
        expect(page.locator("#radar-name")).to_have_text("Route 500-D")
        picker=page.locator("#radar-members")
        expect(picker.locator("option")).to_have_count(2)
        picker.select_option("2")
        expect(page.locator("#radar-name")).to_have_text("Route V-500D")
        expect(page.locator("#gps-age")).to_be_visible()
        expect(page.locator("#gps-age")).to_contain_text("Stale")
        expect(page.locator("#vehicle-facts")).to_be_hidden()
        activate(page.locator("#radar-detail summary"))
        expect(page.locator("#vehicle-facts")).to_be_visible()
        expect(page.locator("#radar-detail")).to_contain_text("Bus 2")
        expect(page.locator("#radar-detail")).to_contain_text("Heading unknown")
        expect(page.locator(".radar-marker[aria-pressed=true] b")).to_have_text("V-500D")
        page.screenshot(path=str(output/"busy.jpg"),type="jpeg",quality=82)
        style=page.locator(".radar-marker[aria-pressed=true] b").evaluate(
            "el=>[getComputedStyle(el).backgroundColor,getComputedStyle(el).color]")
        assert style==["rgb(36, 112, 84)","rgb(255, 255, 255)"],style

        state["code"]=503
        refresh()
        expect(page.locator("#radar-count")).to_have_text("Positions unavailable")
        expect(page.locator(".radar-marker")).to_have_count(0)
        expect(page.locator("#radar-card")).to_be_visible()
        expect(page.locator("#radar-report-state")).to_contain_text("Last known fix")
        state["code"]=200
        data["vehicles"]=[]
        refresh()
        expect(page.locator("#radar-report-state")).to_contain_text("Absent from the latest feed")
        expect(page.locator("#radar-count")).to_contain_text("0 reported")
        vehicles[1]["route"]="KIA-8"
        data["vehicles"]=vehicles
        refresh()
        expect(page.locator("#radar-name")).to_have_text("Route KIA-8")
        expect(page.locator("#radar-report-state")).to_be_hidden()
        page.locator("#radar-close").press("Escape")
        expect(page.locator("#radar-card")).to_be_hidden()
        expect(page.locator(".radar-marker:focus")).to_have_count(1)
        print(json.dumps({"renderer":"Canvas" if canvas else "WebGL",
                          "browser":browser.version,"selectedBadge":style,
                          "overlapPicker":True,"empty":True,"outage":True,"returnedFocus":True}))
        browser.close()


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url")
    parser.add_argument("output",type=Path)
    parser.add_argument("--canvas",action="store_true")
    args=parser.parse_args()
    run(args.url,args.output,args.canvas)
