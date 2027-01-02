"""cost.py OUT [--desktop] [--time H] name=js ... : phone-size pictures with draw calls and triangles for each"""
import sys,asyncio,io
from playwright.async_api import async_playwright
from PIL import Image
a=sys.argv[1:]; out=a.pop(0); desk='--desktop' in a; port='--portrait' in a; hr='10'
if '--time' in a: i=a.index('--time'); hr=a[i+1]; del a[i:i+2]
a=[x for x in a if not x.startswith('--')]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    W,H=(1280,720) if desk else (390,844) if port else (844,390)
    cx=await b.new_context(viewport={'width':W,'height':H},has_touch=not desk,is_mobile=not desk); pg=await cx.new_page()
    pg.on('pageerror',lambda e:print('PAGEERR',str(e)[:400])); pg.on('console',lambda m:print('CON',m.text[:300]) if m.type=='error' and 'Failed to load' not in m.text else None)
    await pg.route('**/fonts.g*/**',lambda r:r.abort()); await pg.goto('http://127.0.0.1:8765/?time='+hr,timeout=120000)
    await pg.wait_for_function('window.__iiscRideReady||window.__loadError',timeout=240000,polling=500)
    await pg.evaluate("document.getElementById('start').click()"); await pg.wait_for_timeout(5000); ims=[]
    for x in a:
      n,js=x.split('=',1); await pg.evaluate('()=>{const G=window.__iiscRide;'+js+'}'); await pg.wait_for_timeout(4500)
      await pg.evaluate('window.__iiscRide.settle()'); await pg.wait_for_timeout(2500)
      r=await pg.evaluate("(()=>{const G=__iiscRide,i=G.renderer.info.render;return [i.calls,i.triangles]})()"); print(f'{n:14s} calls {r[0]:4d}  triangles {r[1]:8d}')
      ims.append(Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'))
    c=4 if port else 2; rows=(len(ims)+c-1)//c; s=Image.new('RGB',(W*c,H*rows)); [s.paste(im,((i%c)*W,(i//c)*H)) for i,im in enumerate(ims)]; s.save(out+'.png'); print('errs',await pg.evaluate("localStorage.getItem('iiscride-errors')")); await b.close()
asyncio.run(main())
