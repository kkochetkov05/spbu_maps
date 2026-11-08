"""Подготовка геометрии из векторных стен PDF; нужен PyMuPDF + Shapely, вне runtime приложения."""
from pathlib import Path
import re, json, hashlib
import fitz
from shapely.geometry import Polygon, Point, box
from shapely.ops import unary_union, nearest_points

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'map-sources/chemistry-peterhof/Karta_Instituta_khimii.pdf'
record = next(r for r in json.loads((ROOT / 'map-sources/intake-2026-11-05.json').read_text()) if r['path'].startswith('chemistry-peterhof/'))
assert hashlib.sha256(SOURCE.read_bytes()).hexdigest() == record['sha256']

def rings(drawing):
    result, current = [], []
    for item in drawing['items']:
        assert item[0] in ('l', 'c')
        a, b = item[1], item[-1]
        if item[0] == 'c':
            v = b-a
            assert max(abs(v.x*(q.y-a.y)-v.y*(q.x-a.x))/abs(v) if abs(v) else abs(q-a) for q in item[2:4]) < 0.015
        if current and a != current[-1]:
            result.append(current)
            current = []
        if not current: current = [a]
        current.append(b)
    if current: result.append(current)
    return [Polygon([(p.x, p.y) for p in r]) for r in result if len(r) > 3]

def points(poly):
    poly = poly.simplify(1e-8, preserve_topology=True)
    assert poly.is_valid and not poly.interiors
    def axis(v):
        q = round(v*4)/4
        return q if abs(q-v) < 0.0005 else round(v,3)
    clean = Polygon([(axis(x),axis(y)) for x,y in poly.exterior.coords]).buffer(0).simplify(1e-8)
    return [[x,y] for x,y in list(clean.exterior.coords)[:-1]]

