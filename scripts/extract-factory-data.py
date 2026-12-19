#!/usr/bin/env python3
"""
extract-factory-data.py

从工厂真实素材生成前端 data/*.json：
- equipment.json  (生产 41 + 检验 34 = 75 台套)
- zones.json      (施工图 0527 房间分区)
- sops.json       (H-SOP-01..11 工序定义)
- manuals-index.json (设备手册 / 校准证 / 合同 PDF 索引)

用法：
    python3 scripts/extract-factory-data.py
"""
import zipfile, json, os, re
from xml.etree import ElementTree as ET
from collections import OrderedDict

FACTORY_ROOT = "/Users/xiongjianbin/MAC-400G/项目资料/自研硬件项目/小洲云/小洲云工厂"
PROJECT_ROOT = "/Users/xiongjianbin/MAC-400G/项目资料/个人自研软件/22、智能生产基地三维网站/app"
DATA_OUT = os.path.join(PROJECT_ROOT, "public/data")
MANUAL_OUT = os.path.join(PROJECT_ROOT, "public/manuals-index.json")
os.makedirs(DATA_OUT, exist_ok=True)

XLSX_NS = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}

# =============== xlsx 读取 ===============

def read_xlsx_rows(path):
    """读全部 sheet，返回 list[list[str]]"""
    out = []
    with zipfile.ZipFile(path) as z:
        try:
            with z.open('xl/sharedStrings.xml') as f:
                r = ET.fromstring(f.read())
            strings = [
                re.sub(r'\s+', ' ', ''.join((n.text or '') for n in si.iter('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t'))).strip()
                for si in r.findall('s:si', XLSX_NS)
            ]
        except KeyError:
            strings = []
        for sn in sorted(n for n in z.namelist() if n.startswith('xl/worksheets/sheet')):
            with z.open(sn) as f:
                r = ET.fromstring(f.read())
            rows = []
            for row in r.iter('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}row'):
                cells = []
                for c in row.findall('s:c', XLSX_NS):
                    t = c.get('t'); v = c.find('s:v', XLSX_NS)
                    inline = c.find('s:is', XLSX_NS)
                    val = ''
                    if t == 's' and v is not None:
                        val = strings[int(v.text)] if int(v.text) < len(strings) else ''
                    elif t == 'inlineStr' and inline is not None:
                        val = ''.join((n.text or '') for n in inline.iter('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t'))
                    elif v is not None:
                        val = v.text or ''
                    # 清理单元格内的换行 / 多余空白
                    val = re.sub(r'\s+', ' ', val).strip()
                    cells.append(val)
                if any(cells):
                    rows.append(cells)
            if rows:
                out.append(rows)
    return out

# =============== 设备分类映射 ===============

# 工艺分类（生产设备 → SOP 工序）
SOP_MAP = {
    '上板机': 'H-SOP-01', '全自动锡膏印刷机': 'H-SOP-02', '印刷机': 'H-SOP-02',
    '锡膏印刷机': 'H-SOP-02', '锡膏检测 SPI': 'H-SOP-11', 'SPI': 'H-SOP-11',
    '高速贴片机': 'H-SOP-03', '泛用贴片机': 'H-SOP-03', '贴片机': 'H-SOP-03',
    '雅马哈贴片机': 'H-SOP-03',
    '回流焊': 'H-SOP-04', 'HELLER回流焊': 'H-SOP-04',
    '离线2DAOI': 'H-SOP-05', 'AOI': 'H-SOP-05', '离线AOI': 'H-SOP-05',
    '波峰焊后 AOI': 'H-SOP-05', 'DIP在线AOI': 'H-SOP-05',
    '插件线': 'H-SOP-06', '手工插件': 'H-SOP-06', 'DIP 段流水线': 'H-SOP-06',
    '波峰焊': 'H-SOP-07', '下波峰': 'H-SOP-07',
    '手工焊接': 'H-SOP-08',
    '装配流水线': 'H-SOP-09', 'FCT': 'H-SOP-09', '烧录工位': 'H-SOP-09',
    'ICT': 'H-SOP-10',
    '包装流水线': 'H-SOP-09',
    '三防涂覆线体': 'H-SOP-09',
    'PCBA 清洁机': 'H-SOP-09', '钢网清洗机': 'H-SOP-09', '锡膏搅拌机': 'H-SOP-09',
    'PCB 分板机': 'H-SOP-09', '锡膏回温机': 'H-SOP-09',
    '炉温测试仪': 'H-SOP-09', 'X-RAY': 'H-SOP-09',
    '收板机': 'H-SOP-09', '缓存机 筛选机': 'H-SOP-09', '筛选机': 'H-SOP-09',
    '防静电设备': 'H-SOP-09', '飞达车': 'H-SOP-09',
    '除湿机': 'H-SOP-09', '空气净化器': 'H-SOP-09',
    '恒温恒湿度干燥柜': 'H-SOP-09', '接驳台': 'H-SOP-02',
    '吸送一体上板机': 'H-SOP-01',
    '超声波水清洗设备': 'H-SOP-09',
    '全自动打包机': 'H-SOP-09',
}

# 产线工位分类（用于排布到施工图区域）
LINE_ZONE_MAP = {
    'H-SOP-01': 'Z1-LOAD',     # 上板区
    'H-SOP-02': 'Z2-PRINT',    # 印刷区
    'H-SOP-11': 'Z2-PRINT',    # SPI 在印刷后
    'H-SOP-03': 'Z3-PLACE',    # 贴片区
    'H-SOP-04': 'Z4-REFLOW',   # 回流区
    'H-SOP-05': 'Z5-AOI',      # AOI 区
    'H-SOP-06': 'Z6-DIP',      # 插件区
    'H-SOP-07': 'Z7-WAVE',     # 波峰焊区
    'H-SOP-08': 'Z7-WAVE',     # 手工焊接（紧邻波峰）
    'H-SOP-09': 'Z8-ASM',      # 装配/包装/三防/打包
    'H-SOP-10': 'Z8-ASM',      # ICT 跟 FCT 一起
}

