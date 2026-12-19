#!/usr/bin/env python3
"""Rebuild placement from reviewed PL-02/PL-04 anchors, preserving asset identities/specs.
PDF coordinates are manually reviewed vector-page points, not surveyed coordinates.
Run from any directory; no access to the original private PDFs is required.
"""
import json
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'public/data'
def read(name): return json.loads((DATA / f'{name}.json').read_text())
def write(name,value): (DATA / f'{name}.json').write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n')
def rect(id,name,x,z,width,depth): return dict(id=id,name=name,x=x,z=z,width=width,depth=depth)
rooms=[rect('production','SMT / DIP 生产大厅',0,0,44.3,8.05),rect('assembly','装配包装',-7.8,0,5.6,7.7),rect('material','电子物料库',-7.8,7.7,5.6,5.65),rect('aging','老化室',-7.8,13.35,5.6,7),rect('water','防水实验室',-7.8,20.35,5.6,3.025),rect('laboratory','实验室',-7.8,23.375,7.8,14.175),rect('power','配电房',-7.8,37.55,7.8,1.5),rect('fixture','治具存放室',36.85,8.05,7.45,7.7),rect('changing','更衣 / 风淋',39.75,-7.7,4.55,7.7)]
floors=[rooms[0],rect('west-wing','实验室及辅助房间',-7.8,0,7.8,39.05),rect('south-circulation','南侧通道',-7.8,-7.7,52.1,7.7),rooms[7]]
walls=[]
def wall(id,a,b,material='panel',height=3.2):
 if a!=b:walls.append(dict(id=id,from_=a,to=b,height=height,material=material))
def horizontal(id,z,a,b,doors=(),material='panel'):
 cursor=a
 for l,r in sorted(doors): wall(id+str(cursor),[cursor,z],[l,z],material);cursor=r
 wall(id+str(cursor),[cursor,z],[b,z],material)
def vertical(id,x,a,b,doors=(),material='panel'):
 cursor=a
 for l,r in sorted(doors): wall(id+str(cursor),[x,cursor],[x,l],material);cursor=r
 wall(id+str(cursor),[x,cursor],[x,b],material)
# Renovation perimeter follows the L-shaped footprint, leaving the hatched central area out.
vertical('west-exterior',-7.8,-7.7,39.05,[(30.5,32.1)],'exterior')
horizontal('south-exterior',-7.7,-7.8,44.3,[(12,14),(32,34)],'exterior')
vertical('east-exterior',44.3,-7.7,15.75,material='exterior')
horizontal('fixture-north',15.75,36.85,44.3,material='glass')
vertical('fixture-west',36.85,8.05,15.75,material='glass')
horizontal('production-north',8.05,0,36.85,material='glass')
vertical('west-inner',0,8.05,39.05,material='glass')
horizontal('west-north',39.05,-7.8,0,material='exterior')
# Doors are open gaps in segmented walls, so they remain traversable.
horizontal('production-south',0,0,44.3,[(11.3,12.9),(39.9,41.5)],'glass')
horizontal('fixture-entry',8.05,36.85,44.3,[(42.2,43.8)])
vertical('corridor',-2.2,0,23.375,[(.5,1.7),(11.3,12.5),(18.3,19.5),(21.1,22.3)])
for z in [7.7,13.35,20.35]:horizontal('west-partition',z,-7.8,-2.2)
horizontal('lab-entry',23.375,-7.8,0,[(-2, -.4)])
horizontal('power-partition',37.55,-7.8,0,[(-7.1,-5.9)])
vertical('changing-west',39.75,-7.7,0,[(-3.2,-1.8)])
horizontal('changing-entry',0,39.75,44.3,[(39.9,41.5),(42.3,43.5)])
for w in walls:w['from']=w.pop('from_')
# PL-02 page 5: production interior left/bottom=(327,609), right/top=(960,494).
def pdf_point(px,py):return [round((px-327)*44.3/633,3),0,round((609-py)*8.05/115,3)]
planned=[]
# Machine envelope centres reviewed against the PL-02 text/vector outlines. SPI is
# a narrow perpendicular rectangle in the drawing, not the larger inventory envelope.
station_specs=[('上板机',895,[1.37,1.3,.7],'dimension-label'),('锡膏印刷机',876,[1.14,1.5,1.36],'dimension-label'),('锡膏检测SPI',863,[.28,1.5,1.65],'outline-estimate'),('筛选机',853,[.85,1.3,.7],'outline-estimate'),('贴片机',836,[1.254,1.445,1.44],'dimension-label'),('贴片机',818,[1.254,1.445,1.44],'dimension-label'),('回流焊',769,[4.65,1.6,1.52],'dimension-label'),('收板机',721,[1.5,1.3,.7],'outline-estimate'),('离线AOI',703,[.868,1.3,1.033],'dimension-label')]
for line,py in [(1,529),(2,576.6)]:
 for n,(name,px,size,basis) in enumerate(station_specs):
  planned.append(dict(id=f'PL02-SMT{line}-{n+1:02}',name=name,lineId=f'SMT-{line}',position=pdf_point(px,py),sizeM=size,sizeEvidence=basis,sourcePage=5,status='drawing-planned',assetId=None))
