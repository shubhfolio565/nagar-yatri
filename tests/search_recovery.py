"""Run the keyboard, link and failed-download regression checks against a Site URL."""
import shutil
import sys

from playwright.sync_api import expect, sync_playwright


def run(site):
    with sync_playwright() as driver:
        browser = driver.chromium.launch(executable_path=shutil.which("chromium"),
                                         args=["--no-sandbox", "--disable-webgl"])
        context = browser.new_context(ignore_https_errors=True, viewport={"width": 393, "height": 510},
                                      locale="kn-IN", reduced_motion="reduce")
        page = context.new_page()
        page.route("**/data/routes.json", lambda r: r.abort(), times=1)
        page.goto(site, wait_until="domcontentloaded")
        retry = page.get_by_role("button", name="Retry timetable")
        expect(retry).to_be_visible()
        search = page.locator("#search")
        search.fill("  500   d  ")
        expect(retry).to_be_visible()
        retry.press("Enter")
        results = page.locator("#results button")
        expect(results.first).to_have_accessible_name("Route 500-D toward Central Silk Board")
        expect(results.nth(1)).to_have_accessible_name("Route 500-D toward Hebbala")
        expect(results.first.locator(".route-number")).to_have_text("500-D")
        expect(results.first.locator("span")).to_have_text("toward Central Silk Board")
        search.press("ArrowDown")
        page.keyboard.press("ArrowDown")
        expect(results.nth(1)).to_be_focused()
        page.keyboard.press("ArrowUp")
        expect(results.first).to_be_focused()
        page.route("**/data/shapes-*.json", lambda request: request.abort(), times=1)
        page.keyboard.press("Enter")
        expect(page.locator("#summary")).to_be_focused()
        expect(page.locator("#summary")).to_have_text("Route 500-D")
        shape_retry = page.get_by_role("button", name="Retry route line")
        expect(shape_retry).to_be_visible()
        assert page.evaluate("line.length") == 0
        expect(page.locator("#stops button")).to_have_count(36)
        shape_retry.click()
        page.wait_for_function("line.length > 36")
        context.grant_permissions([])
        page.evaluate("""() => Object.defineProperty(navigator, 'clipboard', {configurable:true,
          value:{writeText:async()=>{throw new DOMException('Denied','NotAllowedError')}}})""")
        page.locator("#copy-link").press("Enter")
        manual = page.locator("#manual-link")
        expect(manual).to_be_focused()
        link = manual.input_value()
        assert "stop=" not in link
        fresh = browser.new_page(ignore_https_errors=True)
        fresh.goto(link, wait_until="domcontentloaded")
        expect(fresh.locator("#direction option:checked")).to_contain_text("Central Silk Board")
        page.goto(site + "?route=retired&id=invalid", wait_until="domcontentloaded")
        expect(page.locator("#link-status")).to_contain_text("out of date")
        expect(page.locator("#details")).to_be_hidden()
        expect(search).to_be_focused()
        search.fill("Anjanapura RTO Office")
        search.press("ArrowDown")
        page.keyboard.press("Enter")
        serving = page.locator("#serving-routes button").first
        expect(serving).to_be_focused()
        serving.press("Enter")
        expect(page.locator("#summary")).to_have_text("Route 215-B")
        page.go_back()
        expect(page.locator("#summary")).to_have_text("Stop details")
        page.go_forward()
        expect(page.locator("#summary")).to_have_text("Route 215-B")
        page.reload(wait_until="domcontentloaded")
        expect(page.locator("#selected-stop")).to_contain_text("Anjanapura RTO Office")
        page.locator("#copy-link").focus()
        page.keyboard.press("Escape")
        expect(page.locator("#details")).to_be_hidden()
        expect(search).to_be_focused()
        search.fill("500 d")
        search.press("Enter")
        expect(page.locator("#summary")).to_be_focused()
        page.locator("#plan").click()
        for selector in ("#origin", "#destination"):
            field = page.locator(selector)
            field.fill("Anjanapura")
            field.press("ArrowDown")
            expect(page.locator("#trip-matches button").first).to_be_focused()
            page.keyboard.press("ArrowUp")
            expect(field).to_be_focused()
        page.keyboard.press("Escape")
        expect(page.locator("#plan")).to_be_focused()
        page.locator(".skip-map").press("Enter")
        expect(page.locator("#map-tools")).to_be_focused()
        browser.close()


if __name__ == "__main__":
    run(sys.argv[1].rstrip("/") + "/")