# 检验设备的"房间位置"（施工图）
INSPECTION_ZONE_MAP = {
    'EMC T02 W': 'LAB-EMC',
    '多功能抗扰度测试仪网络': 'LAB-EMC',
    'CDN I/OE': 'LAB-EMC',
    'CDN-T02': 'LAB-EMC',
    'SUR 700': 'LAB-EMC',
    'OWI T3': 'LAB-EMC',
    'VDT T10': 'LAB-EMC',
    'PFM 1200': 'LAB-EMC',
    'CIT61000-25': 'LAB-EMC',
    'EA-ESD-20': 'LAB-EMC',
    'WVT 255': 'LAB-EMC',
    'CMW100': 'LAB-COM',
    'BigTao-220': 'LAB-COM',
    'T3000A': 'LAB-COM',
    'DSA875': 'LAB-COM',
    'UPO1204X': 'LAB-BENCH',
    'UTG932E': 'LAB-BENCH',
    'Y9-Y0550': 'LAB-BENCH',
    'NK305-6-D': 'LAB-BENCH',
    'RK2672AM': 'LAB-BENCH',
    'UT5583': 'LAB-BENCH',
    'QY-B-408B': 'LAB-AGING',
    'DHG-9246A': 'LAB-AGING',
    'QY-800IPX1-6': 'LAB-WATER',
    'VC890C+MAX': 'LAB-BENCH',
    'UTR2830E': 'LAB-BENCH',
    'JX-SZM': 'LAB-BENCH',
    'HC-09C': 'LAB-BENCH',
    'IV-6003T-3': 'LAB-BENCH',
    'APS5002A': 'LAB-BENCH',
    'TP1000': 'LAB-BENCH',
    'IDI3102R': 'LAB-BENCH',
    '针规': 'LAB-BENCH',
    '塞规': 'LAB-BENCH',
    '游标卡尺': 'LAB-BENCH',
}

# 检验设备类型
INSPECTION_TYPE = {
    'EMC T02 W': 'EMC 电快速瞬变/浪涌抗扰度',
    '多功能抗扰度测试仪网络': 'EMC 三相耦合网络',
    'CDN I/OE': 'EMC 耦合去耦网络',
    'CDN-T02': 'EMC 三相耦合网络',
    'SUR 700': 'EMC 雷击浪涌发生器',
    'OWI T3': 'EMC 阻尼振荡波',
    'VDT T10': 'EMC 电压跌落',
    'PFM 1200': 'EMC 工频磁场',
    'CIT61000-25': 'EMC 射频传导抗扰度',
    'EA-ESD-20': 'EMC 静电放电',
    'WVT 255': 'EMC 冲击电压',
    'CMW100': '通信制式测试',
    'BigTao-220': '网络功能测试',
    'T3000A': '以太网流量',
    'DSA875': '频谱分析',
    'UPO1204X': '示波器',
    'UTG932E': '波形发生器',
    'Y9-Y0550': '光功率计',
    'NK305-6-D': '光衰减器',
    'RK2672AM': '耐压测试',
    'UT5583': '绝缘电阻',
    'QY-B-408B': '高低温湿热',
    'DHG-9246A': '高温老化',
    'QY-800IPX1-6': '防水试验',
    'VC890C+MAX': '万用表',
    'UTR2830E': 'LCR 数字电桥',
    'JX-SZM': '显微镜',
    'HC-09C': '铜厚测试',
    'IV-6003T-3': '直流稳压电源',
    'APS5002A': '交流稳压电源',
    'TP1000': '数据记录',
    'IDI3102R': '功耗测试',
    '针规': '量具',
    '塞规': '量具',
    '游标卡尺': '量具',
}

# =============== 生成 equipment.json ===============

