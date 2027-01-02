"""crash.py : 336 short rides into things from 14 spots; prints how many ended inside a building, jumped, or got stuck"""
import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=await b.new_page(viewport={'width':320,'height':200}); pg.on('pageerror',lambda e:print('PAGEERR',str(e)[:400])); big=[]
    async def got(r):
      try: big.append((len(await r.body())//1024,r.url.split('/')[-1].split('?')[0]))
      except Exception: pass
    pg.on('response',lambda r: asyncio.ensure_future(got(r)))
    await pg.route('**/fonts.g*/**',lambda r:r.abort()); await pg.goto('http://127.0.0.1:8765/?time=10',timeout=120000)
    await pg.wait_for_function('window.__iiscRideReady||window.__loadError',timeout=240000,polling=500); await pg.wait_for_timeout(4000)
    print(sum(x[0] for x in big),'KB',sorted(big,reverse=True)[:14])
    print(await pg.evaluate('''()=>{const G=__iiscRide,C=G.world.colliders,cy=G.cycle;const inside=(x,z,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,zi]=poly[i],[xj,zj]=poly[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c};
      let bad=0,runs=0,nan=0,trapped=[],jump=0;const spots=[[115.5,-64],[116,-52],[100,-45],[135,-45],[108,-36],[95,-55],[138,-53],[147,-55],[85,-66],[72,-40],[50,-14],[-120,-80],[60,-100],[20,20]];
      for(const [x,z] of spots)for(let a=0;a<24;a++){cy.reset(x,z,a*Math.PI/12);runs++;let px=x,pz=z,far=0;for(let i=0;i<420;i++){const inp={throttle:1,steer:i>150?Math.sin(i*0.05+a):0,brake:false,hop:false,stick:null};cy.update(1/60,inp,C,Math.PI);const X=cy.pos.x,Z=cy.pos.y;if(!isFinite(X+Z)){nan++;break}if(Math.hypot(X-px,Z-pz)>1.2)jump++;px=X;pz=Z;far=Math.max(far,Math.hypot(X-x,Z-z))}
        if(C.polys.some(q=>px>q.minX&&px<q.maxX&&pz>q.minZ&&pz<q.maxZ&&inside(px,pz,q.poly)))bad++;if(far<1.5)trapped.push([x,z,a])}
      cy.reset(115.5,-64,0);return JSON.stringify({runs,inside:bad,nan,jump,trapped:trapped.slice(0,12),nt:trapped.length})}'''))
    await b.close()
asyncio.run(main())
