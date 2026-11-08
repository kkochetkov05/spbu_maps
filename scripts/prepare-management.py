"""Извлечь полный bitmap и подготовить опорные фасады; PyMuPDF, Pillow, Shapely вне runtime."""
from pathlib import Path
import fitz, math, json, hashlib
from PIL import Image
from shapely.geometry import Polygon,box
from shapely.ops import unary_union
root=Path(__file__).resolve().parent.parent
source=root/'map-sources/management-mikhailovka/Exkursia_DOD_01_11.pdf'
record=next(r for r in json.loads((root/'map-sources/intake-2026-11-05.json').read_text()) if r['path'].startswith('management-mikhailovka/'))
assert hashlib.sha256(source.read_bytes()).hexdigest()==record['sha256']
result=[]
for n,p in enumerate(fitz.open(source),1):
 if n==3:break
 im=max(p.get_images(),key=lambda i:i[2]*i[3]);pix=fitz.Pixmap(p.parent,im[0]);img=Image.frombytes('RGB',(pix.width,pix.height),pix.samples).resize((1050,1101))
 dest=root/'assets/maps/management-mikhailovka';dest.mkdir(exist_ok=True)
 img.save(dest/f'source-floor{n}.jpg',quality=90)
 parts=[box(71,422,985,598),box(302,598,755,693),box(302,693,374,1045),box(374,943,489,1045),box(683,693,755,1045),box(568,943,683,1045),box(302,305,755,379),box(410,379,647,422)]
 if n==1:
  parts.extend([box(410,214,647,305),Polygon([(528+231*math.cos(i*math.pi/48),145+91*math.sin(i*math.pi/48))for i in range(96)])])
 else:parts.append(box(302,305,755,422))
 outline=unary_union(parts)
 assert outline.geom_type=='Polygon' and outline.is_valid and not outline.interiors
 result.append([[x,y]for x,y in list(outline.exterior.coords)[:-1]])
(root/'src/data/management-outlines.ts').write_text('// Фасады: scripts/prepare-management.py, координаты подготовленного bitmap 1050×1101.\nexport const managementOutlines='+json.dumps(result,separators=(',',':'))+' as const;\n')
print('2 полных bitmap; 2 фасада; хеш источника проверен')

outer=[(528+231*math.cos(i*math.pi/48),145+91*math.sin(i*math.pi/48)) for i in range(96)]
inner=[(528+179*math.cos(i*math.pi/48),145+70*math.sin(i*math.pi/48)) for i in range(96)]
def sector(a,b):return [list(outer[i%96])for i in range(a,b+1)]+[list(inner[i%96])for i in range(b,a-1,-1)]
annex=[]
for nums,xs,t,b in [(['1305','1306','1307'],[373,404,435,466],99,129),(['1308','1309','1310'],[595,626,658,690],99,129),(['1304','1303','1302'],[373,404,435,466],160,191),(['1313','1312','1311'],[595,626,658,690],160,191)]:
 for i,num in enumerate(nums):
  g=box(xs[i],t,xs[i+1],b).intersection(Polygon(inner));assert g.is_valid
  annex.append(dict(key='annex-r'+num,number=num,geometry=[list(p)for p in list(g.exterior.coords)[:-1]]))
annex.extend([dict(key='annex-r010',number='010',geometry=sector(48,53)),dict(key='annex-r009',number='009',geometry=sector(43,48)),dict(key='annex-r1301',number='1301',name='Конференц-зал',geometry=[[528+52*math.cos(i*math.pi/24),145+52*math.sin(i*math.pi/24)]for i in range(48)])])
with (root/'src/data/management-outlines.ts').open('a') as f:f.write('export const managementAnnex='+json.dumps(dict(rooms=annex,library=sector(53,139)),ensure_ascii=False,separators=(',',':'))+' as const;\n')

voids=[]
for left,right in [(444,512),(545,614)]:
 g=box(left,214,right,305).difference(Polygon(outer));assert g.geom_type=='Polygon'
 voids.append([list(p)for p in list(g.exterior.coords)[:-1]])
with (root/'src/data/management-outlines.ts').open('a') as f:f.write('export const managementNorthVoids='+json.dumps(voids,separators=(',',':'))+' as const;\n')