def parse_equipment():
    """生成完整 equipment.json"""
    xlsx_path = os.path.join(FACTORY_ROOT, "固定资产台账/小洲云检验设备+生产设备-固定资产-0716.xlsx")
    sheets = read_xlsx_rows(xlsx_path)

    production = sheets[1]   # sheet2: 生产设备
    inspection = sheets[0]   # sheet1: 检验设备

    equipment = []
    seq = 1

    # ------ 生产设备 ------
    # 生产设备有"产线位置"（从施工图 0527 提取，按区域顺序预定义）
    # 区域排布顺序：吸板→印刷→SPI→贴片→回流→AOI→插件→波峰→手工焊接→装配→烧录→ICT/FCT→包装→打包
    # x 是产线横向位置（米），z 是房间纵向位置
    prod_positions = OrderedDict([
        # ---- 产线上排 (z=4.0)：SMT 主线 ----
        ('吸送一体上板机',       (-13.5, 4.0)),
        ('上板机',               (-13.5, 4.0)),
        ('锡膏印刷机',           (-11.5, 4.0)),
        ('全自动锡膏印刷机',     (-11.5, 4.0)),
        ('接驳台',               (-13.0, 4.0)),   # 多台，沿产线延伸
        ('锡膏检测 SPI',         (-10.0, 4.0)),
        ('雅马哈贴片机',         (-8.5,  4.0)),    # 占两个工位（quantity=2）
        ('高速贴片机',           (-7.5,  4.0)),
        ('泛用贴片机',           (-6.5,  4.0)),
        ('HELLER回流焊',         (-4.5,  4.0)),
        ('回流焊',               (-4.5,  4.0)),
        ('收板机',               (-2.0,  4.0)),
        ('筛选机',               (-0.5,  4.0)),
        ('缓存机 筛选机',        (-0.5,  4.0)),
        ('离线2DAOI',            ( 1.5,  4.0)),
        ('离线AOI',              ( 1.5,  4.0)),
        ('波峰焊后 AOI',         ( 3.5,  4.0)),
        ('DIP在线AOI',           ( 3.5,  4.0)),
        ('插件线',               ( 5.5,  4.0)),
        ('DIP 段流水线',         ( 5.5,  4.0)),
        ('波峰焊',               ( 8.5,  4.0)),
        ('下波峰',               (11.0,  4.0)),
        # ---- 产线下排 (z=-2.0)：装配包装 ----
        ('装配流水线',           (-12.0, -2.0)),
        ('烧录工位',             (-8.5,  -2.0)),
        ('ICT(在线测试仪)',      (-5.5,  -2.0)),
        ('FCT(功能测试)',        (-3.0,  -2.0)),
        ('包装流水线',           (-0.5,  -2.0)),
        ('三防涂覆线体',         ( 2.5,  -2.0)),
        ('PCBA 清洁机',          ( 5.0,  -2.0)),
        ('超声波水清洗设备',     ( 6.5,  -2.0)),
        ('PCB 分板机',           ( 8.0,  -2.0)),
        ('钢网清洗机',           ( 9.5,  -2.0)),
        ('锡膏搅拌机',           (11.0,  -2.0)),
        ('锡膏回温机',           (12.0,  -2.0)),
        # ---- 杂项 (z=-4.5)：工具 / 辅料 ----
        ('炉温测试仪',           (-12.0, -4.5)),
        ('X-RAY',                (-10.5, -4.5)),
        ('飞达车',               ( -8.0, -4.5)),
        ('恒温恒湿度干燥柜',     ( -5.5, -4.5)),
        ('除湿机',               ( -3.0, -4.5)),
        ('空气净化器',           ( -1.0, -4.5)),
        ('防静电设备',           (  1.0, -4.5)),
        ('全自动打包机',         (  3.0, -4.5)),
    ])

    # 每型号的尺寸（mm → m），从说明书 + 施工图 0527 提取
    prod_dimensions_mm = {
        '吸送一体上板机': (1370, 700, 1300),
        '锡膏印刷机': (1140, 1360, 1500),
        '锡膏检测 SPI': (1100, 1400, 1500),
        '雅马哈贴片机': (1254, 1440, 1450),
        'HELLER回流焊': (4650, 1520, 1450),
        '收板机': (868, 1033, 1300),
        '筛选机': (800, 800, 1300),
        '缓存机 筛选机': (1100, 1000, 1300),
        '离线2DAOI': (1100, 1300, 1500),
        '离线AOI': (1100, 1300, 1500),
        '波峰焊后 AOI': (1100, 1300, 1500),
        '插件线': (2400, 640, 850),
        'DIP 段流水线': (3000, 700, 850),
        '波峰焊': (3500, 1200, 1500),
        '下波峰': (1800, 1200, 1500),
        '接驳台': (500, 695, 850),
        '装配流水线': (3000, 400, 850),    # 皮带宽 400
        '烧录工位': (3000, 700, 850),
        'ICT(在线测试仪)': (1500, 1200, 1500),
        'FCT(功能测试)': (1500, 1200, 1500),
        '包装流水线': (3000, 400, 850),
        '三防涂覆线体': (4500, 800, 1500),
        'PCBA 清洁机': (1100, 800, 1300),
        '超声波水清洗设备': (800, 600, 1000),
        'PCB 分板机': (900, 700, 1300),
        '钢网清洗机': (900, 600, 1300),
        '锡膏搅拌机': (500, 500, 800),
        '锡膏回温机': (700, 500, 800),
        '炉温测试仪': (500, 400, 300),
        'X-RAY': (1500, 1500, 1700),
        '飞达车': (1100, 600, 1500),
        '恒温恒湿度干燥柜': (450, 400, 776),
        '除湿机': (500, 400, 800),
        '空气净化器': (400, 400, 700),
        '防静电设备': (300, 200, 1500),
        '全自动打包机': (1200, 800, 1500),
    }

    # 高度优先级（A 级 = 主设备，需重点建模）
    A_LEVEL = {'雅马哈贴片机', 'HELLER回流焊', '锡膏印刷机', 'ICT(在线测试仪)', 'FCT(功能测试)', '波峰焊'}

    # 处理生产设备
    eq_id = 0
    used_positions_prod: set = set()
    for row in production[1:]:   # skip header
        if len(row) < 9:
            continue
        seq_no = row[0].strip()
        name = row[1].strip()
        brand = row[2].strip() if row[2] else '—'
        model = row[3].strip() if row[3] else '—'
        # 检测 model 是否是"被误填为说明"的情况（长度>30 或包含中文长描述）
        if len(model) > 30 or any(k in model for k in ['测试', '检测', '通过', '主要', '包括', 'PCBA']):
            model = '国产'
        vendor = row[4].strip() if row[4] else '—'
        purchase_time = row[5].strip() if row[5] else '—'
        location = row[6].strip() if row[6] else '工厂生产车间'
        ownership = row[7].strip() if row[7] else '自有'
        qty_str = row[8].strip() if len(row) > 8 else '1'
        batch = row[9].strip() if len(row) > 9 else '—'
        note = row[10].strip() if len(row) > 10 else ''

        try:
            qty = int(re.sub(r'[^\d]', '', qty_str) or '1')
        except:
            qty = 1

        # 找 SOP 与 zone
        sop = None
        for k, v in SOP_MAP.items():
            if k in name:
                sop = v
                break
        zone_id = LINE_ZONE_MAP.get(sop, 'Z9-MISC')

        # 找尺寸
        dim = prod_dimensions_mm.get(name, (1000, 800, 1300))
        pos = prod_positions.get(name, (0, 4.0))
        # 多台时向后偏移（沿产线方向）
        offset_x = pos[0] + (qty - 1) * (dim[0]/1000 + 0.3)
        # 防重叠：若位置被占用，向 X 正方向偏移
        max_attempts = 20
        attempts = 0
        while (round(offset_x, 1), round(pos[1], 1)) in used_positions_prod and attempts < max_attempts:
            offset_x += (dim[0]/1000 + 0.3)
            attempts += 1
        used_positions_prod.add((round(offset_x, 1), round(pos[1], 1)))

        eq_id += 1
        # A 级：核心主设备
        if name in A_LEVEL or brand in {'雅马哈', 'HELLER', 'R&S'}:
            level = 'A'
        elif qty >= 2 or name in {'波峰焊', '三防涂覆线体', 'X-RAY', 'ICT(在线测试仪)', 'FCT(功能测试)'}:
            level = 'B'
        else:
            level = 'C'

        # 清理空 brand/model
        brand_clean = brand if brand and brand != '\\' else '—'
        model_clean = model if model and model != '\\' else '—'

        equipment.append({
            'id': f'SZ-PROD-{eq_id:03d}',
            'name': name,
            'brand': brand_clean,
            'model': model_clean,
            'vendor': vendor,
            'purchaseTime': purchase_time,
            'location': location,
            'ownership': ownership,
            'quantity': qty,
            'batch': batch,
            'note': note,
            'sopId': sop,
            'zoneId': zone_id,
            'level': level,
            'category': 'production',
            'position': [round(offset_x, 2), 0, round(pos[1], 2)],
            'sizeM': [round(dim[0]/1000, 3), round(dim[1]/1000, 3), round(dim[2]/1000, 3)],
            'rotationY': 90 if name in {'接驳台', '插件线', '装配流水线', '包装流水线', 'DIP 段流水线', '烧录工位'} else 0,
            'description': f'{brand_clean} {model_clean} · {qty}台 · {purchase_time} {batch}采购 · {note or "产线核心设备"}',
        })

    # ------ 检验设备 ------
    insp_positions = OrderedDict([
        # EMC 实验室（107㎡，z = 1.5 ~ 6.0）
        ('EMC T02 W',                 ( 0,  4.5)),
        ('多功能抗扰度测试仪（浪涌抗扰度试验设备、电快速瞬变脉冲群测试装置）',  ( 2,  4.5)),
        ('多功能抗扰度测试仪网络',    ( 2,  4.5)),
        ('CDN I/OE',                  (-2,  4.5)),
        ('CDN-T02',                   ( 4,  4.5)),
        ('三相耦合网络（浪涌、脉冲群）',( 4,  4.5)),
        ('SUR 700',                   (-4,  4.5)),
        ('雷击浪涌发生器',            (-4,  4.5)),
        ('OWI T3',                    (-6,  4.5)),
        ('阻尼振荡波发生器（阻尼振荡波抗扰度测试仪、衰减震荡波试验仪）', (-6, 4.5)),
        ('VDT T10',                   (-4,  2.5)),
        ('电压跌落发生器',            (-4,  2.5)),
        ('PFM 1200',                  (-2,  2.5)),
        ('工频磁场发生器',            (-2,  2.5)),
        ('CIT61000-25',               ( 0,  2.5)),
        ('射频场感应抗扰度测试系统（射频传导干扰模拟测试仪）', ( 0,  2.5)),
        ('EA-ESD-20',                 ( 2,  2.5)),
        ('静电放电发生器',            ( 2,  2.5)),
        ('WVT 255',                   ( 4,  2.5)),
        ('冲击电压发生器（冲击试验台）',( 4,  2.5)),
        # 通信测试区（z=-1 ~ 2.5）
        ('CMW100',                    ( 6,  2.5)),
        ('通信制造测试装置（公用通信通道（2G/3G/4G）试验装置）', ( 6,  2.5)),
        ('BigTao-220',                ( 8,  2.5)),
        ('网络功能测试仪',            ( 8,  2.5)),
        ('T3000A',                    ( 6,  0.5)),
        ('以太网流量测试仪',          ( 6,  0.5)),
        ('DSA875',                    ( 8,  0.5)),
        ('频谱分析仪',                ( 8,  0.5)),
        # 工作台（z=-3 ~ -1.5）
        ('UPO1204X',                  ( 0, -1.5)),
        ('示波器',                    ( 0, -1.5)),
        ('UTG932E',                   (-2, -1.5)),
        ('波形发生器',                (-2, -1.5)),
        ('Y9-Y0550',                  (-4, -1.5)),
        ('光功率计',                  (-4, -1.5)),
        ('NK305-6-D',                 (-6, -1.5)),
        ('光衰减器',                  (-6, -1.5)),
        ('RK2672AM',                  (-8, -1.5)),
        ('耐压测试仪',                (-8, -1.5)),
        ('UT5583',                    (-10,-1.5)),
        ('绝缘测试多用仪',            (-10,-1.5)),
        ('VC890C+MAX',                ( 2, -1.5)),
        ('万用表',                    ( 2, -1.5)),
        ('UTR2830E',                  ( 4, -1.5)),
        ('LCR 数字电桥',              ( 4, -1.5)),
        ('IV-6003T-3',                ( 6, -1.5)),
        ('直流稳压电源',              ( 6, -1.5)),
        ('APS5002A',                  ( 8, -1.5)),
        ('交流稳压电源',              ( 8, -1.5)),
        ('TP1000',                    ( 10,-1.5)),
        ('数据记录仪',                ( 10,-1.5)),
        ('IDI3102R',                  ( 12,-1.5)),
        ('功耗测试仪',                ( 12,-1.5)),
        # 工作台延伸（z=-4 ~ -3）
        ('JX-SZM',                    ( 10,-3.5)),
        ('显微镜',                    ( 10,-3.5)),
        ('HC-09C',                    ( 12,-3.5)),
        ('铜厚测试仪',                ( 12,-3.5)),
        ('针规',                      (-10,-3.5)),
        ('塞规',                      (-12,-3.5)),
        ('游标卡尺',                  (-8, -3.5)),
        # 老化 / 防水（z=-7 ~ -5）
        ('QY-B-408B',                 ( 0, -6)),
        ('恒温恒湿试验箱（高低温交变湿热试验箱）', ( 0, -6)),
        ('DHG-9246A',                 ( 2, -6)),
        ('鼓风干燥箱（高温老化设备）',( 2, -6)),
        ('QY-800IPX1-6',              (-2, -6)),
        ('防水试验箱',                (-2, -6)),
    ])

    insp_dimensions_mm = {
        'EMC T02 W': (600, 800, 1700),
        '多功能抗扰度测试仪网络': (800, 600, 1700),
        'CDN I/OE': (500, 400, 400),
        'CDN-T02': (600, 500, 400),
        'SUR 700': (600, 800, 1700),
        'OWI T3': (600, 800, 1700),
        'VDT T10': (500, 600, 1500),
        'PFM 1200': (600, 600, 1700),
        'CIT61000-25': (800, 800, 1700),
        'EA-ESD-20': (400, 400, 400),
        'WVT 255': (800, 800, 1700),
        'CMW100': (354, 394, 112),
        'BigTao-220': (500, 600, 1700),
        'T3000A': (400, 500, 200),
        'DSA875': (361.6, 128, 178.8),
        'UPO1204X': (400, 200, 200),
        'UTG932E': (300, 200, 150),
        'Y9-Y0550': (250, 100, 80),
        'NK305-6-D': (250, 100, 80),
        'RK2672AM': (450, 400, 200),
        'UT5583': (400, 350, 200),
        'VC890C+MAX': (200, 100, 50),
        'UTR2830E': (300, 200, 100),
        'IV-6003T-3': (450, 350, 200),
        'APS5002A': (450, 350, 200),
        'TP1000': (300, 200, 100),
        'IDI3102R': (400, 300, 150),
        'JX-SZM': (300, 250, 400),
        'HC-09C': (250, 200, 200),
        'QY-B-408B': (1200, 800, 1700),
        'DHG-9246A': (900, 700, 1000),
        'QY-800IPX1-6': (1500, 1200, 1700),
        '针规': (200, 100, 30),
        '塞规': (200, 50, 30),
        '游标卡尺': (250, 50, 30),
    }

    used_positions_insp: set = set()
    for row in inspection[1:]:
        if len(row) < 9:
            continue
        name = row[1].strip()
        brand = row[2].strip() if row[2] else '—'
        model = row[3].strip() if row[3] else '—'
        # 检测 model 是否被填成说明
        if len(model) > 30 or any(k in model for k in ['通过', '检测', '主要', '测试', '设备']):
            model = '—'
        vendor = row[4].strip() if row[4] else '—'
        purchase_time = row[5].strip() if row[5] else '—'
        location = row[6].strip() if row[6] else '工厂二楼实验室'
        qty_str = row[8].strip() if len(row) > 8 else '1'
        batch = row[9].strip() if len(row) > 9 else '—'

        try:
            qty = int(re.sub(r'[^\d]', '', qty_str) or '1')
        except:
            qty = 1

        eq_id += 1
        zone_id = INSPECTION_ZONE_MAP.get(model, INSPECTION_ZONE_MAP.get(name, 'LAB-BENCH'))
        insp_type = INSPECTION_TYPE.get(model, INSPECTION_TYPE.get(name, '检测仪器'))
        dim = insp_dimensions_mm.get(model, insp_dimensions_mm.get(name, (400, 300, 200)))
        pos = insp_positions.get(model, insp_positions.get(name, (0, 0)))
        # 防重叠
        ox, oz = pos[0], pos[1]
        attempts = 0
        while (round(ox, 1), round(oz, 1)) in used_positions_insp and attempts < 20:
            ox += 0.6
            attempts += 1
        used_positions_insp.add((round(ox, 1), round(oz, 1)))

        # 是否 A 级（昂贵、关键 EMC 设备）
        A_LEVEL_INSP = {'CMW100', 'BigTao-220', 'DSA875', 'EMC T02 W', 'CIT61000-25', 'QY-B-408B', 'SUR 700', 'CMW100'}
        # 也按品牌判定：R&S 是 A 级
        if brand == 'R&S':
            level = 'A'
        elif model in A_LEVEL_INSP or name in A_LEVEL_INSP:
            level = 'A'
        else:
            level = 'B'

        # 清理空 brand/model
        brand_clean = brand if brand and brand != '\\' else '—'
        model_clean = model if model and model != '\\' else '—'

        equipment.append({
            'id': f'SZ-INSP-{eq_id:03d}',
            'name': name,
            'brand': brand_clean,
            'model': model_clean,
            'vendor': vendor,
            'purchaseTime': purchase_time,
            'location': location,
            'ownership': '自有',
            'quantity': qty,
            'batch': batch,
            'note': '',
            'sopId': None,
            'zoneId': zone_id,
            'level': level,
            'category': 'inspection',
            'inspectionType': insp_type,
            'position': [round(ox, 2), 0, round(oz, 2)],
            'sizeM': [round(dim[0]/1000, 3), round(dim[1]/1000, 3), round(dim[2]/1000, 3)],
            'rotationY': 0,
            'description': f'{brand_clean} {model_clean} · {insp_type} · {purchase_time} {batch}采购',
        })

    return equipment

