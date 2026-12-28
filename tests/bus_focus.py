"""Verify bus selection using a controlled feed against the local or published map."""
import argparse
import json
import shutil
import time
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("url")
parser.add_argument("--canvas", action="store_true")
args = parser.parse_args()
rows = json.loads((Path(__file__).parents[1] / "dist/data/routes.json").read_text())
route = next(r for r in rows if r[0] == '362-C' and r[1] == 'Beguru')
base = dict(route=route[0], routeId=route[3], shapeId=route[4], direction=route[1],
            assignment='trip', service='ordinary', latitude=12.9716, bearing=175)
vehicles = [
    dict(base, id="target", longitude=77.5946, reportedStop=route[2][12]),
    dict(base, id="peer", longitude=77.6046, direction=None, shapeId=None),
    dict(base, id="unknown", longitude=77.5846, route=None, routeId=None,
         shapeId=None, direction=None, assignment='unknown')
]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
        args=['--no-sandbox'] + (['--disable-webgl'] if args.canvas else
              ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-gl=angle']))
    page = browser.new_page(ignore_https_errors=True, reduced_motion='reduce',
        viewport=dict(width=393, height=851) if args.canvas else dict(width=1280, height=830))
    generation = 0
    def feed(request):
        global generation
        generation += 1
        now = int(time.time())
        request.fulfill(json=dict(mode='live', status='available', feedAt=now,
                            vehicles=[dict(v, fixAt=now - generation) for v in vehicles]))
    page.route('**/api/bengaluru/live-vehicles', feed)
    page.goto(args.url, wait_until='domcontentloaded')
    page.wait_for_function('typeof routes!=="undefined" && routes.length && ready',timeout=90000)
    # Start over the fixture at overview scale, independent of the new city camera.
    page.evaluate("() => canvasMap ? canvasMap.go([77.5946,12.9716],13,0) : void map.jumpTo({center:[77.5946,12.9716],zoom:13})")
    target = page.locator('[data-radar-key="bus:target"]')
    target.click(timeout=60000)
    expect(page.locator('#radar-pattern')).to_contain_text('33 timetable stops',timeout=30000)
    expect(page.locator('#radar-pattern')).to_contain_text('Reported stop')
    expect(page.locator('#radar-count')).to_contain_text('362-C · 2 reported')
    expect(page.locator('[data-radar-key="bus:unknown"]')).to_have_count(0)
    expect(target).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('#follow-bus')).to_be_focused()
    expect(page.locator('#radar-variants')).to_be_hidden()
    if not args.canvas:
        page.wait_for_function("map.querySourceFeatures('bus-focus').some(f=>f.geometry.type==='Point')")
        page.wait_for_function("map.queryRenderedFeatures({layers:['bus-focus-stops']}).length > 0")
        features = page.evaluate("""() => map.querySourceFeatures('bus-focus').map(f=>[f.geometry.type,f.properties.color])""")
        assert ['LineString','#315F80'] in features
        assert all(['Point',c] in features for c in ['#247054','#a34928','#ad4838','#879697'])
    camera = "() => canvasMap ? [canvasMap.zoom(),...canvasMap.project([77.59,12.97])] : [map.getZoom(),...map.getCenter().toArray()]"
    if not args.canvas:
        page.evaluate("""()=>{
          window.routeWrites=[];
          const source=map.getSource('bus-focus'),write=source.setData;
          source.setData=function(data){
            routeWrites.push(data.features.map(f=>f.geometry.type));
            return write.call(this,data);
          };
        }""")
        vehicles[0]["reportedStop"]=route[2][13]
    frame = page.evaluate(camera)
    page.locator('#radar-refresh').evaluate("el=>el.click()")
    expect(page.locator('#radar-refresh')).to_be_enabled()
    assert page.evaluate(camera) == frame
    if not args.canvas:
        page.wait_for_function("routeWrites.length && !document.getElementById('radar-refresh').hasAttribute('aria-busy')")
        assert page.evaluate("routeWrites.length===1 && routeWrites[0][0]==='LineString' && routeWrites[0].length===34")
        # An identical stop in another fresh fix leaves the entire line intact.
        vehicles[0]["reportedStop"]=None
        for _ in range(2):
            page.locator('#radar-refresh').evaluate("el=>el.click()")
            page.wait_for_function("!document.getElementById('radar-refresh').hasAttribute('aria-busy')")
        assert page.evaluate("routeWrites.length===2 && routeWrites[1][0]==='LineString'")
    page.locator('[data-radar-key="bus:peer"]').press('Enter')
    expect(page.locator('#radar-variants')).to_be_visible()
    page.locator('#radar-variant').select_option(index=1)
    expect(page.locator('#radar-pattern')).to_contain_text('Chosen pattern')
    chosen = page.locator('#radar-variant').input_value()
    page.locator('#radar-refresh').evaluate("el=>el.click()")
    expect(page.locator('#radar-refresh')).to_be_enabled()
    expect(page.locator('#radar-pattern')).to_contain_text('Chosen pattern',timeout=30000)
    expect(page.locator('#radar-variant')).to_have_value(chosen)
    page.locator('#radar-close').click()
    expect(page.locator('#radar-card')).to_be_hidden()
    expect(page.locator('#radar-count')).to_contain_text('3 reported')
    if not args.canvas:
        page.wait_for_function("map.querySourceFeatures('bus-focus').length===0")
    print('PASS', 'responsive Canvas' if args.canvas else 'desktop WebGL', '362-C, peer selection, refresh, route variants and exit')
    browser.close()
