"""Use the paired Nov 2026 feed and a fixed local evening to test an overnight search."""
import argparse
import datetime
import os
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright, expect

parser=argparse.ArgumentParser()
parser.add_argument("url")
parser.add_argument("--canvas",action="store_true")
parser.add_argument("--output",type=Path)
args=parser.parse_args()
with sync_playwright() as pw:
    proxy=os.getenv('HTTPS_PROXY')
    flags=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-gl=angle']
    if args.canvas:
        flags+=['--disable-webgl','--disable-gpu']
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=flags,
        proxy={'server':proxy,'bypass':'localhost,127.0.0.1'} if proxy else None)
    page=browser.new_page(ignore_https_errors=True,viewport={'width':390,'height':844},has_touch=True,reduced_motion='reduce')
    page.clock.set_fixed_time(datetime.datetime.fromisoformat('2026-12-15T18:00:00+05:30'))
    page.set_default_timeout(50000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    get=page.locator
    def shot(name):
        if args.output:
            args.output.mkdir(exist_ok=True,parents=True)
            page.wait_for_timeout(750)
            page.screenshot(path=args.output/(name+'.jpg'),type='jpeg',quality=92)
    def visible_route():
        page.wait_for_timeout(400)
        bounds=page.evaluate("""() => [...document.querySelectorAll('.ride-pin')].map(p=>{
         const b=p.getBoundingClientRect(),m=document.querySelector('#map').getBoundingClientRect();
         return [p.textContent,...[b.x,b.y,b.right,b.bottom,m.width,m.height].map(Math.round)];
        })""")
        print('Journey markers',bounds,flush=True)
        for name,x,y,r,b,w,h in bounds:
            assert x>=0 and y>=0 and r<=w and b<=h,(name,x,y,r,b,w,h)
        assert page.evaluate("""() => [...document.querySelectorAll('.ride-pin')].every(p=>{
          const b=p.getBoundingClientRect();
          return ![...document.querySelectorAll('.intro,.zoom-group,#near-me,.map-key,#details,.ride-pin')].some(el=>{
           const t=el.getBoundingClientRect();
           return el!==p && b.x<t.right && b.right>t.x && b.y<t.bottom && b.bottom>t.y
          });
        })""")
    page.route("**/api/bengaluru/live-vehicles*",lambda r:r.fulfill(json={"mode":"live","status":"available","feedAt":1797337800,"vehicles":[]}))
    page.goto(args.url,wait_until='domcontentloaded')
    page.wait_for_function("typeof ready!=='undefined' && ready && routes.length",timeout=90000)
    if get('#welcome button').is_visible():get('#welcome button').click()
    get('#search').fill('500-D')
    get('#search').press('ArrowDown')
    get('#results button').first.press('Enter')
    expect(get('#summary')).to_contain_text('500-D')
    get('#selection-back').click()
    expect(get('#search')).to_have_value('500-D')
    expect(get('#results button').first).to_be_visible()
    get('#search').press('Escape')
    get('#plan').click()
    page.context.clear_permissions()
    get('#near-origin').click()
    expect(get('#trip-matches')).to_contain_text('Location unavailable',timeout=15000)
    page.context.set_geolocation({'latitude':12.91692,'longitude':77.48242,'accuracy':20})
    page.context.grant_permissions(['geolocation'])
    get('#near-origin').click()
    get('#trip-matches button').filter(has_text='Kengeri Railway Station').first.click()
    expect(get('#origin')).to_have_value('Kengeri Railway Station')
    get('#destination').fill('Attibele')
    get('#find-trips').click()
    option=get('.journey .route-choice').filter(has_text='Corporation').first
    expect(option).to_contain_text('₹107',timeout=30000)
    expect(option).to_contain_text('48.1 km')
    assert get('.journey').count()<=3
    shot('connections')
    option.click()
    expect(get('.ride-pin')).to_have_count(3)
    expect(get('#itinerary')).to_contain_text('16 min wait')
    expect(get('#itinerary')).to_contain_text('O EXP-KBS3A')
    expect(get('#summary')).to_contain_text('141 min')
    assert page.evaluate("activeRide.every(l=>l.path.points.length>1)")
    if not args.canvas:
        page.wait_for_function('map.isStyleLoaded() && !map.isMoving()')
    shot('transfer')
    visible_route()
    get('#itinerary summary').first.click()
    expect(get('#itinerary .trip-times li')).to_have_count(34)
    get('#itinerary summary').last.click()
    expect(get('#itinerary')).to_contain_text('₹38')
    expect(get('#itinerary')).to_contain_text('₹69')
    page.go_back()
    expect(get('#planner')).to_be_visible()
    expect(get('#destination')).to_have_value('Attibele')
    for w,h,size in [(1280,830,100),(851,393,100),(320,568,100),(320,425,200)]:
        page.set_viewport_size({'width':w,'height':h})
        page.evaluate("v=>document.documentElement.style.fontSize=v+'%'",size)
        assert get('#planner').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        option.click()
        if not args.canvas:page.wait_for_function("!map.isMoving()")
        shot('route-'+str(w)+'x'+str(h))
        visible_route()
        assert get('#itinerary').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        get('#itinerary .cost-line button').click()
        expect(get('#planner')).to_be_visible()
    page.evaluate("document.documentElement.style.fontSize='100%'")
    page.set_viewport_size({'width':390,'height':435})
    get('#destination').fill('Kengeri Railway Station')
    get('#find-trips').click()
    expect(get('#journeys')).to_contain_text('two different stops')
    get('#destination').fill('NotAStop')
    get('#find-trips').click()
    expect(get('#trip-matches')).to_contain_text('No matching stop')
    get('#origin').fill('Hebbala')
    get('#destination').fill('Central Silk Board')
    page.route("**/data/fares/*",lambda r:r.abort())
    page.route("**/data/shapes-*",lambda r:r.abort())
    page.evaluate('buckets.clear()')
    get('#find-trips').click()
    missing=get('.journey .route-choice').filter(has_text='500-D').first
    expect(missing).to_contain_text('Distance unavailable',timeout=30000)
    expect(missing).to_contain_text('Fare unavailable')
    missing.click()
    expect(get('#itinerary')).to_contain_text('route line is unavailable')
    expect(get('.ride-pin')).to_have_count(2)
    assert page.evaluate("activeRide.every(l=>!l.path)")
    get('#details .dismiss-selection').click()
    expect(get('.ride-pin')).to_have_count(0)
    assert not errors,errors
    print("PASS", "Canvas" if args.canvas else "WebGL", 'transfer, map fit, 200% text, location denial, partial data, history')
    browser.close()
