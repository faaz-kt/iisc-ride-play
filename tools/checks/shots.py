"""shots.py OUTFOLDER LIST : pictures of the real game from free spots, one file each (1280 x 720), plus one sheet with all of them.

LIST is a text file with one picture per line; empty lines and lines that start with # are skipped:
  name | hour | x,y,z | x,y,z | angle                       where the camera stands on the map, what it looks at, angle of view in degrees
  name | hour | @building key | s,y,o | s,y,o | angle       the same measured from a building's front wall: s = along it (to the right as you
                                                            face it), y = up, o = out from it. 1 unit = 2 m, a rider's eyes are at y 0.95
GitHub's computers run this one for every push to the branch work-2-jan (.github/workflows/checks.yml)."""
import asyncio, base64, io, itertools, math, os, re, sys
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw, ImageFont
out, listing = sys.argv[1:3]; W, H = 1280, 720; F = ImageFont.load_default(20)
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
PIC = """(v)=>{const {THREE,scene,renderer,cycle}=__iiscRide,c=new THREE.PerspectiveCamera(v.f,1280/720,0.05,1200);c.position.set(...v.p);c.lookAt(...v.t);cycle.root.visible=false;
  renderer.setRenderTarget(null);renderer.render(scene,c);cycle.root.visible=true;return renderer.domElement.toDataURL('image/jpeg',0.93).split(',')[1]}"""
# the front wall of a building: its middle and the way it looks
DOOR = """(q)=>{const L=__iiscRide.world.plain,t=L.find(t=>t.b.key===q)||L.find(t=>t.b.key.toLowerCase().includes(q.toLowerCase()));return t&&t.door?{k:t.b.key,m:t.door.mid,n:t.door.n}:null}"""
nums = lambda s: [float(x) for x in s.split(',')]


async def main():
  lines = [[x.strip() for x in l.split('|')] for l in open(listing, encoding='utf-8').read().splitlines() if l.strip() and not l.startswith('#')]
  os.makedirs(out, exist_ok=True); ims, errs = [], []
  async with async_playwright() as p:
    b = await p.chromium.launch(args=GL)
    for hour, group in itertools.groupby(sorted(lines, key=lambda a: float(a[1])), key=lambda a: a[1]):   # the game is loaded once for every hour
      pg = await b.new_page(viewport={'width': W, 'height': H})
      pg.on('pageerror', lambda e: errs.append('PAGE ERROR ' + str(e)[:500])); pg.on('console', lambda m: errs.append(m.text[:600]) if m.type == 'error' and 'Failed to load' not in m.text else None)
      await pg.route('**/fonts.g*/**', lambda r: r.abort()); await pg.goto('http://127.0.0.1:' + os.environ.get('IISC_PORT', '8765') + '/?time=' + hour, timeout=120000)
      await pg.wait_for_function('window.__iiscRideReady||window.__loadError', timeout=240000, polling=500)
      await pg.evaluate("document.getElementById('start').click();__iiscRide.setView('follow',false)")
      for a in group:
        name, rest = a[0], a[2:]
        if rest[0].startswith('@'):
          d = await pg.evaluate(DOOR, rest[0][1:])
          if not d: print('no such building:', rest[0]); continue
          (mx, mz), (nx, nz) = d['m'], d['n']; at = lambda s, y, o: [mx + nz * s + nx * o, y, mz - nx * s + nz * o]; P, T = at(*nums(rest[1])), at(*nums(rest[2])); rest = rest[1:]
        else: P, T = nums(rest[0]), nums(rest[1])
        # the rider goes near what is looked at, so its small parts are loaded, and then stands behind the camera, so nothing is thinned out for him
        far = math.hypot(P[0] - T[0], P[2] - T[2]) or 1; ux, uz = (P[0] - T[0]) / far, (P[2] - T[2]) / far
        await pg.evaluate('(a)=>__iiscRide.cycle.reset(a[0],a[1],a[2])', [T[0] + ux * min(far, 6), T[2] + uz * min(far, 6), math.atan2(-ux, -uz)]); await pg.wait_for_timeout(2500)
        await pg.evaluate('(a)=>__iiscRide.cycle.reset(a[0],a[1],a[2])', [P[0] + ux * 2, P[2] + uz * 2, math.atan2(-ux, -uz)]); await pg.wait_for_timeout(1500)
        await pg.evaluate('__iiscRide.settle()'); await pg.wait_for_timeout(1500)
        im = Image.open(io.BytesIO(base64.b64decode(await pg.evaluate(PIC, {'f': float(rest[2]) if len(rest) > 2 else 58, 'p': P, 't': T})))).convert('RGB').resize((W, H))
        im.save(os.path.join(out, re.sub(r'[^A-Za-z0-9]+', '_', name).strip('_') + f'_{hour}h.jpg'), quality=90); print('made', name, 'at', hour, flush=True)
        im = im.resize((W // 2, H // 2), Image.LANCZOS); g = ImageDraw.Draw(im); g.rectangle([0, 0, g.textlength(name, font=F) + 12, 27], fill=(0, 0, 0)); g.text((6, 2), name, fill=(255, 255, 0), font=F); ims.append(im)
      await pg.close()
    await b.close()
  if ims:
    s = Image.new('RGB', (W, H // 2 * ((len(ims) + 1) // 2)), 'white'); [s.paste(im, ((i % 2) * W // 2, (i // 2) * H // 2)) for i, im in enumerate(ims)]; s.save(os.path.join(out, 'shots_sheet.jpg'), quality=88)
  print(len(ims), 'pictures; errors:', list(dict.fromkeys(errs))[:6] or 'none')
asyncio.run(main())