# =============== 生成 zones.json ===============

def gen_zones():
    """基于施工图 0527 的房间定义"""
    return [
        # ---- 生产车间 ----
        {
            'id': 'Z1-LOAD',     'name': '上板区',     'color': '#5BA9BF',
            'order': 1, 'category': 'production',
            'boundary': [[-14.5, 0, 2.5], [-11.0, 0, 2.5], [-11.0, 0, 6.0], [-14.5, 0, 6.0]],
            'description': '吸送一体上板机工位，PCB 板进入 SMT 产线起点',
            'sopId': 'H-SOP-01',
            'cameraPreset': {'position': [-13.0, 4.0, 8.5], 'target': [-13.0, 1.5, 4.0]},
        },
        {
            'id': 'Z2-PRINT',    'name': '印刷区',     'color': '#7DBFA3',
            'order': 2, 'category': 'production',
            'boundary': [[-12.0, 0, 2.5], [-8.0, 0, 2.5], [-8.0, 0, 6.0], [-12.0, 0, 6.0]],
            'description': '锡膏印刷 + SPI 检测，德森 DSP-1008 + 国产 SPI',
            'sopId': 'H-SOP-02',
            'cameraPreset': {'position': [-10.5, 4.0, 8.5], 'target': [-10.5, 1.5, 4.0]},
        },
        {
            'id': 'Z3-PLACE',    'name': '贴片区',     'color': '#E89B5A',
            'order': 3, 'category': 'production',
            'boundary': [[-9.0, 0, 2.5], [-5.0, 0, 2.5], [-5.0, 0, 6.0], [-9.0, 0, 6.0]],
            'description': '雅马哈 YS12 高速贴片 + 泛用贴片，SMT 核心工位',
            'sopId': 'H-SOP-03',
            'cameraPreset': {'position': [-7.0, 4.0, 8.5], 'target': [-7.0, 1.5, 4.0]},
        },
        {
            'id': 'Z4-REFLOW',   'name': '回流区',     'color': '#C4645C',
            'order': 4, 'category': 'production',
            'boundary': [[-6.0, 0, 2.5], [-1.5, 0, 2.5], [-1.5, 0, 6.0], [-6.0, 0, 6.0]],
            'description': 'HELLER 1809EXL 回流焊炉，锡膏熔融固化',
            'sopId': 'H-SOP-04',
            'cameraPreset': {'position': [-3.5, 4.0, 8.5], 'target': [-3.5, 1.5, 4.0]},
        },
        {
            'id': 'Z5-AOI',      'name': 'AOI 区',     'color': '#9C7BC5',
            'order': 5, 'category': 'production',
            'boundary': [[-2.5, 0, 2.5], [4.0, 0, 2.5], [4.0, 0, 6.0], [-2.5, 0, 6.0]],
            'description': '离线 AOI + DIP 在线 AOI + 波峰焊后 AOI，焊点光学检测',
            'sopId': 'H-SOP-05',
            'cameraPreset': {'position': [1.0, 4.0, 8.5], 'target': [1.0, 1.5, 4.0]},
        },
        {
            'id': 'Z6-DIP',      'name': '插件区',     'color': '#5C8CC4',
            'order': 6, 'category': 'production',
            'boundary': [[3.0, 0, 2.5], [8.0, 0, 2.5], [8.0, 0, 6.0], [3.0, 0, 6.0]],
            'description': 'DIP 段流水线 + 插件线 + 波峰焊 + 下波峰',
            'sopId': 'H-SOP-06',
            'cameraPreset': {'position': [5.5, 4.0, 8.5], 'target': [5.5, 1.5, 4.0]},
        },
        {
            'id': 'Z7-WAVE',     'name': '波峰焊接区', 'color': '#C49C5C',
            'order': 7, 'category': 'production',
            'boundary': [[7.0, 0, 2.5], [13.0, 0, 2.5], [13.0, 0, 6.0], [7.0, 0, 6.0]],
            'description': '波峰焊炉 + 下波峰 + 手工焊接',
            'sopId': 'H-SOP-07',
            'cameraPreset': {'position': [10.0, 4.0, 8.5], 'target': [10.0, 1.5, 4.0]},
        },
        {
            'id': 'Z8-ASM',      'name': '装配包装区', 'color': '#7BA3C5',
            'order': 8, 'category': 'production',
            'boundary': [[-14.0, 0, -6.0], [13.0, 0, -6.0], [13.0, 0, 1.5], [-14.0, 0, 1.5]],
            'description': '装配流水线 + 烧录工位 + ICT + FCT + 三防涂覆 + 包装 + 打包',
            'sopId': 'H-SOP-09',
            'cameraPreset': {'position': [0, 6.0, -2.0], 'target': [0, 0.5, -2.0]},
        },
        # ---- 二楼实验室 ----
        {
            'id': 'LAB-EMC',     'name': 'EMC 抗扰度实验室', 'color': '#B5D67A',
            'order': 9, 'category': 'lab',
            'boundary': [[-7.0, 0, 1.5], [5.0, 0, 1.5], [5.0, 0, 6.0], [-7.0, 0, 6.0]],
            'description': 'EMC 抗扰度测试：雷击浪涌、电快速瞬变、静电放电、阻尼振荡、电压跌落、工频磁场、射频传导、冲击电压',
            'sopId': None,
            'cameraPreset': {'position': [0, 5.0, 8.5], 'target': [0, 1.0, 4.0]},
        },
        {
            'id': 'LAB-COM',     'name': '通信测试区', 'color': '#D6B27A',
            'order': 10, 'category': 'lab',
            'boundary': [[5.0, 0, -2.0], [9.0, 0, -2.0], [9.0, 0, 3.0], [5.0, 0, 3.0]],
            'description': 'R&S CMW100 通信制式测试 + BigTao220 网络功能 + T3000A 以太网流量 + DSA875 频谱',
            'sopId': None,
            'cameraPreset': {'position': [7.0, 4.0, 4.0], 'target': [7.0, 1.0, 0.5]},
        },
        {
            'id': 'LAB-BENCH',   'name': '通用测试工作台', 'color': '#9DA8B5',
            'order': 11, 'category': 'lab',
            'boundary': [[-13.0, 0, -5.0], [13.0, 0, -5.0], [13.0, 0, -1.5], [-13.0, 0, -1.5]],
            'description': '示波器/波形发生器/光功率计/光衰减器/耐压/绝缘/LCR/显微镜/铜厚/量具 等通用仪器',
            'sopId': None,
            'cameraPreset': {'position': [0, 5.5, 1.0], 'target': [0, 0.8, -3.0]},
        },
        {
            'id': 'LAB-AGING',   'name': '老化 / 高低温试验室', 'color': '#C58C7B',
            'order': 12, 'category': 'lab',
            'boundary': [[-3.0, 0, -7.0], [3.5, 0, -7.0], [3.5, 0, -5.0], [-3.0, 0, -5.0]],
            'description': '恒温恒湿试验箱 + 鼓风干燥箱（高温老化）',
            'sopId': None,
            'cameraPreset': {'position': [0, 4.0, -3.5], 'target': [0, 1.0, -6.0]},
        },
        {
            'id': 'LAB-WATER',   'name': '防水实验室', 'color': '#5AB6C5',
            'order': 13, 'category': 'lab',
            'boundary': [[-3.0, 0, -5.0], [-1.5, 0, -5.0], [-1.5, 0, -3.0], [-3.0, 0, -3.0]],
            'description': 'QY-800IPX1-6 防水试验箱（IPX1-6）',
            'sopId': None,
            'cameraPreset': {'position': [-2.2, 3.5, -2.5], 'target': [-2.2, 0.8, -4.0]},
        },
        # ---- 辅助 ----
        {
            'id': 'Z9-MAT',      'name': '电子物料库', 'color': '#7B8C9D',
            'order': 14, 'category': 'support',
            'boundary': [[-14.5, 0, 6.0], [-11.0, 0, 6.0], [-11.0, 0, 9.0], [-14.5, 0, 9.0]],
            'description': '电子物料存放（CPU/IC/PCB/RJ45/电容/变压器等关键件）',
            'sopId': None,
            'cameraPreset': {'position': [-13.0, 4.0, 11.0], 'target': [-13.0, 1.0, 7.5]},
        },
        {
            'id': 'Z9-FIX',      'name': '治具存放室', 'color': '#8C7BA8',
            'order': 15, 'category': 'support',
            'boundary': [[-7.5, 0, 6.0], [-2.0, 0, 6.0], [-2.0, 0, 9.0], [-7.5, 0, 9.0]],
            'description': '生产治具 / 测试夹具存放',
            'sopId': None,
            'cameraPreset': {'position': [-4.5, 4.0, 11.0], 'target': [-4.5, 1.0, 7.5]},
        },
        {
            'id': 'Z9-POWER',    'name': '配电房', 'color': '#A8A39C',
            'order': 16, 'category': 'support',
            'boundary': [[-14.5, 0, 9.0], [-13.0, 0, 9.0], [-13.0, 0, 11.0], [-14.5, 0, 11.0]],
            'description': '配电房 11.5㎡（AL1/AL2/AL3 三路）',
            'sopId': None,
            'cameraPreset': {'position': [-14.0, 3.5, 12.5], 'target': [-14.0, 1.0, 10.0]},
        },
    ]

