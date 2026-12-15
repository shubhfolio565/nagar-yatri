"""Run against a deployed Site with Python Playwright and system Chromium.

python tests/rider_journeys.py SITE_URL OUTPUT_DIRECTORY [--canvas] [--phone]
"""
import argparse
import json
import os
import shutil
import time
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit, parse_qs, urlencode

from playwright.sync_api import sync_playwright, expect


def run(args):
    args.output.mkdir(parents=True, exist_ok=True)
    report = {"url": args.url, "phone": args.phone, "canvas": args.canvas, "observations": []}
    with sync_playwright() as driver:
        proxy = os.environ.get("HTTPS_PROXY")
        settings = dict(executable_path=shutil.which("chromium"), args=[
            "--no-sandbox", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"
        ] + (["--disable-webgl"] if args.canvas else []))
        if proxy:
            settings["proxy"] = {"server": proxy, "bypass": "localhost,127.0.0.1"}
        browser = driver.chromium.launch(**settings)
        report["chromium"] = browser.version
        width, height = (393, 851) if args.phone else (1280, 830)
        profile = dict(locale="kn-IN", viewport={"width": width, "height": height}, has_touch=args.phone,
                       reduced_motion="reduce" if args.phone else "no-preference",
                       ignore_https_errors=True, device_scale_factor=1)
        context = browser.new_context(**profile, permissions=["clipboard-read", "clipboard-write"])
        page = context.new_page()
        page.set_default_timeout(25000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))

        def observe(label, screenshot=False):
            item = page.evaluate("""() => ({
              summary: document.querySelector('#summary').innerText,
              direction: document.querySelector('#direction').selectedOptions[0]?.text,
              stop: document.querySelector('#selected-stop').innerText,
              list: document.querySelectorAll('#stops button').length,
              markers: document.querySelectorAll('.marker').length,
              fleet: document.querySelector('#fleet-status').innerText,
              results: document.querySelector('#results').innerText.slice(0,240),
              mapHeight: document.querySelector('#map').getBoundingClientRect().height,
              width: innerWidth, height: innerHeight, dpr: devicePixelRatio,
              locale: navigator.language,
              center: map && [map.getCenter().lng,map.getCenter().lat,map.getZoom()],
              pinTipRelativeToMap: (() => {
                const pin=document.querySelector('.boarding-pin')?.getBoundingClientRect();
                if (!pin) return null;
                const bounds=document.querySelector('#map').getBoundingClientRect();
                return [Math.round(pin.x+pin.width/2-bounds.x),Math.round(pin.bottom-bounds.y)]
              })(),
              renderer: canvasMap ? 'Canvas' : 'WebGL'
            })""")
            report["observations"].append({"step": label, **item})
            print(label, item["summary"], item["stop"], flush=True)
            if screenshot:
                page.screenshot(path=str(args.output / (label + ".jpg")),type="jpeg", quality=78,timeout=60000)
            return item

        def share():
            page.locator("#copy-link").click()
            page.wait_for_function("document.querySelector('#share-status').textContent.length > 0")
            manual = page.locator("#manual-link")
            if manual.is_visible():
                return manual.input_value()
            return page.evaluate("navigator.clipboard.readText()")

        def restore(url, target, expected):
            fresh = browser.new_context(**profile)
            tab = fresh.new_page()
            tab.goto(url, wait_until="domcontentloaded")
            expect(tab.locator(target)).to_contain_text(expected,timeout=30000)
            tab.wait_for_function("typeof ready !== 'undefined' && ready", timeout=45000)
            result = {"stop": tab.locator("#selected-stop").inner_text(), "summary": tab.locator("#summary").inner_text(),
                      "direction": tab.locator("#direction").evaluate("s=>s.selectedOptions[0]?.text")}
            fresh.close()
            return result

        try:
            page.goto(urlsplit(args.url)._replace(query="explore=1&testFleet=1").geturl(), wait_until="domcontentloaded")
            page.wait_for_function("typeof ready !== 'undefined' && ready && routes.length", timeout=60000)
            assert observe("initial")["renderer"] == ("Canvas" if args.canvas else "WebGL")
            page.locator("#search").fill("Anjanapura RTO Office")
            if args.phone:
                page.set_viewport_size({"width": width,"height":510})
            result = page.locator("#results button").filter(has_text="Stop").first
            expect(result).to_be_in_viewport()
            report["resultHeight"] = result.bounding_box()["height"]
            observe("search", True)
            result.click()
            expect(page.locator("#selected-stop")).to_contain_text("Anjanapura RTO Office")
            assert not page.locator("#direction").is_visible()
            stop_url = share()
            report["stop_link"] = restore(stop_url, "#selected-stop", "Anjanapura RTO Office")
            page.set_viewport_size({"width": width, "height":height})
            route = page.locator("#serving-routes button").filter(has_text="215-B").filter(has_text="Anjanapura").first
            route.click()
            expect(page.locator("#summary")).to_contain_text("215-B")
            observe("toward-anjanapura")
            select = page.locator("#direction")
            option = select.locator("option").filter(has_text="KR Market").first.get_attribute("value")
            select.select_option(option)
            page.locator("#stops button").filter(has_text="Anjanapura RTO Office").first.click()
            expect(page.locator("#selected-stop")).to_contain_text("Anjanapura RTO Office")
            observe("returned-stop",True)
            search = page.locator("#search")
            search.fill("500-D")
            page.locator("#results button").filter(has_text="500-D").filter(has_text="Hebbala").first.click()
            page.locator("#demo").check()
            expect(page.locator(".marker")).to_have_count(2,timeout=30000)
            page.locator("#stops button").filter(has_text="Bellanduru City Light").first.click()
            expect(page.locator("#selected-stop")).to_contain_text("Bellanduru")
            url = share()
            report["route_link"] = restore(url, "#selected-stop", "Bellanduru")
            assert "500-D" in report["route_link"]["summary"] and "Hebbala" in report["route_link"]["direction"]
            parts = urlsplit(url)
            query = parse_qs(parts.query)
            query["stop"] = ["retired-test-id"]
            expired_url = urlunsplit(parts._replace(query=urlencode(query, doseq=True)))
            report["expired"] = restore(expired_url, "#share-status", "out of date")
            box = page.locator("#map").bounding_box()
            page.mouse.move(box["x"] + box["width"]*.68,box["y"]+box["height"]*.62)
            page.mouse.down()
            page.mouse.move(box["x"] + box["width"]*.48,box["y"]+box["height"]*.48,steps=15)
            page.mouse.up()
            page.wait_for_timeout(1200)
            before = observe("panned")
            page.locator("#fleet-outage").click()
            expect(page.locator("#fleet-status")).to_contain_text("unavailable")
            expect(page.locator(".marker")).to_have_count(0)
            down = observe("outage")
            then = time.monotonic()
            expect(page.locator(".marker")).to_have_count(2,timeout=25000)
            report["recoverySeconds"] = round(time.monotonic()-then,1)
            up = observe("recovery")
            for key in ("center","pinTipRelativeToMap","stop","list","direction"):
                assert before[key] == down[key] == up[key], key
            assert up["list"] == 36
            if page.locator("#recenter").count():
                # A pan must survive the poll. Only the rider's explicit return should refit.
                page.locator("#recenter").click()
                page.wait_for_timeout(800)
                # Software WebGL may still be easing at the first sample.
                # Measure final placement with the same 3 px tolerance.
                if not args.canvas:
                    page.wait_for_function("!map.isMoving()", timeout=60000)
                pin = page.locator(".boarding-pin")
                expect(pin).to_be_visible()
                box = page.locator("#map").bounding_box()
                tip = pin.bounding_box()
                # The floating controls occupy part of the canvas. Center in the exposed area.
                sheet = page.locator("#details").bounding_box()
                search = page.locator(".search-pill").bounding_box()
                if sheet["width"] < box["width"] * .65:
                    left, top = sheet["x"] + sheet["width"], box["y"]
                else:
                    left, top = box["x"], search["y"] + search["height"]
                drift = [round(tip["x"]+tip["width"]/2-(left+box["x"]+box["width"])/2,1),
                         round(tip["y"]+tip["height"]-(top+box["y"]+box["height"])/2,1)]
                report["centeredPinOffsetPx"] = drift
                assert all(abs(n)<=3 for n in drift), drift
                expect(page.locator("#stops [aria-current=location]").first).to_contain_text("Bellanduru")
                page.locator("#stops button").filter(has_text="Central Silk Board").first.click()
                expect(page.locator("#boarding-detail")).to_contain_text("Toward Hebbala")
                expect(page.locator("#boarding-detail")).to_contain_text("Next stop")
                expect(page.locator("#boarding-detail")).to_contain_text("locally")
                page.wait_for_timeout(800)
                observe("boarding",True)
                page.locator("#selection-back").click()
                expect(page.locator("#selected-stop")).to_contain_text("Bellanduru")
                expect(page.locator("#direction option:checked")).to_contain_text("Hebbala")
                page.locator(".map-key > summary").click()
                for term in ("Stale", "Zero reported", "unavailable"):
                    expect(page.locator(".map-key")).to_contain_text(term)
                page.locator(".map-key > summary").click()
                report["boardingBack"] = observe("back")["stop"]
                # A successful but empty snapshot is a different service state from an outage.
                page.route("**/api/bengaluru/vehicles",lambda route:route.fulfill(
                    json={"mode":"test","status":"available","vehicles":[]}))
                page.locator("#demo").uncheck()
                page.locator("#demo").check()
                expect(page.locator("#fleet-status")).to_contain_text("0")
                report["zero"] = page.locator("#fleet-status").inner_text()
            assert not errors, errors
            report["pass"] = True
        finally:
            report["errors"] = errors
            (args.output / "journeys.json").write_text(json.dumps(report,indent=2))
            browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url")
    parser.add_argument("output",type=Path)
    parser.add_argument("--canvas",action="store_true")
    parser.add_argument("--phone",action="store_true")
    run(parser.parse_args())
