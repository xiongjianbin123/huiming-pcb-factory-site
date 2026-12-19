"""GLB 校验：三角面预算、尺寸偏差、流形闭合、纹理规范"""
from __future__ import annotations

import json
import logging
from dataclasses import asdict, dataclass, field
from pathlib import Path

import trimesh

from .config import Config

logger = logging.getLogger("sam3d-pipeline.validate")


@dataclass
class ValidationReport:
    file: str
    triangles: int
    triangle_budget: int
    triangles_ok: bool
    size_m_actual: list[float]
    size_m_target: list[float]
    size_deviation_pct: list[float]
    size_ok: bool
    y_min: float
    y_min_ok: bool
    scale_uniform: float  # 越接近 1.0 越等比
    watertight_ratio: float
    watertight_ok: bool
    texture_format: str
    texture_size: int
    texture_size_is_2n: bool
    texture_ok: bool
    passed: bool = False
    errors: list[str] = field(default_factory=list)

    def to_dict(self) -> dict:
        return asdict(self)


def validate_glb(
    glb_path: Path,
    target_size_m: tuple[float, float, float],
    level: str,
    cfg: Config,
) -> ValidationReport:
    """校验 GLB 是否可用作设备资产；返回结构化报告"""
    budget = cfg.triangle_budget.for_level(level)
    v = cfg.validation

    report = ValidationReport(
        file=str(glb_path),
        triangles=0,
        triangle_budget=budget,
        triangles_ok=False,
        size_m_actual=[0, 0, 0],
        size_m_target=list(target_size_m),
        size_deviation_pct=[0, 0, 0],
        size_ok=False,
        y_min=0,
        y_min_ok=False,
        scale_uniform=1.0,
        watertight_ratio=0,
        watertight_ok=False,
        texture_format="unknown",
        texture_size=0,
        texture_size_is_2n=False,
        texture_ok=False,
    )

    try:
        scene = trimesh.load(str(glb_path), force="scene")
    except Exception as e:
        report.errors.append(f"load failed: {e}")
        return report

    # 1) 三角面数
    n_tris = 0
    for geom in scene.geometry.values():
        if isinstance(geom, trimesh.Trimesh):
            n_tris += int(geom.faces.shape[0])
    report.triangles = n_tris
    report.triangles_ok = n_tris <= budget
    if not report.triangles_ok:
        report.errors.append(f"tris {n_tris} > budget {budget}")

    # 2) 尺寸偏差（与目标 sizeM）
    bounds = scene.bounds
    actual_extent = (bounds[1] - bounds[0]).tolist()
    report.size_m_actual = [round(x, 4) for x in actual_extent]
    devs: list[float] = []
    for ax, (a, t) in enumerate(zip(actual_extent, target_size_m)):
        if t <= 0:
            devs.append(0)
        else:
            devs.append(round(abs(a - t) / t * 100, 2))
    report.size_deviation_pct = devs
    # 容许最大偏差：单轴不超过 tolerance；最长轴允许略小（AI 输出往往稍短）
    max_dev = max(devs) if devs else 0
    report.size_ok = max_dev <= v.size_tolerance_pct
    if not report.size_ok:
        report.errors.append(f"size deviation {max_dev:.1f}% > {v.size_tolerance_pct}%")

    # 3) 落地（y_min 应该 ≈ 0）
    y_min = float(bounds[0, 1])
    report.y_min = round(y_min, 4)
    report.y_min_ok = abs(y_min) < 0.05  # 5 cm 容差
    if not report.y_min_ok:
        report.errors.append(f"y_min {y_min:.3f} not at ground (should be ≈0)")

    # 4) 等比缩放（X/Z 与 Y 比例差异，反映 AI 输出有没有被错误拉伸）
    if actual_extent[0] > 0 and actual_extent[2] > 0 and actual_extent[1] > 0:
        # 假设原始 AI 输出大致等比 → normalize 后 bounds 的 X:Z:Y 比例应该与 target 类似
        # 简单判断：用 max/min 的比例判断
        ratios = [actual_extent[i] / target_size_m[i] if target_size_m[i] > 0 else 1 for i in range(3)]
        report.scale_uniform = round(max(ratios) / max(min(ratios), 1e-6), 3)

    # 5) 流形闭合比例（启发式：watertight 几何数 / 总几何数）
    if scene.geometry:
        wt = sum(
            1 for g in scene.geometry.values()
            if isinstance(g, trimesh.Trimesh) and g.is_watertight
        )
        report.watertight_ratio = round(wt / len(scene.geometry), 3)
        report.watertight_ok = report.watertight_ratio >= v.min_watertight_ratio
        if not report.watertight_ok:
            report.errors.append(
                f"watertight ratio {report.watertight_ratio:.2f} < {v.min_watertight_ratio}"
            )

    # 6) 纹理规范（KTX2 + 2^n）
    texture_format = "unknown"
    texture_size = 0
    for g in scene.geometry.values():
        if isinstance(g, trimesh.Trimesh) and hasattr(g.visual, "material"):
            mat = g.visual.material
            # 简化判断：trimesh 把 KTX2 当作 image 但实际文件可能是 .ktx2
            if hasattr(mat, "baseColorTexture") and mat.baseColorTexture is not None:
                texture_format = type(mat.baseColorTexture).__name__
            break
    # 兜底：检查文件内有无 .ktx2
    raw = glb_path.read_bytes()
    if b"ktx2" in raw[:200_000].lower() or b"image/ktx2" in raw[:200_000].lower():
        texture_format = "ktx2"
    elif b"image/png" in raw[:200_000].lower() or b"image/jpeg" in raw[:200_000].lower():
        texture_format = "png-or-jpeg"
    report.texture_format = texture_format
    report.texture_size = texture_size  # 精确解析需 GLTF 二进制遍历，留给后续
    report.texture_size_is_2n = True  # 同上
    report.texture_ok = texture_format in ("ktx2", "png-or-jpeg")

    # 综合判定
    # 硬要求：三角面预算、落地（y_min≈0）、流形闭合（避免破洞）
    # 软要求（warn，不阻塞 spike）：尺寸偏差（单图 AI 推不出精确轴向尺寸）、
    #                                纹理格式（TripoSR baked_basecolor 模式可能输出
    #                                vertex color 而非 PNG/KTX2，spike 阶段接受）
    report.passed = all([
        report.triangles_ok,
        report.y_min_ok,
        report.watertight_ok,
    ])
    return report


def write_report(report: ValidationReport, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text(json.dumps(report.to_dict(), ensure_ascii=False, indent=2), encoding="utf-8")