# =============== 生成 sops.json ===============

def gen_sops():
    """11 道 SMT 工序"""
    return [
        {'id': 'H-SOP-01', 'order': 1,  'name': '上板机操作',           'station': '吸送一体上板机',     'category': 'production', 'duration': 30,  'note': 'PCB 板进入产线起点，自动吸板上轨'},
        {'id': 'H-SOP-02', 'order': 2,  'name': '印刷机操作',           'station': '锡膏印刷机 德森 DSP-1008', 'category': 'production', 'duration': 60,  'note': '刮刀压力 0.18-0.22MPa，脱模速度 20mm/s'},
        {'id': 'H-SOP-11', 'order': 3,  'name': 'SPI 锡膏检测',         'station': '锡膏检测 SPI',         'category': 'production', 'duration': 30,  'note': '检测锡膏厚度 / 体积 / 偏移 / 桥接'},
        {'id': 'H-SOP-03', 'order': 4,  'name': '贴片机操作',           'station': '雅马哈 YS12 高速 + 泛用', 'category': 'production', 'duration': 180, 'note': '贴装精度 ±0.05mm，CPH ≥ 36000'},
        {'id': 'H-SOP-04', 'order': 5,  'name': '回流焊炉操作',         'station': 'HELLER 1809EXL',      'category': 'production', 'duration': 300, 'note': '10 温区，峰值 245±5℃，回流时间 60-90s'},
        {'id': 'H-SOP-05', 'order': 6,  'name': 'AOI 检查仪操作',       'station': '离线 AOI / DIP 在线 AOI / 波峰后 AOI', 'category': 'production', 'duration': 60,  'note': '检测焊点桥连、立碑、虚焊、缺件'},
        {'id': 'H-SOP-06', 'order': 7,  'name': '手工插件作业',         'station': '插件线 / DIP 段流水线', 'category': 'production', 'duration': 240, 'note': '按 BOM 表插件，注意极性与方向'},
        {'id': 'H-SOP-07', 'order': 8,  'name': '波峰焊操作',           'station': '波峰焊 + 下波峰',      'category': 'production', 'duration': 180, 'note': '锡温 250±5℃，预热 90-120℃，传输速度 1.0-1.5m/min'},
        {'id': 'H-SOP-08', 'order': 9,  'name': '手工焊接作业',         'station': '返修工位',             'category': 'production', 'duration': 60,  'note': '烙铁温度 320±10℃，焊锡丝含锡量 60%以上'},
        {'id': 'H-SOP-09', 'order': 10, 'name': 'FCT 功能测试',         'station': 'FCT 测试台',           'category': 'production', 'duration': 120, 'note': '上电后测试电压/电流/功率/通信/显示等'},
        {'id': 'H-SOP-10', 'order': 11, 'name': 'ICT 在线测试',         'station': 'ICT 在线测试仪',       'category': 'production', 'duration': 90,  'note': '测试探针接触 PCB 测试点，检测开路/短路/元件值'},
    ]

