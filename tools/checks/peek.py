"""peek.py OUT "HOUR key :: view ;; view" "HOUR key :: view" ...      pictures of designed buildings WITHOUT a browser, on one sheet OUT.jpg

Easy on the laptop: one processor core at the lowest priority, a second or two per picture. Good for shapes, colours, stone, boards and clashes.
It leaves out grass, parked cycles and people, and shows trees as pale ghosts. The last look before publishing still needs the real game.

A view is  "name | s,y,o | s,y,o | angle"       where the camera stands, what it looks at, and its angle of view (default 55)
     or    "name | wN | s,y,o | s,y,o | angle"  the same on wall number N instead of the front wall
     or    "map name | x,y,z | x,y,z | angle"   spots on the map instead of on a wall (the name starts with "map")
     or    "real | file.jpg | x0,y0,x1,y1"      a piece of a real photo from the folder PEEK_REAL, to hold next to the game
s = along the wall from its middle (to the right as you face it), y = up, o = out of the wall. 1 unit = 2 m, eyes are at y 0.95.
Example:  peek.py out "11 Faculty Club :: road | -4.5,0.95,7 | 1,1.1,0 | 64 ;; air | 0,26,16 | 0,0,-8 | 54"
peek.py --all   builds every design once without drawing it: errors and the heaviest ones
PEEK_ROOT: another copy of the game to draw. PEEK_TREES=0: no trees. PEEK_FINE=2: sharper and slower (1.5 if not given)."""
import ctypes, glob, json, os, re, subprocess, sys, tempfile, time
from PIL import Image, ImageDraw, ImageFont

here = os.path.dirname(os.path.abspath(__file__))
root = os.environ.get('PEEK_ROOT') or os.path.dirname(os.path.dirname(here))
real = os.environ.get('PEEK_REAL', '')
W, H = 900, 560


def node():
    """the small program that runs JavaScript; it came along with playwright"""
    import playwright
    return os.path.join(os.path.dirname(playwright.__file__), 'driver', 'node.exe' if os.name == 'nt' else 'node')


def one_at_a_time():
    """only one of these draws at any moment, however many are started (Windows lets go of the lock by itself when a program ends)"""
    if os.name != 'nt':
        return None
    import msvcrt
    f = open(os.path.join(tempfile.gettempdir(), 'peek.lock'), 'a+b')
    while True:
        try:
            f.seek(0)
            msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
            return f
        except OSError:
            time.sleep(0.4)


def nums(s):
    return [float(x) for x in s.split(',')]


def main():
    out, asks = sys.argv[1], sys.argv[2:]
    stamp = re.search(r'\?v=(\d+)', open(os.path.join(root, 'src', 'main.js'), encoding='utf-8').read()).group(1)
    tmp, jobs, tiles, n = tempfile.mkdtemp(prefix='peek'), [], [], 0
    if out == '--all':                            # build every design once without drawing it
        spec = os.path.join(tmp, 'job.json')
        json.dump({'root': root, 'stamp': stamp, 'all': True}, open(spec, 'w'))
        r = subprocess.run([node(), '--no-warnings', os.path.join(here, 'peek.mjs'), spec], capture_output=True, text=True, encoding='utf-8', creationflags=0x40 if os.name == 'nt' else 0)
        print(r.stdout.strip(), r.stderr.strip()[-1500:])
        return r.returncode
    for a in asks:
        head, _, rest = a.partition('::')
        hour, _, key = head.strip().partition(' ')
        job = {'hour': float(hour), 'key': key.strip(), 'views': []}
        for v in rest.split(';;'):
            p = [x.strip() for x in v.split('|')]
            if p[0] == 'real':
                tiles.append(('real', p[1], nums(p[2]) if len(p) > 2 else None))
                continue
            name, wall = p[0], None
            if re.fullmatch(r'w\d+', p[1]):
                wall, p = int(p[1][1:]), [p[0]] + p[2:]
            n += 1
            job['views'].append({'p': nums(p[1]), 't': nums(p[2]), 'f': float(p[3]) if len(p) > 3 else 55, 'wall': wall,
                                 'map': name.startswith('map'), 'out': os.path.join(tmp, f'{n}.raw')})
            tiles.append(('view', f'{key.strip()}: {name}', job['views'][-1]['out']))
        jobs.append(job)
    spec = os.path.join(tmp, 'job.json')
    json.dump({'root': root, 'stamp': stamp, 'jobs': jobs, 'fine': float(os.environ.get('PEEK_FINE', '1.5')), 'trees': os.environ.get('PEEK_TREES') != '0'}, open(spec, 'w'))
    turn = one_at_a_time()
    t = time.time()
    low = 0x40 if os.name == 'nt' else 0          # the lowest priority: everything else on the laptop goes first
    r = subprocess.run([node(), '--single-threaded-gc', '--no-warnings', os.path.join(here, 'peek.mjs'), spec], capture_output=True, text=True, encoding='utf-8', creationflags=low)
    print(r.stdout.strip())
    if r.returncode:
        print('IT FAILED:', r.stderr.strip()[-1800:])
        return 1
    if turn:
        turn.close()
    w, h = map(int, re.search(r'size (\d+) (\d+)', r.stdout).groups())
    font, ims = ImageFont.load_default(17), []
    for kind, name, x in tiles:
        if kind == 'real':
            im = Image.open(os.path.join(real, name)).convert('RGB')
            if x:
                im = im.crop(tuple(int(q) for q in x))
            k = min(W / im.width, H / im.height)
            im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
            bg = Image.new('RGB', (W, H), 'white')
            bg.paste(im, ((W - im.width) // 2, 0))
            im, name = bg, 'REAL ' + name[:60]
        else:
            if not os.path.exists(x):
                continue
            im = Image.frombytes('RGB', (w, h), open(x, 'rb').read()).resize((W, H), Image.LANCZOS)
        g = ImageDraw.Draw(im)
        g.rectangle([0, 0, g.textlength(name, font=font) + 10, 23], fill=(0, 0, 0))
        g.text((5, 2), name, fill=(255, 255, 0), font=font)
        ims.append(im)
    for f in glob.glob(os.path.join(tmp, '*')):
        os.remove(f)
    os.rmdir(tmp)
    if not ims:
        return 1
    c = 1 if len(ims) == 1 else 2
    s = Image.new('RGB', (W * c, H * ((len(ims) + c - 1) // c)), 'white')
    for i, im in enumerate(ims):
        s.paste(im, ((i % c) * W, (i // c) * H))
    s.save(out + '.jpg', quality=90)
    print(f'picture: {out}.jpg {s.size}, {time.time() - t:.0f} s')
    return 0


if __name__ == '__main__':
    sys.exit(main())
