"""Hold the basemap request to exercise the real intro and the flat fallback."""
import argparse
import os
from pathlib import Path
import shutil

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("url")
parser.add_argument("--screenshots", type=Path)
args = parser.parse_args()
if args.screenshots:
    args.screenshots.mkdir(parents=True, exist_ok=True)

with sync_playwright() as pw:
    proxy = os.getenv("HTTPS_PROXY")
    browser = pw.chromium.launch(
        executable_path=shutil.which("chromium"),
        args=["--no-sandbox", "--disable-webgl", "--disable-gpu"],
        proxy={"server": proxy, "bypass": "localhost,127.0.0.1"} if proxy else None,
    )
    for width, height, action in [(390, 844, "ready"), (1280, 830, "click"),
                                  (568, 320, "key"), (320, 568, "focus")]:
        page = browser.new_page(viewport={"width": width, "height": height},
                                ignore_https_errors=True, reduced_motion="reduce")
        pending, errors = [], []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/liberty.json", lambda request: pending.append(request), times=1)
        page.route("**/api/bengaluru/live-vehicles*", lambda r: r.abort())
        page.goto(args.url, wait_until="domcontentloaded", timeout=60000)
        intro = page.locator("#welcome")
        expect(intro).to_be_visible()
        page.wait_for_function("document.querySelector('#welcome img')?.naturalWidth > 0")
        assert page.evaluate("document.querySelector('#welcome i').getAnimations({subtree:true}).length===0")
        assert intro.evaluate("""intro => Array.from(intro.children).every(el => {
            const box = el.getBoundingClientRect();
            return box.left>=0 && box.top>=0 && box.bottom<=innerHeight && box.right<=innerWidth;
        })""")
        if args.screenshots:
            page.screenshot(path=args.screenshots/f"startup-{width}.jpg", quality=93)
        if action == "click":
            intro.get_by_role("button").click()
        elif action == "key":
            page.keyboard.press("Escape")
        elif action == "focus":
            page.locator("#search").focus()
            expect(page.locator("#search")).to_be_focused()
        else:
            assert pending
            pending[0].fallback()
            page.wait_for_function("ready && !!canvasMap", timeout=60000)
        expect(intro).to_have_count(0)
        if action != "ready" and pending:
            pending[0].abort()
        assert not errors, errors
        page.close()
    browser.close()
    print("PASS intro artwork, small/landscape screens, reduced motion, Escape, focus, skip and Canvas readiness")
