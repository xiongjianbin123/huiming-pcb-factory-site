# 离线 3D 重建管线（photo → GLB）

智能生产基地三维网站把"实物照片 → 3D 模型 → 嵌入场景"做成 **离线管线 + 应用内 GLB 优先 / 程序化兜底**的两层架构。本目录是管线的全部代码与脚本。

---

## 为什么有这个管线

当前 `app/public/models/equipment/` 是空目录，76 台设备全部由 `app/src/three/factoryMeshes.ts` 程序化生成（PBR 体块 + 品牌色）。兄弟目录 `/Users/xiongjianbin/MAC-400G/项目资料/自研硬件项目/小洲云/小洲云照片/` 有 13 张 iPhone 实拍照片（2025-07-17，单角度纪实照）。这些照片在 Phase 3 已用于修正程序化外观，但**从未用于 3D 重建**。

**目标**：把照片变成 GLB，按需替换程序化体块，逐步提升视觉真实度。

## ⚠️ 重要约束

| 维度 | 实际状态 |
|---|---|
| **官方 SAM3D** | `facebook/sam-3d-objects`，**Apple Silicon MPS 不支持**；需 Linux + NVIDIA ≥32GB VRAM + CUDA 12.6+；HF 模型卡明确"isn't deployed by any Inference Provider"（无 API） |
| **当前 backend** | **Abstract3D（封装 TripoSR）**——Mac MPS 验证通过、MIT 许可、无需 mask、可选 `mirror_symmetry` 补背面 |
| **Backend 可插拔** | `triposr`（默认）/ `sam3d-mlx`（占位）/ `cloud-sam3d`（占位）；实现细节见 `sam3d_pipeline/reconstruct.py` |

---

## 快速开始

### 1. 安装 Python 依赖

```bash
cd app/scripts/offline3d
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

### 2. 安装 TripoSR / abstract3d

```bash
.venv/bin/pip install abstract3d
# TripoSR 权重会在首次推理时自动下载（≈2GB），建议提前 cache 到 ~/.cache/huggingface
```

### 3. 安装 gltf-transform（可选但强烈推荐）

用于后处理（减面 / 纹理压缩 / 清理），不装也能跑但 GLB 偏大：

```bash
# 任选其一
brew install gltf-transform
# 或
npm install -g @gltf-transform/cli
```

### 4. 准备照片

把 13 张照片复制到 `inputs/`：

```bash
cp "/Users/xiongjianbin/MAC-400G/项目资料/自研硬件项目/小洲云/小洲云照片/"*.jpeg inputs/
```

> 注意 `IMG_7200.jpeg` 与 `IMG_7200 (1).jpeg` 字节相同，去重保留一张。

### 5. 准备 job_manifest.json

`jobs/job_manifest.json` 维护"照片 → 设备 ID → 尺寸/朝向"的映射。字段：

```json
{
  "id": "IMG_6496",
  "photo_path": "/abs/path/to/IMG_6496.jpeg",
  "equipment_id": "SZ-PROD-002",
  "level": "A",
  "size_m": [1.14, 1.36, 1.5],
  "rotation_y_deg": 0,
  "notes": "德森 DSP-1008 锡膏印刷机"
}
```

### 6. dry-run 校验

```bash
.venv/bin/python bin/run_pipeline.py --dry-run
```

只检查 manifest 与 photo_path，不真跑 AI。

### 7. 跑 spike（先 5 台）

```bash
.venv/bin/python bin/run_pipeline.py --only IMG_6496,IMG_6497,IMG_7190,IMG_7191,IMG_7200
```

每台产出（写到 `out/<id>/`）：
- `raw/` 目录：abstract3d 的原始输出
- `normalized.glb`：按 sizeM 缩放 + 落地 + 朝向
- `final.glb`：后处理后（焊接 / 减面 / KTX2）
- `report.json`：校验报告
- 同时复制到 `app/public/models/equipment/<equipment_id>.glb`

### 8. 校验单台

```bash
.venv/bin/python bin/inspect_glb.py app/public/models/equipment/sz-prod-002.glb \
  --size-m 1.14 1.36 1.5 --level A
```

打印校验报告（三角面、尺寸偏差、watertight、纹理格式）。

---

## 完整工作流

```
inputs/*.jpeg
   │
   ▼ reconstruct.py (backend=triposr, abstract3d CLI)
raw/<id>.glb                        ← AI 原始输出（不可控大小）
   │
   ▼ normalize.py
normalized.glb                      ← 按 sizeM 缩放、y=0 落地、Z 朝前
   │
   ▼ postprocess.py (gltf-transform)
final.glb                           ← 焊接 / 减面 / KTX2 / 清理
   │
   ▼ validate.py
report.json                         ← 校验报告（PASS / WARN）
   │
   ▼ 复制到
app/public/models/equipment/<eq_id>.glb
   │
   ▼ manifest.py 回写
app/public/data/equipment.json      ← 加 assetPath / assetMeta 字段
```

---

## 校验判据（spike 通过门槛）

| 检查 | 阈值 | 失败处理 |
|---|---|---|
| 三角面 ≤ 预算（A 30k / B 8k / C 1.5k） | 严格 | simplify 重跑（自动） |
| 尺寸偏差 ≤ 5% | 警告 | 检查 sizeM 字段是否正确 |
| y_min ≈ 0 | ±5cm | 检查 AI 输出朝向 |
| watertight ≥ 0.85 | 警告 | 视觉上看背面 |
| 纹理 KTX2 或 PNG/JPEG | 强制 | 装 gltf-transform 重跑 |
| 通过率 ≥ 4/5 | spike 通过门槛 | 启动环拍 + A 级 13 台 |

---

## 故障排查

| 现象 | 原因 | 处理 |
|---|---|---|
| `abstract3d: command not found` | 未安装 | `.venv/bin/pip install abstract3d` |
| `HF token required` | TripoSR 首次下载模型卡 | `huggingface-cli login` |
| `Out of memory` | 256 分辨率太高 | 改 `mc_resolution: 128` 或 `--device cpu` |
| GLB 三角面超预算 5x | AI 输出 marching cubes 网格过密 | 调小 `mc_resolution` |
| GLB 严重扁/拉伸 | AI 推断了错误的朝向 | `mirror_symmetry` 不适用，加 `--texture-reference-image` |
| 纹理路径丢失 | postprocess 没装 gltf-transform | 装好 `gltf-transform` 重跑 |
| 启动时报 `gltf-transform not in PATH` | 见上 | 同上 |

---

## 端到端验证（前端集成后）

1. **GLB 已落盘**：`ls app/public/models/equipment/` 应有对应 `<equipment_id>.glb`
2. **manifest 已回填**：`grep assetPath app/public/data/equipment.json` 应有非空记录
3. **启动应用**：`cd app && npm run dev`
4. **视觉确认**：浏览器进入，导航到对应设备；应该看到 GLB 静态模型替代了程序化体块
5. **交互确认**：点击/悬停设备，仍能弹出 `EquipmentCard`
6. **降级演练**：把 `equipment.json` 中某条 `assetPath` 改成 `/nope.glb`，刷新页面 → 该台设备应自动回退到程序化几何，console 出现 warn

---

## 后续路线

- spike 通过 → 扩展到 A 级 13 台
- 启动环拍（按设计文档 §5.3）→ 升级到 SAM3D-MLX（需要 mask）
- 拿到 Linux+NVIDIA 后 → 切到官方 SAM3D
- UI 联动：设备信息卡加"切换 3D / 实拍照片" tab