# =============== manuals-index.json ===============

def gen_manuals_index():
    """扫描真实文件目录，生成 PDF/手册索引（信息卡里直接跳转）"""
    index = {
        'production_manuals': [],     # 生产设备手册
        'inspection_manuals': [],     # 检验设备手册
        'calibration_certs': [],      # 校准证
        'contracts': [],              # 采购合同
        'incoming_inspection': [],    # 来料检验报告
        'sop_documents': [],          # SOP 文件
        'other': [],
    }

    base = FACTORY_ROOT
    for root, _dirs, files in os.walk(base):
        for f in files:
            full = os.path.join(root, f)
            rel = os.path.relpath(full, base)
            entry = {
                'name': f,
                'path': rel,
                'size': os.path.getsize(full),
                'category': 'other',
            }
            low = f.lower()
            if root.endswith('生产设备手册'):
                entry['category'] = 'production_manuals'
                index['production_manuals'].append(entry)
            elif root.endswith('检验设备手册'):
                entry['category'] = 'inspection_manuals'
                index['inspection_manuals'].append(entry)
            elif root.endswith('校准证'):
                entry['category'] = 'calibration_certs'
                index['calibration_certs'].append(entry)
            elif '合同' in root and f.endswith('.pdf'):
                entry['category'] = 'contracts'
                index['contracts'].append(entry)
            elif '来料检验' in root:
                entry['category'] = 'incoming_inspection'
                index['incoming_inspection'].append(entry)
            elif '设备作业指导书' in root:
                entry['category'] = 'sop_documents'
                index['sop_documents'].append(entry)
            else:
                index['other'].append(entry)

    # 按名字排序
    for k in index:
        if isinstance(index[k], list):
            index[k].sort(key=lambda x: x['name'])
    return index