layout=dict(version=1,source={'construction':'小洲云艺术创意园2层（施工图0528）.pdf','constructionPages':[5,6,7,8],'laboratory':'小洲云艺术创意园2层--实验室526-3.pdf','laboratoryPage':1,'status':'drawing-calibrated-not-as-built'},calibration={'origin':'PL-02 生产厅左下净边界；+X 图纸向右，+Z 图纸向上；实际北向待核实','pdfAnchor':{'left':327,'right':960,'bottom':609,'top':494},'metersPerPdfPoint':[44.3/633,8.05/115],'dimensionSource':'PL-04 第7页：生产厅内净宽44300mm、内净深8050mm','precision':'图纸手工选点；非现场测量','labDetailNote':'526-3 右侧电压稳定性图为独立详图，不作为厂房内坐标定位'},bounds={'min':{'x':-7.8,'y':0,'z':-7.7},'max':{'x':44.3,'y':4.2,'z':39.05}},floorRects=floors,rooms=rooms,walls=walls,columns=[[-7.5,z] for z in [0,7.7,15.5,23.375,31.15,38.75]]+[[x,z] for x in [0.2,9,15.9,22.3,29.5,36.85,44] for z in [0,8.05]]+[[x,-7.4] for x in [0,9,15.9,22.3,29.5,36.85,44]],plannedStations=planned)
# Existing assets remain distinct from drawing-planned stations: matching by equipment type
# establishes a representative placement only, not an installed serial-number association.
equipment=read('equipment')
# Official instrument envelopes, expressed as renderer width/height/depth.
for e in equipment:
 if e['id']=='SZ-INSP-061':e['sizeM']=[.354,.112,.394]
 if e['id']=='SZ-INSP-053':e['sizeM']=[.3616,.1788,.128]
