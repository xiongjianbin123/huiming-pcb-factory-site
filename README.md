# 小洲云艺术创意园 2F · SMT 智能生产基地三维可视化平台

> **广州汇铭智能装备有限公司** 位于 **小洲云艺术创意园 2 层** 的 SMT 智能生产基地的 Web 端三维可视化系统。
> 一套底座，三种模式：对外展示 / 对内管理 / 对上汇报。

---

## 🎯 项目特点

- **真实工厂数据**：所有 76 台设备、11 道工序、16 个区域均来自《固定资产台账-0716.xlsx》与施工图 0527 的真实数据
- **写真 3D 视觉**：PBR 材质 + 工厂光照 + 工矿灯阵列 + 设备细节（控制面板、警示条、Logo 牌、散热口、信号灯、支腿）
- **三种模式共用一套数据**：展示 / 管理 / 汇报 UI 不同，但模型与数据完全一致
- **极致查询**：每台设备点开信息卡显示品牌、型号、供应商、采购时间、批次、SOP 编号、上下游、配套手册/校准证/合同 PDF 索引

## 📍 厂区真实信息

| 项 | 真实值 |
|---|---|
| 公司全称 | 广州汇铭智能装备有限公司 |
| 工厂地址 | 小洲云艺术创意园 2 层（租赁） |
| 厂区面积 | ~380 ㎡（生产车间 + EMC 实验室 + 物料库 + 治具存放室 + 配电房 + 更衣室） |
| 总设备数 | **76 台**（生产 42 + 检验 34） |
| 主设备品牌 | 雅马哈 YS12 / HELLER 1809EXL / 德森 DSP-1008 / R&S CMW100 / 上海索莘 EMC 测试仪 / 普源 DSA875 等 |
| 工艺流程 | H-SOP-01 ~ H-SOP-11 共 11 道 SMT 工序 |
| 合同编号 | X25-026-J-HMZN（南方电网 2025 年度小洲云产线、实验设备建设） |

## 🚀 快速开始

```bash
cd app
pnpm install
pnpm run dev          # http://localhost:5173
```

打开浏览器后：
- 默认进入 **展示模式**，自动加载真实工厂数据
- 用鼠标拖拽 / 滚轮缩放 / 右键平移 查看 3D 场景
- 按 **F** 切换到第一人称漫游（WASD 移动，Shift 加速）
- 双击设备 → 自动飞行定位
- 点击设备 → 右侧弹出信息卡（品牌/型号/SOP/配套 PDF）

## 🛠 操作键位

| 键 | 作用 |
|---|---|
| **W/A/S/D** 或 **方向键** | 第一人称前后左右移动 |
| **空格 / E** | 上升 |
| **Q** | 下降 |
| **Shift** | 加速 |
| **F** | 切换第一人称 / 自由轨道 |
| **Esc** | 退出第一人称 / 关闭信息卡 |

## 📂 项目结构

```
app/
├── scripts/
│   └── extract-factory-data.py     # 从 xlsx + 施工图 自动生成 JSON
├── public/
│   ├── data/
│   │   ├── equipment.json          # 76 台设备（自动生成）
│   │   ├── zones.json              # 16 个区域（自动生成）
│   │   ├── sops.json               # 11 道工序（自动生成）
│   │   └── scene-config.json       # 场景配置
│   └── manuals-index.json          # 真实 PDF 索引（自动生成）
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── components/
│   │   ├── TopBar.tsx              # 顶栏（公司名 + 模式切换 + 设备数 + FPS）
│   │   ├── SidePanel.tsx           # 侧栏（区域 / 搜索 / 工序 / 分类 / 图层）
│   │   ├── EquipmentCard.tsx       # 设备信息卡（极致详情）
│   │   ├── ReportBar.tsx           # 汇报模式工序条
│   │   ├── MiniMap.tsx             # 小地图
│   │   ├── ShareControls.tsx       # 截图 / 分享
│   │   ├── AuthGate.tsx            # 管理/汇报模式登录
│   │   ├── LoadingScreen.tsx
│   │   └── ErrorBoundary.tsx
│   ├── three/
│   │   ├── SceneCanvas.tsx         # R3F Canvas
│   │   ├── SceneLighting.tsx       # 工厂光照（主光 + 环境 + 半球 + 补光）
│   │   ├── SceneRoot.tsx           # 主场景（厂房壳 + 区域 + 设备）
│   │   ├── CameraRig.tsx           # OrbitControls + 飞行 tween
│   │   ├── FactoryCollision.tsx    # 第一人称 + AABB 碰撞
│   │   ├── factoryMeshes.ts        # 真实工厂几何（外壳/区域/设备体块）
│   │   ├── materials.ts            # PBR 材质库
│   │   └── coords.ts               # 坐标工具
│   ├── store/
│   │   ├── appStore.ts             # Zustand 主 store
│   │   └── realtimeStore.ts        # 实时数据 Mock（WS）
│   ├── data/
│   │   ├── types.ts                # 数据契约
│   │   └── loader.ts
│   ├── utils/
│   │   ├── perfMonitor.ts
│   │   ├── share.ts
│   │   └── device.ts
│   └── styles/
│       ├── global.css
│       └── layout.css
└── docs/
    ├── 部署运维手册.md
    ├── 二次开发说明.md
    ├── 二期数据对接说明.md
    └── 模型资产命名与替换指南.md
```

## 🔄 重新生成真实数据

如果固定资产台账 / 施工图 / SOP 有更新，重新跑一次 extractor：

```bash
python3 scripts/extract-factory-data.py
```

会自动刷新 `public/data/*.json` 和 `public/manuals-index.json`。

## 🎬 三种模式

| 模式 | 受众 | 默认相机 | 特色功能 |
|---|---|---|---|
| **展示** | 客户参观、招商 | 俯视全景 | 第一人称漫游、截图分享 |
| **管理** | 内部生产管理 | 正交俯视 | 工段色块、设备编号搜索、图层显隐 |
| **汇报** | 政府检查、汇报 | 工艺序列视角 | SOP-01..11 工序逐段高亮、设备清单展示 |

切换方式：顶栏中部按钮 / URL `?mode=display|admin|report`

## ⚠ 已知限制（一期未做）

- 真实 GLB 模型未到位：目前设备用程序化 PBR 体块 + 品牌色（精度 ±5%，后续替换 GLB）
- 实时数据通道：仅 Mock（每秒 3s 一帧），二期对接 MOM 系统见 `docs/二期数据对接说明.md`
- VR/AR / 多语言：不在本期范围

## 📜 版权

源数据来自 **广州汇铭智能装备有限公司** 自有工厂的固定资产台账与施工图。
软件代码归建设方所有，可自由修改。
