"""Chromium smoke test for one page staying open through dawn and sunset."""
import argparse
import datetime
import os
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('url')
parser.add_argument('--canvas', action='store_true')
args = parser.parse_args()

def instant(hm):
    return datetime.datetime.fromisoformat(f'2026-12-15T{hm}:00+05:30')

with sync_playwright() as pw:
    proxy = os.getenv('HTTPS_PROXY')
    flags = ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-gl=angle']
    if args.canvas:
        flags.extend(['--disable-webgl', '--disable-gpu'])
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=flags,
        proxy={'server': proxy, 'bypass': 'localhost,127.0.0.1'} if proxy else None)
    page = browser.new_page(ignore_https_errors=True, reduced_motion='reduce', timezone_id='America/New_York',
        viewport={'width': 390, 'height': 844}, has_touch=True)
    page.set_default_timeout(90000)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('console', lambda msg: errors.append(msg.text) if 'Shader Error' in msg.text else None)
    page.clock.set_fixed_time(instant('05:00'))
    page.route('**/api/bengaluru/live-vehicles*', lambda route: route.fulfill(json={
        'mode': 'live', 'status': 'available', 'vehicles': [], 'feedAt': int(instant('05:00').timestamp())}))
    page.goto(args.url, wait_until='domcontentloaded')
    page.wait_for_function("typeof ready!=='undefined' && ready && routes.length")
    if args.canvas:
        page.wait_for_selector('.ol-layers>.ol-layer')
        assert page.evaluate('!!canvasMap')
    else:
        page.wait_for_function("""()=>{
            const {facades, lamps}=document.getElementById('map').dataset;
            return +facades>0 && +lamps>0 && map.getLayer('street-trees')!==undefined;
        }""")
        camera = 'JSON.stringify([map.getCenter(),map.getPitch(),map.getBearing(),map.getZoom()])'
        before = page.evaluate(camera)
    get = page.locator
    assert page.evaluate("Daylight.current.night===1 && document.documentElement.hasAttribute('data-night')")
    get('#plan').click()
    get('#origin').fill('Hebbala')
    for hm, dark in [('12:30', False), ('17:55', False), ('20:00', True)]:
        page.clock.set_fixed_time(instant(hm))
        page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        light = page.evaluate('Daylight.current')
        assert light['dark'] == dark
        assert page.evaluate("document.documentElement.hasAttribute('data-night')") == dark
        assert page.evaluate("document.querySelector('meta[name=theme-color]').content") == ('#152039' if dark else '#fffbf3')
        assert get('#planner').is_visible() and get('#origin').input_value() == 'Hebbala'
        if hm == '17:55':
            assert 0 < light['night'] < .5 and light['gold'] > 0
        if args.canvas:
            filt = "e=>getComputedStyle(e).filter"
            assert (get('.ol-layers>.ol-layer').first.evaluate(filt) != 'none') == dark
            assert get('.ol-layers>.transit-overlay').first.evaluate(filt) == 'none'
        else:
            assert before == page.evaluate(camera)
            assert page.evaluate("map.getPaintProperty('nearby-stops','text-color')===Daylight.stopPaint()['text-color']")
            assert page.evaluate("map.getPaintProperty('lamp-corridors','line-opacity')") == light['night'] * .46
    get('#close-plan').click()
    get('#search').fill('500-D')
    get('#results button').first.wait_for()
    assert not errors, errors
    print('PASS', 'Canvas' if args.canvas else 'WebGL', 'Bengaluru clock, planner state, stop labels and search')
    browser.close()
