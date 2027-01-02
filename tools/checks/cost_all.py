"""cost_all.py OUT [--portrait|--desktop] [--time H] : cost.py at the eight usual places"""
import concurrent.futures, os, subprocess, sys
PLACES = ['start=G.cycle.reset(115.5,-64,0)', 'opb=G.cycle.reset(72,-41,1.57)', 'mbfront=G.cycle.reset(116,-20,3.14)', 'library=G.cycle.reset(60,-110,3.14)',
          'labs1=G.cycle.reset(178,-135,0.6)', 'labs2=G.cycle.reset(262,-60,3.1)', 'maths=G.cycle.reset(232,-132,1.2)', 'aero=G.cycle.reset(225,-215,2.2)']
# two browsers at the same time, four places each: out_1.png and out_2.png
out, rest = sys.argv[1], sys.argv[2:]
def half(i): subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cost.py'), f'{out}_{i + 1}', *rest, *PLACES[i * 4:i * 4 + 4]], check=True)
with concurrent.futures.ThreadPoolExecutor(2) as ex: list(ex.map(half, range(2)))