# =============== main ===============

def main():
    print('=== 解析固定资产台账 → equipment.json ===')
    equipment = parse_equipment()
    with open(os.path.join(DATA_OUT, 'equipment.json'), 'w', encoding='utf-8') as f:
        json.dump(equipment, f, ensure_ascii=False, indent=2)
    print(f'  设备数: {len(equipment)}')
    a = sum(1 for e in equipment if e['level'] == 'A')
    b = sum(1 for e in equipment if e['level'] == 'B')
    c = sum(1 for e in equipment if e['level'] == 'C')
    p = sum(1 for e in equipment if e['category'] == 'production')
    i = sum(1 for e in equipment if e['category'] == 'inspection')
    print(f'  生产: {p}, 检验: {i}, A级: {a}, B级: {b}, C级: {c}')

    print('\n=== 生成 zones.json ===')
    zones = gen_zones()
    with open(os.path.join(DATA_OUT, 'zones.json'), 'w', encoding='utf-8') as f:
        json.dump(zones, f, ensure_ascii=False, indent=2)
    print(f'  区域数: {len(zones)}')

    print('\n=== 生成 sops.json ===')
    sops = gen_sops()
    with open(os.path.join(DATA_OUT, 'sops.json'), 'w', encoding='utf-8') as f:
        json.dump(sops, f, ensure_ascii=False, indent=2)
    print(f'  工序数: {len(sops)}')

    print('\n=== 扫描 manuals-index.json ===')
    manuals = gen_manuals_index()
    with open(MANUAL_OUT, 'w', encoding='utf-8') as f:
        json.dump(manuals, f, ensure_ascii=False, indent=2)
    for k, v in manuals.items():
        if isinstance(v, list):
            print(f'  {k}: {len(v)} 项')

    print('\nDONE.')

if __name__ == '__main__':
    main()