placements={1:(39.75,5.6),2:(38.422,5.6),3:(40.7,5.6),4:(35.652,5.6),5:(34.392,5.6),6:(33.515,5.6),7:(30.934,5.6),8:(28.3,5.6),9:(26.314,5.6),10:(7.1,5.6),11:(16.8,5.6),12:(12.6,5.6),13:(9.7,5.6),14:(19.6,5.6),15:(4.2,5.6),16:(-6.3,2),17:(16,2.4),18:(-3.6,2),19:(37.512,4.05),20:(36.84,5.6),21:(27.574,5.6),22:(8.1,5.6),23:(3.4,2.4),24:(7.0,2.4),25:(37.5,10),26:(39.0,10),27:(40.5,10),28:(9.5,2.4),29:(42.0,10),30:(37.5,12.5),31:(12,2.4),32:(39,14),33:(40.5,14),34:(42.5,12.5),35:(40.8,-5.5),36:(21.8,2.4),37:(24,2.4),38:(-6.3,5.4),39:(19.3,2.4),40:(-3.6,5.4),41:(8.3,2.4),42:(-5,.6)}
# Mapping matches PL-02 functional positions, with source/asset association uncertainty explicit.
matched={1,2,4,5,7,9,11,12,13,15,16,17,18,20,21,22,23,25,38,39,40,42}
for e in equipment:
 n=int(e['id'].split('-')[-1])
 if n in placements:
  x,z=placements[n];e['position']=[x,0,z];e['rotationY']=90 if n in {16,18,38,40} else 0
  e['positionEvidence']={'status':'drawing-type-match' if n in matched else 'inferred','source':'施工图0528 / PL-02 / 第5页','note':'设备类别对应图示工位；台账资产与现场工位绑定待核实' if n in matched else '图纸未能逐台定位，放于相关功能区的演示位置，待核实'}
  if n==19:e['factoryPlacement']='pending';e['positionEvidence']['note']='图纸SPI轮廓与台账尺寸不一致，原侧方推定位置占用双线通道。暂停厂内落位；保留台账及单机模型，工位与机型待核实。'
  if n in {16,18,38,40,42}:e['zoneId']='Z8-ASM'
  elif z>8.05:e['zoneId']='Z9-FIX'
  elif n==35:e['zoneId']='Z9-CHANGE'
  elif n in {11,12,13,14,15,22}:e['zoneId']='Z6-DIP' if n in {11,15} else 'Z7-WAVE'
  elif n in {17,23,24,28,31,36,37,39,41}:e['zoneId']='Z8-COAT'
# Laboratory instruments follow the 526-3 U-shaped bench arrangement. Coordinates are
# intentionally labelled inferred: instruments absent from/ambiguous on the drawing aren't invented.
instruments=[e for e in equipment if e['category']=='inspection']
bench_ids=[43,44,45,46,47,54,58,59,60,62,69,70,71,72,73,74,75]
bench_positions=[(-6.8+i*.8,36.8) for i in range(7)]+[(-.65,35.2-i*.8) for i in range(10)]
emc_ids=[48,49,50,55,56,57,63,64,65,68]
emc_positions=[(-6.85,24.3+i*1.15) for i in range(10)]
for e in instruments:
 n=int(e['id'].split('-')[-1]);e['rotationY']=0
 if n in bench_ids:x,z=bench_positions[bench_ids.index(n)];zone='LAB-BENCH';y=.95
 elif n in emc_ids:x,z=emc_positions[emc_ids.index(n)];zone='LAB-EMC';y=0 if e['sizeM'][1]>.7 else .95
 elif n in [52,53,61,67]:x,z=-2.7,24.5+[52,53,61,67].index(n)*1.25;zone='LAB-COM';y=.95 if e['sizeM'][1]<.7 else 0
 elif n in [51,66]:x,z=-6,15+[51,66].index(n)*2.5;zone='LAB-AGING';y=0
 else:x,z=-5.9,21.8;zone='LAB-WATER';y=0
 e['rotationY']=270 if n in emc_ids or n in [51,66,76] else 90 if n in bench_ids and bench_ids.index(n)>=7 else 0
 e['position']=[round(x,3),y,round(z,3)];e['zoneId']=zone
 e['positionEvidence']={'status':'inferred','source':'实验室526-3 第1页 / 施工图0528 PL-02','note':'依据功能房间与沿墙台面关系安置；仪器逐台精确位置及现场对应待核实'}
