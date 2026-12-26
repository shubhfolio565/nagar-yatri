"""Check real report transitions and keyboard continuity with an isolated feed.

python tests/radar_motion.py SITE_URL
"""
import os
import shutil
import sys
import time
from playwright.sync_api import expect, sync_playwright


with sync_playwright() as pw:
    proxy = os.getenv("HTTPS_PROXY")
    browser = pw.chromium.launch(
        executable_path=shutil.which("chromium"), args=["--no-sandbox", "--disable-webgl"],
        proxy={"server": proxy, "bypass": "localhost,127.0.0.1"} if proxy else None,
    )
    page = browser.new_page(ignore_https_errors=True, viewport={"width": 980, "height": 720})
    now = int(time.time())
    page.clock.set_fixed_time(now)
    bus = dict(id="sample", route="500-D", latitude=12.9744, longitude=77.5886, fixAt=now-80)
    feed = dict(mode="live", status="available", feedAt=now, vehicles=[bus])
    page.route("**/api/bengaluru/live-vehicles*", lambda route: route.fulfill(json=feed))
    page.goto(sys.argv[1], wait_until="domcontentloaded")
    get = page.locator
    expect(get(".radar-marker i")).to_have_text("●", timeout=90000)
    expect(get(".radar-marker.model .tiny-bus")).to_be_visible()
    page.evaluate("""() => {
        const glide = City.glide;
        window.transitions = 0;
        City.glide = (...args) => { window.transitions++; return glide(...args) };
    }""")

    def refresh(expected):
        with page.expect_response(lambda res: "/api/bengaluru/live-vehicles" in res.url):
            get("#radar-refresh").evaluate("button => button.click()")
        page.wait_for_function("!document.querySelector('#radar-refresh').hasAttribute('aria-busy')")
        assert page.evaluate("window.transitions") == expected, bus

    bus.update(longitude=77.5888, fixAt=now-70, bearing=0)
    refresh(1)
    expect(get(".radar-marker i")).to_have_text("▲")
    # The previous fix expires while the map is idle. The next fix is only
    # 80 s later, so checking only the interval would incorrectly ease it.
    page.clock.set_fixed_time(now+25)
    bus.update(longitude=77.5890, fixAt=now+10)
    refresh(1)
    bus.update(longitude=77.5892, fixAt=now+12, route="362-C")
    refresh(1)
    feed["status"] = "unavailable"
    refresh(1)
    expect(get(".radar-marker")).to_have_count(0)
    feed["status"] = "available"
    bus.update(longitude=77.5894, fixAt=now+14)
    refresh(1)
    page.emulate_media(reduced_motion="reduce")
    bus.update(longitude=77.5896, fixAt=now+16)
    refresh(1)
    # An open report list must keep its keyboard position across refreshes.
    get("#fleet-open").click()
    row = get("#bus-rows button").first
    expect(get("#fleet-info")).to_contain_text("1 report ·")
    row.focus()
    refresh(1)
    expect(row).to_be_focused()
    row.press("Enter")
    expect(get("#radar-detail")).to_contain_text("Heading N")
    page.clock.set_fixed_time(now+110)
    expect(get("#radar-detail")).to_contain_text("Stale")
    get("#radar-close").click()
    # The browser's permission prompt may outlive a newer gesture on the map.
    page.evaluate("""() => {
        navigator.geolocation.getCurrentPosition = (success, failure) => {
            window.located = () => success({coords: {longitude: 77.6, latitude: 12.96, accuracy: 12}});
            window.failed = code => failure({code});
        };
    }""")
    for code, message in [(1, "Location access is off"), (3, "Location timed out")]:
        get("#near-me").click()
        page.evaluate("code=>failed(code)", code)
        expect(get("#notice")).to_contain_text(message)
        expect(get("#near-me")).to_be_enabled()
    get("#near-me").click()
    get("#zoom-in").click()
    zoom = page.evaluate("canvasMap.zoom()")
    page.evaluate("located()")
    expect(get(".user-location")).to_have_count(1)
    assert page.evaluate("canvasMap.zoom()") == zoom
    get("#near-me").click()
    page.evaluate("located()")
    expect(get(".user-location")).to_have_count(1)
    page.wait_for_function("canvasMap.zoom()===15")
    print("PASS Canvas GPS compatibility, stale fix, outage, bearings, reduced motion, focus and location")
    browser.close()
