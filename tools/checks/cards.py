"""cards.py [--touch] : tries the place cards, the search, taps on buildings and the two secrets with real clicks,
or with --touch with real touches on an upright phone. Prints ok or WRONG for each thing, and any error on the page."""
import asyncio, sys
from playwright.async_api import async_playwright
touch = '--touch' in sys.argv
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
STATE = """() => { const G = __iiscRide, on = (c) => document.body.classList.contains(c); return { card: G.card.key, x: G.cycle.pos.x, z: G.cycle.pos.y, ...G.cam(),
  map: on('mapopen'), above: on('exploring'), photo: on('photo'), toast: document.getElementById('toast').textContent, bird: [G.bird.pos.x, G.bird.pos.y, G.bird.pos.z],
  go: !document.querySelector('#card .c-go').classList.contains('hidden') }; }"""
async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(args=GL)
    W, H = (390, 780) if touch else (1000, 600)
    c = await b.new_context(viewport={'width': W, 'height': H}, has_touch=touch, is_mobile=touch); pg = await c.new_page(); cdp = await c.new_cdp_session(pg)
    errors, wrong = [], []
    pg.on('pageerror', lambda e: errors.append(str(e)[:300])); pg.on('console', lambda m: errors.append(m.text[:300]) if m.type == 'error' and 'Failed to load' not in m.text else None)
    await pg.route('**/fonts.g*/**', lambda r: r.abort()); await pg.goto('http://127.0.0.1:8765/?time=11', timeout=120000)
    await pg.wait_for_function('window.__iiscRideReady||window.__loadError', timeout=240000, polling=300)
    js, rest = pg.evaluate, pg.wait_for_timeout
    state = lambda: js(STATE)
    # where a point of the campus is on the screen now
    spot = lambda x, y, z: js("([x,y,z])=>{const v=new __iiscRide.THREE.Vector3(x,y,z).project(__iiscRide.camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]}", [x, y, z])
    async def press(x, y):
      await (pg.touchscreen.tap(x, y) if touch else pg.mouse.click(x, y)); await rest(250)
    async def hit(css): await (pg.tap(css) if touch else pg.click(css)); await rest(300)   # a button on the page
    async def drag(x, y, dx, dy, hold):   # press, move, hold, let go
      if touch:
        send = lambda t, pts: cdp.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': pts})
        await send('touchStart', [{'x': x, 'y': y}])
        for i in range(1, 6): await send('touchMove', [{'x': x + dx * i / 5, 'y': y + dy * i / 5}]); await rest(16)
        await rest(hold); await send('touchEnd', [])
      else:
        await pg.mouse.move(x, y); await pg.mouse.down(); await pg.mouse.move(x + dx, y + dy, steps=5); await rest(hold); await pg.mouse.up()
      await rest(200)
    async def stand(x, z, h=0):   # back on the cycle at a spot, toy view, nothing open
      await js("([x,z,h])=>{const G=__iiscRide;G.setView('toy',false);G.goTo(G.places.get('Main Building'));G.cycle.reset(x,z,h);G.settle()}", [x, z, h]); await rest(500)
    def say(what, good, more=''): print('ok   ' if good else 'WRONG', what, '' if good else more, flush=True); good or wrong.append(what)
    far = lambda a, b: ((a['x'] - b['x']) ** 2 + (a['z'] - b['z']) ** 2) ** 0.5

    await js("document.getElementById('start').click()"); await stand(115.5, -64)
    await press(*await spot(110, 3.2, -31)); s = await state(); say('a tap on the Main Building opens its card', s['card'] == 'Main Building' and s['go'], s)
    a = await state(); await drag(W * 0.25, H * 0.7, 0, -60, 1500); s = await state(); say('the cycle still rides with a card open', far(a, s) > 1.5 and s['card'] == 'Main Building', [a, s])
    a = await state(); await drag(W * 0.75, H * 0.66, -70, 0, 100); s = await state(); say('dragging on the right still looks around', abs(a['yaw'] - s['yaw']) > 0.2 and s['card'] == 'Main Building', [a, s])
    await js("__iiscRide.cycle.reset(115.5,-112,0)"); await rest(400); s = await state(); say('the card closes once you have ridden away', s['card'] is None, s)
    await stand(115.5, -64); await press(*await spot(110, 3.2, -31)); await press(*await spot(113.5, 0, -61)); s = await state(); say('a tap on the ground closes the card', s['card'] is None, s)
    await press(*await spot(115.5, 2.6, -49)); s = await state(); say('a tap on the statue opens its card', s['card'] == 'Tata statue', s)
    await hit('#card .c-x'); s = await state(); say('the cross closes it', s['card'] is None, s)
    await stand(-3.4, -15.8, 1.57); await hit('#near'); s = await state(); say('a tap on the name in the corner opens the card, with no "Ride here"', s['card'] == 'Nesara' and not s['go'], s)
    await js("__iiscRide.card.close()")

    await hit('#find'); s = await state(); say('the search button opens the map with the box ready', s['map'] and await js("document.activeElement.type==='search'"), s)
    await pg.keyboard.type('vmpt '); s = await state(); say('typing there presses no shortcuts', s['view'] == 'toy' and not s['above'] and not s['photo'] and s['map'], s)
    await pg.fill('.fm-find input', 'health'); await rest(150); n = await js("document.querySelectorAll('.fm-list button').length"); await pg.keyboard.press('Enter'); await rest(300); s = await state(); say('Enter takes the first result', n > 0 and s['card'] == 'Health centre', [n, s])
    await hit('#card [data-go=ride]'); s = await state(); say('"Ride here" goes there and closes the map', not s['map'] and s['card'] is None and far(s, {'x': -59, 'z': 46}) < 25, s)
    a = await state(); await drag(W * 0.25, H * 0.7, 30, -50, 1200); s = await state(); say('you can ride off during the arrival', far(a, s) > 1.5, [a, s]); await js("__iiscRide.settle()")
    await hit('#minimap'); at = await js("""async()=>{const src=performance.getEntriesByType('resource').map((e)=>e.name).find((n)=>n.includes('/src/data.js')),{BOUNDS:B}=await import(src),r=document.querySelector('#fullmap canvas').getBoundingClientRect(),p=__iiscRide.places.get('Library');
      return [r.left+(p.x-B[0]+12)/(B[2]-B[0]+24)*r.width, r.top+(p.z-B[1]+12)/(B[3]-B[1]+24)*r.height]}""")
    await press(*at); s = await state(); say('a tap on the full map opens the card of that place', s['map'] and s['card'] is not None, s)
    await hit('#card [data-go=hover]'); s = await state(); say('"From above" shows it from above', s['above'] and not s['map'] and s['card'] is None, s)
    await js("__iiscRide.settle()"); await rest(300); await press(W / 2, H / 2); s = await state(); say('taps work from above too', s['above'] and s['card'] is not None, s)
    await hit('#card [data-go=ride]'); s = await state(); say('and "Ride here" comes back down', not s['above'] and s['card'] is None, s)

    await stand(115.5, -64); await js("document.getElementById('photo').click()"); await rest(200); await press(*await spot(110, 3.2, -31)); s = await state(); say('no cards in photo mode', s['photo'] and s['card'] is None, s)
    await js("document.getElementById('photo-exit').click()")
    await stand(116, -56); xyz = await js("(()=>{const p=__iiscRide.places.get('Tata statue');return [p.x,4.9,p.z+0.46]})()"); await press(*await spot(*xyz)); s = await state(); say('secret 1: the little Main Building in his hands', 'From his hands' in s['toast'], s)
    await stand(115.5, -100); await js("__iiscRide.setView('eyes',false);__iiscRide.settle()"); await rest(300); s = await state()   # from the rider's eyes you see the sky
    for _ in range(18):   # the kite may be off the screen or behind a button: wait for it to come round
      if s['view'] == 'bird': break
      await rest(700); s = await state(); x, y = await spot(*s['bird'])
      if await js("([x,y])=>(document.elementFromPoint(x,y)||{}).id==='scene'", [x, y]): await press(x, y); s = await state()
    say('secret 2: a tap on the kite lets you fly it', s['view'] == 'bird', s)
    if s['view'] == 'bird':
      a = await state(); await rest(1500); s = await state(); say('it flies', abs(a['bird'][0] - s['bird'][0]) + abs(a['bird'][2] - s['bird'][2]) > 5, [a, s])
      await js("document.getElementById('view').click()"); await rest(400); s = await state(); say('and the view button lands you on a road', s['view'] == 'eyes', s)
    print('errors on the page:', errors or 'none'); print('all ok' if not wrong and not errors else f'{len(wrong)} wrong: ' + '; '.join(wrong)); await b.close()
asyncio.run(main())