for e in equipment:e['position'][1]=.21
zones=read('zones')
zone_rects={'Z1-LOAD':(39.15,4.5,2.3,2.2),'Z2-PRINT':(36.2,3.1,2.9,3.6),'Z3-PLACE':(33.75,4.5,2.55,2.2),'Z4-REFLOW':(28.55,4.5,4.75,2.2),'Z5-AOI':(25.5,4.5,3,2.2),'Z6-DIP':(1.2,4.4,5,2.6),'Z7-WAVE':(6.5,4.4,14.3,2.6),'Z8-ASM':(-7.8,0,5.6,7.7),'LAB-EMC':(-7.8,23.375,2,14.175),'LAB-COM':(-3.5,23.375,3.5,6),'LAB-BENCH':(-5.8,29.375,5.8,8.175),'LAB-AGING':(-7.8,13.35,5.6,7),'LAB-WATER':(-7.8,20.35,5.6,3.025),'Z9-MAT':(-7.8,7.7,5.6,5.65),'Z9-FIX':(36.85,8.05,7.45,7.7),'Z9-POWER':(-7.8,37.55,7.8,1.5)}
for id,name,category,color in [('Z8-COAT','涂覆 / 烧录 / 检测区','production','#6a998b'),('Z9-CHANGE','更衣 / 风淋区','support','#a0a3b4')]:
 zones.append(dict(id=id,name=name,category=category,color=color,order=len(zones)+1,sopId=None,description='依据PL-02功能区域')) if not any(z['id']==id for z in zones) else None
zone_rects.update({'Z8-COAT':(0,0,24.5,4.1),'Z9-CHANGE':(39.75,-7.7,4.55,7.7)})
for z in zones:
 x,pz,w,d=zone_rects[z['id']];z['boundary']=[[x,0,pz],[x+w,0,pz],[x+w,0,pz+d],[x,0,pz+d]];z['cameraPreset']={'position':[x+w/2+3,6,pz-5],'target':[x+w/2,1,pz+d/2]}
config=read('scene-config');config['bounds']=layout['bounds'];config['units']['zAxis']='page-up';config['origin']['description']=layout['calibration']['origin'];config['camera']['default']={'position':{'x':25,'y':12,'z':-15},'target':{'x':22,'y':0.8,'z':4},'fov':47};config['camera']['maxDistance']=110
for station in planned:
 if station['lineId']=='SMT-1':
  station['representativeAssetId']={1:'SZ-PROD-001',2:'SZ-PROD-002',4:'SZ-PROD-020',5:'SZ-PROD-004',6:'SZ-PROD-005',7:'SZ-PROD-007',8:'SZ-PROD-021',9:'SZ-PROD-009'}.get(int(station['id'].split('-')[-1]))
# Convert reviewed page-up measurements to a right-handed, Y-up scene.
# Copy rectangles because floorRects and rooms can share objects in this generator.
for key in ('rooms', 'floorRects'):
 layout[key] = [dict(r, z=round(-r['z']-r['depth'], 6)) for r in layout[key]]
for wall in layout['walls']:
 for key in ('from', 'to'): wall[key] = [wall[key][0], -wall[key][1]]
layout['columns'] = [[x, -z] for x, z in layout['columns']]
for station in layout['plannedStations']: station['position'][2] *= -1
bounds = layout['bounds']
bounds['min']['z'], bounds['max']['z'] = -bounds['max']['z'], -bounds['min']['z']
layout['calibration']['origin'] = 'PL-02 生产厅左下净边界；+X 图纸向右，-Z 图纸向上，+Y 高度；实际北向待核实'
for e in equipment:
 e['position'][2] *= -1
 e['rotationY'] = (180 - e['rotationY']) % 360
for zone in zones:
 for point in zone['boundary']: point[2] *= -1
 for key in ('position', 'target'): zone['cameraPreset'][key][2] *= -1
config['bounds'] = bounds
config['units']['zAxis'] = 'page-down'
config['origin']['description'] = layout['calibration']['origin']
for key in ('position', 'target'): config['camera']['default'][key]['z'] *= -1
write('equipment',equipment);write('zones',zones)
write('scene-config',config);write('factory-layout',layout)
