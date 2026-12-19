export interface TourStop {
  id: `TOUR-${string}`;
  order: number;
  name: string;
  kicker: string;
  description: string;
  equipmentId: string | null;
  zoneId: string;
  narration: string;
  durationSeconds: number;
  sopOrder: number | null;
  camera: {
    position: [number, number, number];
    target: [number, number, number];
  };
}

export interface PublicMetric {
  value: string;
  label: string;
}

export interface GovernmentTheme {
  eyebrow: string;
  title: string;
  description: string;
}

export const TOUR_STOPS: TourStop[] = [
  {
    "id": "TOUR-01",
    "order": 1,
    "name": "更衣与风淋",
    "kicker": "入厂准备",
    "zoneId": "Z9-CHANGE",
    "equipmentId": null,
    "sopOrder": null,
    "narration": "欢迎来到汇铭生产基地！今天，我们从入厂准备出发，沿着一块电路板的制造旅程，走进每一个生产与检验区域。先更衣，再完成防静电准备和风淋，进入生产空间。现在，演示产线已经启动，让我们一起看它如何运转。",
    "description": "欢迎来到汇铭生产基地！今天，我们从入厂准备出发，沿着一块电路板的制造旅程，走进每一个生产与检验区域。先更衣，再完成防静电准备和风淋，进入生产空间。现在，演示产线已经启动，让我们一起看它如何运转。",
    "durationSeconds": 19.379,
    "camera": {
      "position": [
        45.025,
        6,
        12.7
      ],
      "target": [
        42.025,
        1,
        3.85
      ]
    }
  },
  {
    "id": "TOUR-02",
    "order": 2,
    "name": "配电房",
    "kicker": "生产保障",
    "zoneId": "Z9-POWER",
    "equipmentId": null,
    "sopOrder": null,
    "narration": "正式进入产线前，先看生产的基础保障。配电房为厂内各区域提供电力支持。供电、环境和现场安全共同构成生产条件，设备有序运转，离不开这些基础设施。接下来，我们看看物料如何做好上线准备。",
    "description": "正式进入产线前，先看生产的基础保障。配电房为厂内各区域提供电力支持。供电、环境和现场安全共同构成生产条件，设备有序运转，离不开这些基础设施。接下来，我们看看物料如何做好上线准备。",
    "durationSeconds": 18.659,
    "camera": {
      "position": [
        -0.8999999999999999,
        6,
        -32.55
      ],
      "target": [
        -3.9,
        1,
        -38.3
      ]
    }
  },
  {
    "id": "TOUR-03",
    "order": 3,
    "name": "电子物料库",
    "kicker": "物料准备",
    "zoneId": "Z9-MAT",
    "equipmentId": null,
    "sopOrder": null,
    "narration": "这里是电子物料库，存放电路板、芯片、连接器、电容等关键物料。上线前，要把物料型号、批次和工单对应起来，避免错料与混料。物料准备充分之后，才进入齐套、领用和配送环节。",
    "description": "这里是电子物料库，存放电路板、芯片、连接器、电容等关键物料。上线前，要把物料型号、批次和工单对应起来，避免错料与混料。物料准备充分之后，才进入齐套、领用和配送环节。",
    "durationSeconds": 18.607,
    "camera": {
      "position": [
        -2.0,
        6,
        -2.7
      ],
      "target": [
        -5.0,
        1,
        -10.525
      ]
    }
  },
  {
    "id": "TOUR-04",
    "order": 4,
    "name": "治具与辅料准备",
    "kicker": "工艺准备",
    "zoneId": "Z9-FIX",
    "equipmentId": "SZ-PROD-025",
    "sopOrder": null,
    "narration": "物料就绪，还需要正确的钢网、治具与辅料。治具存放室配套钢网清洗、锡膏搅拌、回温和干燥存储设备。工艺准备的重点，是让工具与产品匹配，让辅料处于可用状态。准备完成，电路板就要进入主线了。",
    "description": "物料就绪，还需要正确的钢网、治具与辅料。治具存放室配套钢网清洗、锡膏搅拌、回温和干燥存储设备。工艺准备的重点，是让工具与产品匹配，让辅料处于可用状态。准备完成，电路板就要进入主线了。",
    "durationSeconds": 20.623,
    "camera": {
      "position": [
        43.575,
        6,
        -3.0500000000000007
      ],
      "target": [
        40.575,
        1,
        -11.9
      ]
    }
  },
  {
    "id": "TOUR-05",
    "order": 5,
    "name": "上板",
    "kicker": "PCB 进入主线",
    "zoneId": "Z1-LOAD",
    "equipmentId": "SZ-PROD-001",
    "sopOrder": 1,
    "narration": "请看上板机。板架按层升降，推送机构把单块电路板送到输送轨道，下一块再依次跟进。这个动作看起来简单，却要保证板件方向正确、输送稳定，并与下游设备衔接。沿着轨道，我们来到锡膏印刷。",
    "description": "请看上板机。板架按层升降，推送机构把单块电路板送到输送轨道，下一块再依次跟进。这个动作看起来简单，却要保证板件方向正确、输送稳定，并与下游设备衔接。沿着轨道，我们来到锡膏印刷。",
    "durationSeconds": 19.714,
    "camera": {
      "position": [
        43.3,
        6,
        0.5
      ],
      "target": [
        40.3,
        1,
        -5.6
      ]
    }
  },
  {
    "id": "TOUR-06",
    "order": 6,
    "name": "锡膏印刷",
    "kicker": "建立焊接基础",
    "zoneId": "Z2-PRINT",
    "equipmentId": "SZ-PROD-002",
    "sopOrder": 2,
    "narration": "印刷机把钢网与电路板对准，刮刀将锡膏转移到焊盘位置。我们重点关注对位、锡膏形态和印刷一致性。锡膏铺得是否合适，影响后续焊点的形成。印刷之后，先检查，再贴装。",
    "description": "印刷机把钢网与电路板对准，刮刀将锡膏转移到焊盘位置。我们重点关注对位、锡膏形态和印刷一致性。锡膏铺得是否合适，影响后续焊点的形成。印刷之后，先检查，再贴装。",
    "durationSeconds": 17.51,
    "camera": {
      "position": [
        40.650000000000006,
        6,
        1.9
      ],
      "target": [
        37.650000000000006,
        1,
        -4.9
      ]
    }
  },
  {
    "id": "TOUR-07",
    "order": 7,
    "name": "SPI 锡膏检测",
    "kicker": "印刷质量关口",
    "zoneId": "Z2-PRINT",
    "equipmentId": "SZ-PROD-019",
    "sopOrder": 3,
    "narration": "锡膏检测关注焊盘上的锡膏体积、高度和位置，帮助发现少锡、多锡或偏移等问题。这里保留原设备台账，具体工位位置仍待核实，所以用印刷区域说明这一环节。检查确认后，板件进入贴片段。",
    "description": "锡膏检测关注焊盘上的锡膏体积、高度和位置，帮助发现少锡、多锡或偏移等问题。这里保留原设备台账，具体工位位置仍待核实，所以用印刷区域说明这一环节。检查确认后，板件进入贴片段。",
    "durationSeconds": 18.163,
    "camera": {
      "position": [
        40.650000000000006,
        6,
        1.9
      ],
      "target": [
        37.650000000000006,
        1,
        -4.9
      ]
    }
  },
  {
    "id": "TOUR-08",
    "order": 8,
    "name": "元器件贴装",
    "kicker": "高速与精度",
    "zoneId": "Z3-PLACE",
    "equipmentId": "SZ-PROD-004",
    "sopOrder": 4,
    "narration": "贴片机从供料器取出元器件，经过识别与定位，再放到指定焊盘上。高速贴装与泛用贴装相互配合，覆盖不同器件。观察吸嘴的取料、移动与落点，就能理解贴装的核心：料要对，方向要对，位置也要对。",
    "description": "贴片机从供料器取出元器件，经过识别与定位，再放到指定焊盘上。高速贴装与泛用贴装相互配合，覆盖不同器件。观察吸嘴的取料、移动与落点，就能理解贴装的核心：料要对，方向要对，位置也要对。",
    "durationSeconds": 19.094,
    "camera": {
      "position": [
        38.025,
        6,
        0.5
      ],
      "target": [
        35.025,
        1,
        -5.6
      ]
    }
  },
  {
    "id": "TOUR-09",
    "order": 9,
    "name": "回流焊",
    "kicker": "形成焊点",
    "zoneId": "Z4-REFLOW",
    "equipmentId": "SZ-PROD-007",
    "sopOrder": 5,
    "narration": "贴装完成，电路板连续通过回流焊炉。预热、升温、回流和冷却，让锡膏熔融并形成焊点。画面中的颜色用于说明温区变化，实际温度曲线必须按产品工艺确认。出炉后，焊接质量需要再次检查。",
    "description": "贴装完成，电路板连续通过回流焊炉。预热、升温、回流和冷却，让锡膏熔融并形成焊点。画面中的颜色用于说明温区变化，实际温度曲线必须按产品工艺确认。出炉后，焊接质量需要再次检查。",
    "durationSeconds": 18.918,
    "camera": {
      "position": [
        33.925,
        6,
        0.5
      ],
      "target": [
        30.925,
        1,
        -5.6
      ]
    }
  },
  {
    "id": "TOUR-10",
    "order": 10,
    "name": "AOI 外观检查",
    "kicker": "焊后质量关口",
    "zoneId": "Z5-AOI",
    "equipmentId": "SZ-PROD-009",
    "sopOrder": 6,
    "narration": "自动光学检查通过成像观察器件和焊点，辅助识别偏移、缺件及外观异常。发现疑点之后，需要复核、隔离与处置，不能把一次检测直接等同于产品放行。现在，我们拉开镜头，看看另一条贴装产线。",
    "description": "自动光学检查通过成像观察器件和焊点，辅助识别偏移、缺件及外观异常。发现疑点之后，需要复核、隔离与处置，不能把一次检测直接等同于产品放行。现在，我们拉开镜头，看看另一条贴装产线。",
    "durationSeconds": 18.548,
    "camera": {
      "position": [
        30.0,
        6,
        0.5
      ],
      "target": [
        27.0,
        1,
        -5.6
      ]
    }
  },
  {
    "id": "TOUR-11",
    "order": 11,
    "name": "第二条 SMT 产线",
    "kicker": "双线空间衔接",
    "zoneId": "SMT-2",
    "equipmentId": null,
    "sopOrder": null,
    "narration": "第二条贴装产线与第一条共同呈现图纸中的生产布局。这里的设备是图纸实例，资产编号仍需核实。两条线的演示动作展示连续送料与工位衔接，实际产能和生产任务，需要结合正式工单与设备数据确认。",
    "description": "第二条贴装产线与第一条共同呈现图纸中的生产布局。这里的设备是图纸实例，资产编号仍需核实。两条线的演示动作展示连续送料与工位衔接，实际产能和生产任务，需要结合正式工单与设备数据确认。",
    "durationSeconds": 19.055,
    "camera": {
      "position": [
        36,
        6,
        5
      ],
      "target": [
        33,
        1,
        -2.268
      ]
    }
  },
  {
    "id": "TOUR-12",
    "order": 12,
    "name": "缓存与收板",
    "kicker": "批次流转",
    "zoneId": "Z8-ASM",
    "equipmentId": "SZ-PROD-021",
    "sopOrder": null,
    "narration": "完成表面贴装后，板件通过缓存、收板和周转进入后续加工。缓存用于协调节拍，收板便于批次管理。产品需要哪些后续工序，由对应的工艺路线决定。接下来，我们走进插件段，观察另一类器件的装配。",
    "description": "完成表面贴装后，板件通过缓存、收板和周转进入后续加工。缓存用于协调节拍，收板便于批次管理。产品需要哪些后续工序，由对应的工艺路线决定。接下来，我们走进插件段，观察另一类器件的装配。",
    "durationSeconds": 19.805,
    "camera": {
      "position": [
        -2.0,
        6,
        5
      ],
      "target": [
        -5.0,
        1,
        -3.85
      ]
    }
  },
  {
    "id": "TOUR-13",
    "order": 13,
    "name": "DIP 插件",
    "kicker": "通孔器件装配",
    "zoneId": "Z6-DIP",
    "equipmentId": "SZ-PROD-011",
    "sopOrder": 7,
    "narration": "插件段承接通孔器件的装配。操作者或专用工装把器件引脚插入板孔，确认极性、方向和贴合状态。板件沿流水线向前移动，插好的引脚将在下一步完成焊接。请把目光转向波峰焊。",
    "description": "插件段承接通孔器件的装配。操作者或专用工装把器件引脚插入板孔，确认极性、方向和贴合状态。板件沿流水线向前移动，插好的引脚将在下一步完成焊接。请把目光转向波峰焊。",
    "durationSeconds": 17.196,
    "camera": {
      "position": [
        6.7,
        6,
        0.5999999999999996
      ],
      "target": [
        3.7,
        1,
        -5.7
      ]
    }
  },
  {
    "id": "TOUR-14",
    "order": 14,
    "name": "波峰焊",
    "kicker": "连续插件焊接",
    "zoneId": "Z7-WAVE",
    "equipmentId": "SZ-PROD-012",
    "sopOrder": 8,
    "narration": "波峰焊通过助焊剂、预热和焊接环节，让电路板底面的引脚接触流动的焊料波峰。剖面示意中，可以看到板件经过各段，以及波峰与板底的接触。重点是稳定输送、焊接充分，并控制桥连等缺陷。",
    "description": "波峰焊通过助焊剂、预热和焊接环节，让电路板底面的引脚接触流动的焊料波峰。剖面示意中，可以看到板件经过各段，以及波峰与板底的接触。重点是稳定输送、焊接充分，并控制桥连等缺陷。",
    "durationSeconds": 18.392,
    "camera": {
      "position": [
        16.65,
        6,
        0.5999999999999996
      ],
      "target": [
        13.65,
        1,
        -5.7
      ]
    }
  },
  {
    "id": "TOUR-15",
    "order": 15,
    "name": "波峰焊后检查",
    "kicker": "发现与复核",
    "zoneId": "Z7-WAVE",
    "equipmentId": "SZ-PROD-022",
    "sopOrder": 6,
    "narration": "波峰焊完成后，检查设备继续观察焊点外观。可疑位置需要人工复核，再决定是否返修。检测、复核与处置共同构成质量闭环。我们接着看看异常板件如何经过手工焊接与修整。",
    "description": "波峰焊完成后，检查设备继续观察焊点外观。可疑位置需要人工复核，再决定是否返修。检测、复核与处置共同构成质量闭环。我们接着看看异常板件如何经过手工焊接与修整。",
    "durationSeconds": 16.93,
    "camera": {
      "position": [
        16.65,
        6,
        0.5999999999999996
      ],
      "target": [
        13.65,
        1,
        -5.7
      ]
    }
  },
  {
    "id": "TOUR-16",
    "order": 16,
    "name": "手工焊接与返修",
    "kicker": "异常处置",
    "zoneId": "Z7-WAVE",
    "equipmentId": null,
    "sopOrder": 9,
    "narration": "手工焊接用于适用的补焊与返修工作。先定位问题，再按确认的工艺处理，避免反复加热损伤板件。处理完成还要复检，并保留问题与处置记录。质量闭环完成之后，产品继续进入装配与测试。",
    "description": "手工焊接用于适用的补焊与返修工作。先定位问题，再按确认的工艺处理，避免反复加热损伤板件。处理完成还要复检，并保留问题与处置记录。质量闭环完成之后，产品继续进入装配与测试。",
    "durationSeconds": 17.983,
    "camera": {
      "position": [
        16.65,
        6,
        0.5999999999999996
      ],
      "target": [
        13.65,
        1,
        -5.7
      ]
    }
  },
  {
    "id": "TOUR-17",
    "order": 17,
    "name": "整机装配",
    "kicker": "从板件到产品",
    "zoneId": "Z8-ASM",
    "equipmentId": "SZ-PROD-016",
    "sopOrder": null,
    "narration": "装配流水线把电路板、结构件和连接部件组合成产品。这里关注装配顺序、连接可靠性与防错检查。不同产品采用不同工艺路线，展示路线用于理解区域衔接。装配之后，软件与硬件也要建立正确对应。",
    "description": "装配流水线把电路板、结构件和连接部件组合成产品。这里关注装配顺序、连接可靠性与防错检查。不同产品采用不同工艺路线，展示路线用于理解区域衔接。装配之后，软件与硬件也要建立正确对应。",
    "durationSeconds": 18.296,
    "camera": {
      "position": [
        -2.0,
        6,
        5
      ],
      "target": [
        -5.0,
        1,
        -3.85
      ]
    }
  },
  {
    "id": "TOUR-18",
    "order": 18,
    "name": "烧录与版本核对",
    "kicker": "软件硬件协同",
    "zoneId": "Z8-COAT",
    "equipmentId": "SZ-PROD-017",
    "sopOrder": null,
    "narration": "烧录工位为适用产品写入对应程序，并核对型号、版本与设备身份。版本用错，同样会影响产品功能。完成烧录后，把程序信息和产品记录关联起来，再进入电气与功能测试。",
    "description": "烧录工位为适用产品写入对应程序，并核对型号、版本与设备身份。版本用错，同样会影响产品功能。完成烧录后，把程序信息和产品记录关联起来，再进入电气与功能测试。",
    "durationSeconds": 15.747,
    "camera": {
      "position": [
        15.25,
        6,
        5
      ],
      "target": [
        12.25,
        1,
        -2.05
      ]
    }
  },
  {
    "id": "TOUR-19",
    "order": 19,
    "name": "ICT 在线测试",
    "kicker": "电气连接检查",
    "zoneId": "Z8-COAT",
    "equipmentId": "SZ-PROD-036",
    "sopOrder": 11,
    "narration": "在线测试通过测试点检查电气连接和适用的元器件状态。动画里的探针接触板件，说明测试夹具如何建立检测通路。夹具、测试程序和产品版本要匹配，异常需要复核。随后，我们进一步验证产品功能。",
    "description": "在线测试通过测试点检查电气连接和适用的元器件状态。动画里的探针接触板件，说明测试夹具如何建立检测通路。夹具、测试程序和产品版本要匹配，异常需要复核。随后，我们进一步验证产品功能。",
    "durationSeconds": 18.893,
    "camera": {
      "position": [
        15.25,
        6,
        5
      ],
      "target": [
        12.25,
        1,
        -2.05
      ]
    }
  },
  {
    "id": "TOUR-20",
    "order": 20,
    "name": "FCT 功能测试",
    "kicker": "功能验证",
    "zoneId": "Z8-COAT",
    "equipmentId": "SZ-PROD-037",
    "sopOrder": 10,
    "narration": "功能测试模拟适用的输入、输出与通信场景，检查产品是否按要求工作。它与在线电气测试互相补充。测试结果要关联到具体产品，失败、复测和最终判断分别记录，形成可追溯的验证过程。",
    "description": "功能测试模拟适用的输入、输出与通信场景，检查产品是否按要求工作。它与在线电气测试互相补充。测试结果要关联到具体产品，失败、复测和最终判断分别记录，形成可追溯的验证过程。",
    "durationSeconds": 18.276,
    "camera": {
      "position": [
        15.25,
        6,
        5
      ],
      "target": [
        12.25,
        1,
        -2.05
      ]
    }
  },
  {
    "id": "TOUR-21",
    "order": 21,
    "name": "清洁与三防涂覆",
    "kicker": "表面保护",
    "zoneId": "Z8-COAT",
    "equipmentId": "SZ-PROD-023",
    "sopOrder": null,
    "narration": "按产品工艺需要，板件进入清洁、涂覆与固化等环节。三防涂覆为适用板件增加保护，重点关注涂覆区域、禁涂位置和覆盖状态。具体参数遵循确认的工艺文件，不能用演示画面替代实际工艺验证。",
    "description": "按产品工艺需要，板件进入清洁、涂覆与固化等环节。三防涂覆为适用板件增加保护，重点关注涂覆区域、禁涂位置和覆盖状态。具体参数遵循确认的工艺文件，不能用演示画面替代实际工艺验证。",
    "durationSeconds": 19.755,
    "camera": {
      "position": [
        15.25,
        6,
        5
      ],
      "target": [
        12.25,
        1,
        -2.05
      ]
    }
  },
  {
    "id": "TOUR-22",
    "order": 22,
    "name": "X 射线与分板",
    "kicker": "补充检查与加工",
    "zoneId": "Z8-COAT",
    "equipmentId": "SZ-PROD-031",
    "sopOrder": null,
    "narration": "同一区域还配置了射线检查、分板与清洗设备。射线检查能够辅助观察部分外观难以直接看到的焊接结构；分板则把适用的拼板分离。哪些产品使用这些环节，应根据产品路线与检验要求选择。",
    "description": "同一区域还配置了射线检查、分板与清洗设备。射线检查能够辅助观察部分外观难以直接看到的焊接结构；分板则把适用的拼板分离。哪些产品使用这些环节，应根据产品路线与检验要求选择。",
    "durationSeconds": 17.284,
    "camera": {
      "position": [
        15.25,
        6,
        5
      ],
      "target": [
        12.25,
        1,
        -2.05
      ]
    }
  },
  {
    "id": "TOUR-23",
    "order": 23,
    "name": "包装与打包",
    "kicker": "完成生产流转",
    "zoneId": "Z8-ASM",
    "equipmentId": "SZ-PROD-042",
    "sopOrder": null,
    "narration": "产品完成适用的检验与放行后，进入包装和打包环节。核对型号、数量、标签与附件，再形成交付记录。至此，制造主线完成。接下来，我们走进实验室，了解产品验证的另一部分能力。",
    "description": "产品完成适用的检验与放行后，进入包装和打包环节。核对型号、数量、标签与附件，再形成交付记录。至此，制造主线完成。接下来，我们走进实验室，了解产品验证的另一部分能力。",
    "durationSeconds": 17.206,
    "camera": {
      "position": [
        -2.0,
        6,
        5
      ],
      "target": [
        -5.0,
        1,
        -3.85
      ]
    }
  },
  {
    "id": "TOUR-24",
    "order": 24,
    "name": "老化与高低温试验",
    "kicker": "环境适应性",
    "zoneId": "LAB-AGING",
    "equipmentId": "SZ-INSP-066",
    "sopOrder": null,
    "narration": "环境试验区域配置恒温恒湿试验箱与高温老化设备，用于适用产品的环境验证。温度、湿度、持续时间和运行条件，都需要依据确认的试验方案设置。关注的不只是能否启动，更是试验过程中的状态与结果。",
    "description": "环境试验区域配置恒温恒湿试验箱与高温老化设备，用于适用产品的环境验证。温度、湿度、持续时间和运行条件，都需要依据确认的试验方案设置。关注的不只是能否启动，更是试验过程中的状态与结果。",
    "durationSeconds": 19.065,
    "camera": {
      "position": [
        -2.0,
        6,
        -8.35
      ],
      "target": [
        -5.0,
        1,
        -16.85
      ]
    }
  },
  {
    "id": "TOUR-25",
    "order": 25,
    "name": "防水实验室",
    "kicker": "防护能力验证",
    "zoneId": "LAB-WATER",
    "equipmentId": "SZ-INSP-076",
    "sopOrder": null,
    "narration": "这里是防水实验室，配置对应的防水试验箱。通过规定的试验条件，观察适用产品的防护表现。设备能力并不等于所有产品都具备相同防护等级，最终结论要回到具体型号、试验方法和正式报告。",
    "description": "这里是防水实验室，配置对应的防水试验箱。通过规定的试验条件，观察适用产品的防护表现。设备能力并不等于所有产品都具备相同防护等级，最终结论要回到具体型号、试验方法和正式报告。",
    "durationSeconds": 16.513,
    "camera": {
      "position": [
        -2.0,
        6,
        -15.350000000000001
      ],
      "target": [
        -5.0,
        1,
        -21.8625
      ]
    }
  },
  {
    "id": "TOUR-26",
    "order": 26,
    "name": "通信测试区",
    "kicker": "连接与传输",
    "zoneId": "LAB-COM",
    "equipmentId": "SZ-INSP-061",
    "sopOrder": null,
    "narration": "通信测试区配置通信制式、网络功能、以太网流量与频谱等测试设备。针对不同产品，可以开展对应的连接与传输验证。把通信性能与产品的实际使用场景联系起来，才能让测试更有针对性。",
    "description": "通信测试区配置通信制式、网络功能、以太网流量与频谱等测试设备。针对不同产品，可以开展对应的连接与传输验证。把通信性能与产品的实际使用场景联系起来，才能让测试更有针对性。",
    "durationSeconds": 16.928,
    "camera": {
      "position": [
        1.25,
        6,
        -18.375
      ],
      "target": [
        -1.75,
        1,
        -26.375
      ]
    }
  },
  {
    "id": "TOUR-27",
    "order": 27,
    "name": "通用测试工作台",
    "kicker": "基础测量与分析",
    "zoneId": "LAB-BENCH",
    "equipmentId": "SZ-INSP-054",
    "sopOrder": null,
    "narration": "通用测试工作台汇集示波器、波形发生器、功率与绝缘测量仪器，以及显微镜和量具。它们支持研发分析、故障定位和检验测量。正确的测量方法、仪器状态和记录，是得到可信结论的重要基础。",
    "description": "通用测试工作台汇集示波器、波形发生器、功率与绝缘测量仪器，以及显微镜和量具。它们支持研发分析、故障定位和检验测量。正确的测量方法、仪器状态和记录，是得到可信结论的重要基础。",
    "durationSeconds": 18.149,
    "camera": {
      "position": [
        0.10000000000000009,
        6,
        -24.375
      ],
      "target": [
        -2.9,
        1,
        -33.4625
      ]
    }
  },
  {
    "id": "TOUR-28",
    "order": 28,
    "name": "EMC 抗扰度实验室",
    "kicker": "可靠性验证与收束",
    "zoneId": "LAB-EMC",
    "equipmentId": "SZ-INSP-048",
    "sopOrder": null,
    "narration": "最后，我们来到抗扰度实验室。浪涌、静电、瞬变、射频与电压跌落等设备，为适用产品提供对应的抗扰度验证手段。从入厂准备到制造，再到实验室验证，每一个环节都与产品质量相连。感谢参观汇铭生产基地，欢迎继续点击工序，深入了解它的工作原理！",
    "description": "最后，我们来到抗扰度实验室。浪涌、静电、瞬变、射频与电压跌落等设备，为适用产品提供对应的抗扰度验证手段。从入厂准备到制造，再到实验室验证，每一个环节都与产品质量相连。感谢参观汇铭生产基地，欢迎继续点击工序，深入了解它的工作原理！",
    "durationSeconds": 24.104,
    "camera": {
      "position": [
        -3.8,
        6,
        -18.375
      ],
      "target": [
        -6.8,
        1,
        -30.4625
      ]
    }
  }
];

export const PUBLIC_METRICS: PublicMetric[] = [
  { value: '44.3m', label: '图纸生产厅净宽' },
  { value: '76台', label: '台账设备' },
  { value: '11道', label: '登记工序' },
  { value: '0528', label: '施工图布局基准' },
];

export const GOVERNMENT_THEMES: GovernmentTheme[] = [
  { eyebrow: '01', title: '基地建设', description: '以三维场景呈现空间布局、生产主线与检测区域。' },
  { eyebrow: '02', title: '产线能力', description: '串联 SMT、DIP、装配、测试与包装环节，展示完整工艺路径。' },
  { eyebrow: '03', title: '质量工艺', description: '通过 AOI、FCT、ICT 等节点说明过程检测与质量控制基础。' },
  { eyebrow: '04', title: '数字化基础', description: '设备实例具备独立编号、位置、工序与三维交互信息。' },
];

export function getTourStop(index: number): TourStop {
  return TOUR_STOPS[Math.max(0, Math.min(Number.isFinite(index) ? Math.trunc(index) : 0, TOUR_STOPS.length - 1))];
}

export function getTourStopForEquipment(equipmentId: string): TourStop | null {
  return TOUR_STOPS.find((stop) => stop.equipmentId === equipmentId) ?? null;
}