floors, review = [], []
for n, page in enumerate(fitz.open(SOURCE), 1):
    drawings = page.get_drawings()
    main = max(drawings, key=lambda d: len(d['items']))
    walls = unary_union([p.buffer(0) for p in rings(main)])
    pieces = list(getattr(walls, 'geoms', [walls]))
    holes = [Polygon(h) for p in pieces for h in p.interiors if Polygon(h).area > 15]
    footprint = unary_union([Polygon(p.exterior) for p in pieces if p.area > 5])
    # Внутренние кольца вложенных стен уже покрыты внешним контуром здания.
    outer = [p for p in getattr(footprint, 'geoms', [footprint]) if p.area > 50]
    assert len(outer) == 1, (n, 'Нужно отдельно разобрать разнесённые крылья')
    outline = Polygon(points(outer[0].buffer(-0.5, join_style=2).simplify(0.015, preserve_topology=True)))
    words = page.get_text('words')
    assigned = [[] for _ in holes]
    for word in words:
        pt = Point((word[0]+word[2])/2, (word[1]+word[3])/2)
        candidates = [i for i, h in enumerate(holes) if h.covers(pt)]
        if candidates: assigned[min(candidates, key=lambda i: holes[i].area)].append(word)
    rooms, areas, places = [], [], []
    for i, (hole, words) in enumerate(zip(holes, assigned)):
        # Вложенный контур — холл вокруг сада/библиотеки, не отдельная комната.
        if any(hole.contains(other) for other in holes if other is not hole): continue
        geometry = Polygon(points(hole.buffer(0.5, join_style=2))).intersection(outline)
        assert geometry.geom_type == 'Polygon'
        # Общий фасад берётся из одного контура, а не двух близких PDF-обводок.
        facade = list(outline.exterior.coords)
        def shared(p):
            for q in facade:
                if Point(p).distance(Point(q)) < 0.002: return q
            if Point(p).distance(outline.boundary) < 0.002:
                return tuple(nearest_points(Point(p),outline.boundary)[1].coords)[0]
            return p
        geometry = Polygon([shared(p) for p in geometry.exterior.coords]).buffer(0)
        text = ' '.join(w[4] for w in words)
        tokens = re.findall(r'(?<!\w)\d+(?:[/-]\s*\d+)*(?:-)?(?!\w)', text)
        # Текстовый слой разбивает диапазоны переносом строки.
        tokens = re.findall(r'\d+(?:[/-]\d+)*', re.sub(r'-\s+', '-', ' '.join(tokens)))
        center = geometry.representative_point()
        if tokens:
            number = '/'.join(tokens)
            x0,y0,x1,y1 = geometry.bounds
            entry = dict(key=f'r{i:03}', number=number, geometry=[[x,y] for x,y in list(geometry.exterior.coords)[:-1]], aliases=tokens,
                         labelPoint=[center.x, center.y])
            if y1-y0 > (x1-x0)*1.6: entry['labelRotation'] = -90
            rooms.append(entry)
        elif 'Столовая' in text or text == 'Библиотека' or text.startswith('Раздевалка') or text == 'Зимний сад' or text.startswith('Спортивный') or text == 'wc':
            places.append(dict(key=f'p{i:03}', name='Туалет' if text == 'wc' else text, kind='toilet' if text == 'wc' else 'facility', geometry=[[x,y] for x,y in list(geometry.exterior.coords)[:-1]], labelPoint=[center.x,center.y]))
            dressing_labels = {'Раздевалка (ж.)': [506,382], 'Раздевалка (м.)': [585.5,382]}
            if text in dressing_labels:
                # Подпись вдоль узкой части, а не в нижнем выступе Г-образного контура.
                places[-1].update(labelRotation=-90,labelPoint=dressing_labels[text])
        else:
            # Большие холлы/коридоры остаются свободны; оси задаются отдельно вручную.
            if hole.area > 3000 and not ((n in (1,2) and 560 < hole.bounds[0] < 580) or (n==2 and hole.bounds[1]<120) or 'Колодец' in text): continue
            areas.append(dict(key=f'a{i:03}',kind='unknown',geometry=[[x,y] for x,y in list(geometry.exterior.coords)[:-1]]))
    if n == 2:
        # Зал — отдельное назначение; вход через раздевалки пока не обследован.
        sports = Polygon([(491.5,264.5),(600,264.5),(600,343.5),(592,343.5),(592,411),(587.5,411),(587.5,426),(566.5,426),(566.5,418),(525.5,418),(525.5,426),(505,426),(505,411),(499,411),(499,343.5),(491.5,343.5)])
        existing = unary_union([Polygon(a['geometry']) for a in rooms+areas+places])
        for key, blocked in [('sports',sports)]:
            free = blocked.intersection(outline).difference(existing)
            for j,g in enumerate(getattr(free,'geoms',[free])):
                if g.area > 10:
                    assert not g.interiors, (key,'Вложенный контур требует отдельного разбора')
                    places.append(dict(key=f'blocked-{key}-{j}',name='Спортивный зал',geometry=[[x,y]for x,y in list(g.exterior.coords)[:-1]],labelPoint=[545.75,300]))
    # Уточнения автора 06.11.2026: двор, коридор «колодец», все полосатые площадки — лестницы.
    courtyard = []
    if n <= 2:
        yard = next(a for a in areas if a['key'] == ('a046' if n == 1 else 'a050'))
        courtyard = yard['geometry']; areas.remove(yard)
        well = next(a for a in areas if a['key'] == ('a048' if n == 1 else 'a099'))
        well.update(kind='hall',walkable=True)
    for d in drawings:
        if d['fill'] and max(d['fill']) < 0.2 and len(d['items']) in (46,66,86):
            r=d['rect']; center=Point((r.x0+r.x1)/2,(r.y0+r.y1)/2)
            # Отдельные glyph-path текста имеют те же длины; требуем служебный контур.
            for area in areas:
                if Polygon(area['geometry']).covers(center): area['kind']='stairs'
    for room in rooms:
        g=Polygon(room['geometry']); x0,y0,x1,y1=g.bounds
        rotated=room.get('labelRotation') == -90
        def label_size(p):
            low,high=0,6
            for _ in range(12):
                size=(low+high)/2
                hw=(size if rotated else size*len(room['number'])*0.65)/2+1
                hh=(size*len(room['number'])*0.65 if rotated else size)/2+1
                if g.covers(box(p.x-hw,p.y-hh,p.x+hw,p.y+hh)): low=size
                else: high=size
            return low
        middle=Point((x0+x1)/2,(y0+y1)/2)
        candidates=[Point(*room['labelPoint']),middle,g.centroid]+[Point(x0+(x1-x0)*i/10,y0+(y1-y0)*j/10) for i in range(1,10) for j in range(1,10)]
        center=max(candidates,key=lambda p:(round(label_size(p),3),-p.distance(middle)))
        room['labelPoint']=[center.x,center.y]
    shapes = rooms + areas + places
    for i, a in enumerate(shapes):
        p = Polygon(a['geometry']); assert p.is_valid and p.area>0
        for b in shapes[i+1:]:
            assert p.intersection(Polygon(b['geometry'])).area < 1e-7, (n,a,b,p.intersection(Polygon(b['geometry'])).area)
    floor = dict(n=n,outline=points(outline),courtyard=courtyard,rooms=rooms,areas=areas,places=places)
    floors.append(floor)
    review.append(dict(floor=n,rooms=[dict(key=r['key'],number=r['number'],bounds=list(Polygon(r['geometry']).bounds)) for r in rooms]))
    directory = ROOT / 'assets/maps/chemistry-peterhof'; directory.mkdir(parents=True, exist_ok=True)
    page.get_pixmap(matrix=fitz.Matrix(1.5,1.5)).pil_save(directory / f'source-floor{n}.jpg',quality=85)
    print(n, len(rooms), 'groups;', len(places), 'places;', len(areas), 'areas')
(ROOT/'src/data/chemistry-geometry.ts').write_text('// Из векторных стен PDF; воспроизведение: scripts/prepare-chemistry.py.\nexport const chemistryGeometry = '+json.dumps(floors,ensure_ascii=False,separators=(',',':'))+' as const;\n')
review_dir = ROOT / 'dist/review/chemistry-peterhof';review_dir.mkdir(parents=True,exist_ok=True)
(review_dir/'catalog.json').write_text(json.dumps(review,ensure_ascii=False,indent=2)+'\n')
