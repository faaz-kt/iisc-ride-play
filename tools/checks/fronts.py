"""fronts.py OUT hour [filter] : the entrance side of every labelled ordinary building, as a contact sheet"""
import sys,asyncio,base64,io,json
from playwright.async_api import async_playwright
from PIL import Image,ImageDraw,ImageFont
out,hr=sys.argv[1:3]; flt=sys.argv[3] if len(sys.argv)>3 else ''; skip=int(sys.argv[4]) if len(sys.argv)>4 else 0; W,H=560,315; cols=5
F=ImageFont.load_default(17)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':W,'height':H}); pg.on('pageerror',lambda e:print('ERR',str(e)[:400])); pg.on('console',lambda m:print('CON',m.text[:500]) if m.type=='error' and 'Failed to load' not in m.text else None)
    await pg.route('**/fonts.g*/**',lambda r:r.abort()); await pg.goto('http://127.0.0.1:8765/?time='+hr,timeout=120000)
    await pg.wait_for_function('window.__iiscRideReady||window.__loadError',timeout=240000,polling=500); await pg.wait_for_timeout(1000)
    await pg.evaluate("document.getElementById('start').click();__iiscRide.setView('follow',false)"); await pg.wait_for_timeout(3000)
    L=await pg.evaluate("__iiscRide.world.plain.filter(t=>t.door).map(t=>({k:t.b.key,s:t.style,h:t.b.h,m:t.door.mid,n:t.door.n,l:t.door.len,to:t.door.to}))")
    L=[t for t in L if flt.lower() in t['k'].lower() or flt==t['s']] if flt else L; L.sort(key=lambda t:t['k']); print(len(L)); ims=[]
    for t in L[skip:skip+45]:
      D=min(15,max(9,t['l']*0.55)); x,z=t['m'][0]+t['n'][0]*D+t['n'][1]*D*0.35,t['m'][1]+t['n'][1]*D-t['n'][0]*D*0.35
      await pg.evaluate('(a)=>{__iiscRide.cycle.reset(a[0],a[1],0)}',[x,z]); await pg.wait_for_timeout(2600)
      r=await pg.evaluate('''(v)=>{const {THREE,scene,renderer,cycle}=__iiscRide;const c=new THREE.PerspectiveCamera(58,560/315,0.05,1200);c.position.set(v[0],2.3,v[1]);c.lookAt(v[2],Math.min(v[3]*0.5,3),v[4]);cycle.root.visible=false;renderer.setRenderTarget(null);renderer.render(scene,c);cycle.root.visible=true;return renderer.domElement.toDataURL('image/jpeg',0.9).split(',')[1]}''',[x,z,t['m'][0],t['h'],t['m'][1]])
      im=Image.open(io.BytesIO(base64.b64decode(r))).convert('RGB').resize((W,H)); d=ImageDraw.Draw(im); n=f"{t['k'][:44]} [{t['s']}]"; d.rectangle([0,0,d.textlength(n,font=F)+10,24],fill=(0,0,0)); d.text((5,3),n,fill=(255,255,0),font=F); ims.append(im)
    s=Image.new('RGB',(W*cols,H*((len(ims)+cols-1)//cols))); [s.paste(im,((i%cols)*W,(i//cols)*H)) for i,im in enumerate(ims)]; s.save(out+'.jpg',quality=88); print('errs',await pg.evaluate("localStorage.getItem('iiscride-errors')")); await b.close()
asyncio.run(main())
