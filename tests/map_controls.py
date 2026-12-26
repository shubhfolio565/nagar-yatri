"""Check map controls in Chromium. Run with SITE_URL and optionally --canvas."""
import argparse
import os
import shutil
import time

from playwright.sync_api import expect, sync_playwright


def hit(locator):
    """The painted center must receive a click, including inside a scrolled sheet."""
    expect(locator).to_be_visible()
    assert locator.evaluate("""el => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2));
    }"""), f"Obstructed target: {locator}"


def run(site, canvas):
    with sync_playwright() as playwright:
        flags = ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"]
        if canvas:
            flags.append("--disable-webgl")
        proxy = os.environ.get("HTTPS_PROXY")
        browser = playwright.chromium.launch(
            executable_path=shutil.which("chromium"), args=flags,
            proxy={"server": proxy, "bypass": "localhost,127.0.0.1"} if proxy else None,
        )
        page = browser.new_page(ignore_https_errors=True, has_touch=True, reduced_motion="reduce")
        page.route("**/api/bengaluru/live-vehicles", lambda route: route.fulfill(json={
            "mode": "live", "status": "available", "feedAt": int(time.time()), "vehicles": [],
        }))
        page.goto(site.rstrip("/") + "/", wait_until="domcontentloaded")
        expect(page.locator("#radar-count")).to_contain_text("0 reported", timeout=90000)
        assert page.evaluate("Boolean(canvasMap)") == canvas
        search = page.locator("#search")
        results = page.locator("#results button")
        attribution = page.locator(".ol-attribution button" if canvas else ".maplibregl-ctrl-attrib-button")
        for w, h, percent in [(1280, 830, 100), (834, 1000, 100), (851, 393, 100), (393, 851, 100), (320, 425, 200)]:
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("v => document.documentElement.style.fontSize = v + '%'", percent)
            page.wait_for_function("""() => {
                const r=document.getElementById('map').getBoundingClientRect();
                return r.x===0 && r.y===0 && r.width===innerWidth && r.height===innerHeight;
            }""", timeout=10000)
            assert page.evaluate("""() => [[1,1],[innerWidth-2,1],[1,innerHeight-2],
                [innerWidth-2,innerHeight-2]].every(([x,y])=>document.elementFromPoint(x,y)?.closest('#map'))""")
            assert page.evaluate("document.documentElement.scrollWidth") == w
            if not canvas:
                assert page.evaluate("map.getPitch()>=25 && map.getLayer('city-blocks').type==='fill-extrusion'")
            expect(page.locator("h1")).to_have_accessible_name("Nagar Yatri · Bengaluru live map")
            if w == 320:
                page.locator("#fleet-open").tap()
                assert page.locator("#everywhere").evaluate("""el=>{
                    const range=document.createRange();
                    range.selectNodeContents(el);
                    return range.getClientRects().length===1;
                }""")
                page.locator("#close-directory").tap()
            for selector in ["#search", "#fleet-open", "#near-me", "#zoom-in", "#zoom-out", ".map-key > summary"]:
                hit(page.locator(selector))
            if attribution.is_visible():
                hit(attribution)
            search.fill("Anjanapura RTO Office")
            hit(results.first)
            # A bare map tap dismisses suggestions while preserving the typed query.
            point = page.evaluate("""() => {
                for (let y=innerHeight-5;y>40;y-=20) for(let x=10;x<innerWidth-10;x+=20) {
                    const el=document.elementFromPoint(x,y);
                    if(el?.closest('#map') && !el.closest('button,a,.ol-control,.maplibregl-control-container')) return [x,y];
                }
            }""")
            assert point, "No exposed map area"
            page.touchscreen.tap(*point)
            expect(results).to_have_count(0)
            expect(search).to_have_value("Anjanapura RTO Office")
            search.tap()
            hit(results.first)
            results.first.tap()
            expect(page.locator("#selected-stop")).to_contain_text("Anjanapura RTO Office")
            # Scroll the sheet through a lower action before verifying its pinned close button.
            page.locator("#recenter").press("Enter")
            close = page.locator(".dismiss-selection")
            hit(close)
            if attribution.is_visible():
                hit(attribution)
            if w == 393:
                # The pinned title has its own row, even after scrolling or opening the map key.
                expand = page.locator("#details .sheet-size")
                hit(expand)
                sheet = page.locator("#details")
                compact = sheet.bounding_box()["height"]
                expand.tap()
                expect(expand).to_have_attribute("aria-expanded", "true")
                assert sheet.bounding_box()["height"] > compact
                key = page.locator(".map-key > summary")
                hit(key)
                key.tap()
                expect(sheet).to_be_hidden()
                page.locator(".map-key").evaluate("el => el.scrollTop=el.scrollHeight")
                hit(key)
                key.tap()
                expect(sheet).to_be_visible()
                expand.tap()
                expect(expand).to_have_attribute("aria-expanded", "false")
                assert sheet.bounding_box()["height"] == compact
                assert close.bounding_box()["y"]+44 <= page.locator("#details .panel-body").bounding_box()["y"]
                hit(close)
                search.fill("500-D")
                expect(sheet).to_be_hidden()
                assert page.locator("#map").bounding_box()["height"] == h
                search.press("Escape")
                expect(sheet).to_be_visible()
                hit(close)
            close.tap()
            expect(page.locator("#details")).to_be_hidden()
            expect(page.locator("#radar-count")).to_contain_text("0 reported")
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site")
    parser.add_argument("--canvas", action="store_true")
    args = parser.parse_args()
    run(args.site, args.canvas)
