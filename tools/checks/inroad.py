"""inroad.py : lists trees that stand on a road or path"""
import os,asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    pg=await b.new_page(); pg.on('pageerror',lambda e:print('ERR',str(e)[:300]))
    await pg.route('**/index.html',lambda r:r.continue_()); await pg.route('**/src/main.js*',lambda r:r.abort()); await pg.goto('http://127.0.0.1:8765/index.html')
    import re; v=re.search(r"art\.js\?v=(\w+)",open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','src','world.js'),encoding='utf-8').read()).group(1)
    print(await pg.evaluate('''async(v)=>{document.head.insertAdjacentHTML('beforeend','');const A=await import('/src/art.js?v='+v),W=await import('/src/waylook.js?v='+v),D=await import('/src/data.js?v='+v);
      const out=[];let n=0;for(const t of A.trees){let best=[99,''];for(const r of W.roads){if(r.kind==='highway')continue;for(let i=0;i<r.pts.length-1;i++){const [ax,az]=r.pts[i],[bx,bz]=r.pts[i+1],dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz||1,u=Math.max(0,Math.min(1,((t[0]-ax)*dx+(t[1]-az)*dz)/L)),d=Math.hypot(t[0]-ax-u*dx,t[1]-az-u*dz)-r.w/2;if(d<best[0])best=[d,r.name]}}
        if(best[0]<0.25){n++;if(out.length<30)out.push([t[0].toFixed(1),t[1].toFixed(1),t[2].toFixed(1),D.treeSpecies[t[3]],best[0].toFixed(2),best[1]].join(' '))}}
      return 'trees '+A.trees.length+' on a way: '+n+'\\n'+out.join('\\n')}''',v)); await b.close()
asyncio.run(main())
