import os, sys, json, math
from collections import Counter, defaultdict
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageOps, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
SRC = os.path.abspath(os.path.join(SITE, '..', 'photos'))
THUMB = os.path.join(SITE, 'img', 'thumb')
LARGE = os.path.join(SITE, 'img', 'large')
DATA = os.path.join(SITE, 'data')
SHEETS = os.path.join(HERE, 'sheets')
EXCLUDE = os.path.join(HERE, 'exclude.json')
EXCLUDED = json.load(open(EXCLUDE, encoding='utf-8')) if os.path.exists(EXCLUDE) else {}

PLACES = {
 'doha': ('ドーハ', 25.26, 51.61),
 'casablanca': ('カサブランカ', 33.59, -7.62),
 'marrakech': ('マラケシュ', 31.63, -7.99),
 'tizi_ntichka': ('ティシュカ峠', 31.29, -7.38),
 'ait_benhaddou': ('アイト・ベン・ハドゥ', 31.047, -7.13),
 'ouarzazate': ('ワルザザート', 30.92, -6.90),
 'skoura': ('スコウラ', 31.06, -6.56),
 'dades': ('ダデス渓谷', 31.45, -5.98),
 'todra': ('トドラ渓谷', 31.59, -5.59),
 'tinghir': ('ティネリール', 31.51, -5.53),
 'erfoud': ('エルフード', 31.43, -4.23),
 'merzouga': ('メルズーガ/サハラ', 31.10, -4.01),
 'ziz': ('ジズ渓谷', 32.0, -4.4),
 'midelt': ('ミデルト', 32.68, -4.74),
 'azrou': ('アズルー', 33.43, -5.22),
 'ifrane': ('イフレン', 33.53, -5.11),
 'fes': ('フェズ', 34.06, -4.97),
 'narita': ('成田', 35.77, 140.39),
}
EXTRA = os.path.join(HERE, 'extra_places.json')
if os.path.exists(EXTRA):
    for k, v in json.load(open(EXTRA, encoding='utf-8')).items():
        PLACES[k] = tuple(v)

def hav(a, b, c, d):
    p = math.pi / 180
    x = math.sin((c - a) * p / 2) ** 2 + math.cos(a * p) * math.cos(c * p) * math.sin((d - b) * p / 2) ** 2
    return 12742 * math.asin(math.sqrt(x))

def dms(v, ref):
    d = float(v[0]) + float(v[1]) / 60 + float(v[2]) / 3600
    return -d if ref in ('S', 'W') else d

def process(fn):
    base = os.path.splitext(fn)[0]
    sp = os.path.join(SRC, fn)
    im = Image.open(sp)
    ex = im.getexif()
    sub = ex.get_ifd(0x8769)
    dt = sub.get(0x9003) or ex.get(0x0132)
    lat = lng = None
    try:
        g = ex.get_ifd(0x8825)
        if g.get(2) and g.get(4):
            lat = round(dms(g[2], g.get(1)), 5)
            lng = round(dms(g[4], g.get(3)), 5)
    except Exception:
        pass
    im = ImageOps.exif_transpose(im).convert('RGB')
    w, h = im.size
    for d, edge, q in ((THUMB, 640, 78), (LARGE, 1800, 80)):
        out = os.path.join(d, base + '.jpg')
        if os.path.exists(out):
            continue
        s = edge / max(w, h)
        r = im.resize((round(w * s), round(h * s)), Image.LANCZOS) if s < 1 else im
        r.save(out, 'JPEG', quality=q, progressive=True)
    return dict(id=base, dt=dt, lat=lat, lng=lng, w=w, h=h,
                live=os.path.exists(os.path.join(SRC, base + '.MP4')))

def nearest(lat, lng):
    return min(PLACES, key=lambda k: hav(lat, lng, PLACES[k][1], PLACES[k][2]))

