"""Exercise the WebGL tile warning on a running Site. Pass the Site URL."""
import math
import os
import shutil
import sys
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


def center_tile(urls, center):
    """Find a loaded OpenFreeMap tile covering the camera after startup."""
    lon, lat = center
    for url in reversed(urls):
        parts = urlsplit(url).path.split("/")
        if "planet" not in url or not parts[-1].endswith(".pbf"):
            continue
        z, x, y = map(int, [parts[-3], parts[-2], parts[-1][:-4]])
        n = 2 ** z
        tile_y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2
        if z >= 12 and x == int((lon + 180) / 360 * n) and y == int(tile_y * n):
            return url, {"z": z, "x": x, "y": y}
    raise AssertionError("The opening view did not receive a tile covering the camera")


def run(site):
    with sync_playwright() as driver:
        proxy = os.environ.get("HTTPS_PROXY")
        browser = driver.chromium.launch(
            executable_path=shutil.which("chromium"),
            args=["--no-sandbox", "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"],
            proxy={"server": proxy, "bypass": "localhost,127.0.0.1"} if proxy else None,
        )
        page = browser.new_page(ignore_https_errors=True, reduced_motion="reduce")
        urls = []
        page.on("response", lambda response: urls.append(response.url) if response.ok else None)
        page.goto(site, wait_until="domcontentloaded")
        page.wait_for_function("""ready && map && map.getZoom() === 13 && map.areTilesLoaded()
            && map.queryRenderedFeatures().some(f => f.source === 'openmaptiles')""", timeout=90000)
        assert page.evaluate("!!map.getLayer('bus-focus-stops')")
        notice = page.locator("#notice")
        expect(notice).to_have_text("")

        # The previous layer definition emitted a style error even with all tiles loaded.
        page.evaluate("""map.setPaintProperty('bus-focus-stops', 'circle-radius',
            ['case', ['get','terminal'], 6, ['interpolate',['linear'],['zoom'],9,2,12,3.5,15,5]])""")
        expect(notice).to_have_text("")

        center = page.evaluate("map.getCenter().toArray()")
        url, coord = center_tile(urls, center)
        attempts = []

        def fail_first_request(route):
            attempts.append(route.request.url)
            if len(attempts) == 1:
                route.fulfill(status=503, body="Unavailable", headers={"Access-Control-Allow-Origin": "*"})
            else:
                route.continue_()

        page.route(url, fail_first_request)
        page.evaluate("coord => map.refreshTiles('openmaptiles', [coord])", coord)
        expect(notice).to_contain_text("Some map tiles", timeout=15000)
        expect(notice).to_have_text("", timeout=45000)
        assert len(attempts) == 2
        assert center == page.evaluate("map.getCenter().toArray()")
        browser.close()


if __name__ == "__main__":
    run(sys.argv[1])
