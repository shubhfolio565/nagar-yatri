"""Run a controlled city tour in Chromium using a staged or published site."""
import argparse
import json
import os
from pathlib import Path
import shutil
import datetime

from playwright.sync_api import expect, sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument('url')
parser.add_argument('--canvas',action='store_true')
args=parser.parse_args()
routes=json.loads((Path(__file__).parents[1]/'dist/data/routes.json').read_text())
route=next(r for r in routes if r[0]=='500-D' and r[1]=='Central Silk Board')
vehicle=dict(id='NY42', route=route[0],routeId=route[3],shapeId=route[4],direction=route[1],
             assignment='trip',latitude=12.9744,longitude=77.5886,bearing=42,
             service='ordinary',freshness='fresh',reportedStop=route[2][7])
with sync_playwright() as pw:
    proxy=os.getenv('HTTPS_PROXY')
    flags=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-gl=angle']
    if args.canvas:
        flags+=['--disable-webgl','--disable-gpu']
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=flags,
                              proxy={'server':proxy,'bypass':'localhost,127.0.0.1'} if proxy else None)
    page=browser.new_page(ignore_https_errors=True,viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
    instant=datetime.datetime.fromisoformat('2026-12-15T18:10:00+05:30')
    page.clock.set_fixed_time(instant)
    page.set_default_timeout(45000)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    def report(r):
        now=int(instant.timestamp())
        age=180 if vehicle['freshness']=='stale' else 5
        r.fulfill(json=dict(mode='live',status='available',feedAt=now,vehicles=[dict(vehicle,fixAt=now-age)]))
    page.route('**/api/bengaluru/live-vehicles*',report)
    page.goto(args.url,wait_until='domcontentloaded')
    page.wait_for_function("typeof ready !== 'undefined' && ready && routes.length",timeout=90000)
    get=page.locator
    assert get('.intro').bounding_box()['width']>=365
    expect(get('#dimension')).to_have_count(0)
    expect(get('#demo')).to_be_hidden()
    expect(get('#bus-labels')).to_be_hidden()
    get('.map-key > summary').click()
    if not args.canvas:
        page.wait_for_function("map.getPitch()>45 && document.querySelector('.model canvas')")
        get('#turn-city').click()
        page.wait_for_function('map.getBearing()>0')
    else:
        expect(get('#turn-city')).to_be_hidden()
        assert page.evaluate('Boolean(canvasMap)')
    get('#bus-labels').click()
    expect(get('#bus-labels')).to_have_attribute('aria-pressed','false')
    get('#bus-labels').click()
    get('.map-key > summary').click()
    get('#fleet-open').click()
    get('#everywhere').click()
    get('#bus-lookup').fill('ny42')
    get('#bus-rows button').first.click()
    expect(get('#radar-pattern')).to_contain_text('36 timetable stops',timeout=30000)
    get('#follow-bus').click()
    expect(get('#follow-bus')).to_have_attribute('aria-pressed','true')
    get('#bus-schedule summary').click()
    expect(get('#bus-schedule .trip-times li')).to_have_count(36,timeout=20000)
    get('#radar-close').click()
    get('#plan').click()
    get('#origin').fill('Hebbala')
    get('#destination').fill('Central Silk Board')
    get('#find-trips').click()
    # The 46-stop 500-DJ can sort above 500-D as the service day advances.
    option=get('.journey .route-choice').filter(has=page.get_by_text('500-D',exact=True)).first
    expect(option).to_be_visible(timeout=30000)
    expect(get('.journey-time').first).to_contain_text('Scheduled',timeout=30000)
    # A report can age out while its original trip result remains open.
    report_link=get('.journey details button').filter(has_text='NY42').first
    get('.journey details').filter(has_text='NY42').first.locator('summary').click()
    vehicle['freshness']='stale'
    get('#radar-refresh').evaluate('button=>button.click()')
    page.wait_for_function("radar.reports()?.[0]?.freshness==='stale'")
    report_link.click()
    expect(get('#planner')).to_be_visible()
    expect(report_link).to_have_count(0)
    get('#swap').click()
    expect(get('#origin')).to_have_value('Central Silk Board')
    get('#swap').click()
    expect(option).to_contain_text('₹40')
    expect(option).to_contain_text('33.0 km')
    option.click()
    expect(get('.ride-pin')).to_have_count(2)
    expect(get('#itinerary')).to_contain_text('Hebbala')
    get('#itinerary .cost-line button').click()
    expect(get('#origin')).to_have_value('Hebbala')
    option.click()
    get('#itinerary summary').first.click()
    get('#itinerary button').filter(has_text='Full route').first.click()
    expect(get('#leg-note')).to_contain_text('Hebbala')
    expect(get('#live')).to_be_checked()
    expect(get('#demo')).to_be_hidden()
    expect(get('#fleet-outage')).to_be_hidden()
    if not args.canvas:
        page.wait_for_function("""async () => {
            const [path, stops] = await Promise.all(['path','stations'].map(id => map.getSource(id).getData()));
            const color = RouteBadges.forRoute('500-D').color;
            return path.features.length > 0 && stops.features.length === 36 &&
                [...path.features, ...stops.features].every(feature => feature.properties.color === color);
        }""",timeout=30000)
    get('#schedule summary').click()
    expect(get('#schedule .trip-times li')).to_have_count(36,timeout=15000)
    get('#schedule .times button').first.click()
    stop=get('#schedule select').first
    stop.focus()
    stop.select_option('6')
    expect(stop).to_be_focused()
    expect(get('#schedule .trip-times .chosen')).to_have_count(1)
    date=get('#schedule select').last
    date.focus()
    date.select_option(index=1)
    expect(date).to_be_focused()
    assert not errors,errors
    print("PASS", "Canvas" if args.canvas else "WebGL", 'fleet, follow, planner, swap, schedule, stop selection')
    browser.close()