def sheets(photos):
    os.makedirs(SHEETS, exist_ok=True)
    font = ImageFont.load_default(size=16)
    bydate = defaultdict(list)
    for p in photos:
        bydate[p['date']].append(p)
    files = []
    C, cw, ch, pad = 6, 200, 225, 4
    for date, ps in sorted(bydate.items()):
        for n, i in enumerate(range(0, len(ps), 48), 1):
            chunk = ps[i:i + 48]
            rows = (len(chunk) + C - 1) // C
            sh = Image.new('RGB', (C * cw, rows * ch), (20, 20, 20))
            dr = ImageDraw.Draw(sh)
            for j, p in enumerate(chunk):
                x, y = (j % C) * cw, (j // C) * ch
                t = Image.open(os.path.join(THUMB, p['id'] + '.jpg'))
                t.thumbnail((cw - 2 * pad, cw - 2 * pad))
                sh.paste(t, (x + pad + (cw - 2 * pad - t.width) // 2, y + pad + (cw - 2 * pad - t.height) // 2))
                dr.text((x + pad, y + cw), p['id'][4:] + ' ' + p['time'], fill=(255, 255, 255), font=font)
            f = f'sheet_{date}_{n}.jpg'
            sh.save(os.path.join(SHEETS, f), quality=85)
            files.append(f)
    return files

def main():
    for d in (THUMB, LARGE, DATA, SHEETS):
        os.makedirs(d, exist_ok=True)
    fns = sorted(f for f in os.listdir(SRC) if f.upper().endswith('.JPG') and os.path.splitext(f)[0] not in EXCLUDED)
    for d in (THUMB, LARGE):  # remove images of excluded (near-duplicate) photos
        for ex_id in EXCLUDED:
            fp = os.path.join(d, ex_id + '.jpg')
            if os.path.exists(fp):
                os.remove(fp)
    res, fails = [], []
    with ProcessPoolExecutor() as ex:
        futs = {f: ex.submit(process, f) for f in fns}
        for i, (f, fu) in enumerate(futs.items(), 1):
            try:
                res.append(fu.result())
            except Exception as e:
                fails.append((f, repr(e)))
            if i % 40 == 0 or i == len(fns):
                print(f'{i}/{len(fns)}', flush=True)
    print('FAILS', fails)
    # cluster summary
    cl = defaultdict(Counter)
    for r in res:
        if r['dt']:
            d = r['dt'][:10].replace(':', '-')
            key = (round(r['lat'] / 0.2) * 0.2, round(r['lng'] / 0.2) * 0.2) if r['lat'] is not None else None
            cl[d][key] += 1
    for d in sorted(cl):
        print(d, {(f'{k[0]:.1f},{k[1]:.1f}' if k else 'nogps'): v for k, v in cl[d].items()})
    res.sort(key=lambda r: r['id'])
    for i, r in enumerate(res):  # no EXIF: inherit time/GPS from previous id
        if not r['dt'] and i:
            r['dt'] = res[i-1]['dt']; r['lat'] = res[i-1]['lat']; r['lng'] = res[i-1]['lng']
    photos = []
    for r in res:
        dt = r['dt'] or ''
        s = dt.replace(':', '-', 2).replace(' ', 'T')
        place = nearest(r['lat'], r['lng']) if r['lat'] is not None else None
        photos.append(dict(id=r['id'], date=s[:10], time=s[11:16], ts=s, lat=r['lat'], lng=r['lng'],
                           w=r['w'], h=r['h'], live=r['live'], place=place))
    photos.sort(key=lambda p: (p['ts'], p['id']))
    # inherit place for no-GPS photos from previous photo
    last = None
    for p in photos:
        if p['place'] is None:
            p['place'] = last
        else:
            last = p['place']
    used = {p['place'] for p in photos if p['place']}
    with open(os.path.join(DATA, 'photos.js'), 'w', encoding='utf-8') as f:
        f.write('window.PHOTOS=[\n' + ',\n'.join(json.dumps(p, ensure_ascii=False, separators=(',', ':')) for p in photos) + '\n];\n')
        pl = {k: dict(name=PLACES[k][0], lat=PLACES[k][1], lng=PLACES[k][2]) for k in PLACES if k in used}
        f.write('window.PLACES=' + json.dumps(pl, ensure_ascii=False, separators=(',', ':')) + ';\n')
    sf = sheets(photos)
    pd = defaultdict(Counter)
    for p in photos:
        pd[p['date']][p['place']] += 1
    for d in sorted(pd):
        print(d, sum(pd[d].values()), dict(pd[d]))
    print('live', sum(p['live'] for p in photos), 'nogps', sum(p['lat'] is None for p in photos))
    print('sheets', sf)

if __name__ == '__main__':
    main()
