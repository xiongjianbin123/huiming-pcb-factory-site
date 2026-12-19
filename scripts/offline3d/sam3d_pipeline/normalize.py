"""归一化 GLB：按 eq.sizeM 缩放、落地 y=0、Z 正朝前"""
from __future__ import annotations

import logging
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import trimesh

logger = logging.getLogger("sam3d-pipeline.normalize")


@dataclass
class NormalizeResult:
    output_path: Path
    original_bounds: tuple[float, float, float]  # (x, y, z) 米
    final_bounds: tuple[float, float, float]
    scale: float
    rotation_deg: float  # 绕 Y 轴


def normalize_glb(
    src: Path,
    dst: Path,
    size_m: tuple[float, float, float],
    rotation_y_deg: float = 0.0,
) -> NormalizeResult:
    """读取 src GLB，按 sizeM 反算缩放，平移使底面 y=0，绕 Y 旋转 rotation_y_deg，保存到 dst。

    假设：
    - AI 输出已经大致站立（Y 是高度轴）
    - 操作面朝向 +Z（设计文档 G-05），rotation_y_deg 是设备图上的 Y 旋转
    """
    mesh_or_scene = trimesh.load(str(src), force="scene")
    scene = mesh_or_scene if isinstance(mesh_or_scene, trimesh.Scene) else trimesh.Scene(mesh_or_scene)

    # 合并所有几何计算整体 bounds
    bounds_before = scene.bounds  # (2, 3) [[minx,miny,minz],[maxx,maxy,maxz]]
    extent_before = bounds_before[1] - bounds_before[0]
    logger.debug("[normalize] raw extent (m): %s", extent_before.tolist())

    # 整体缩放：找到 sizeM 中与原始 extent 最匹配的轴，反算统一缩放系数
    # （AI 输出可能 X/Y/Z 比例不固定，但只要整体缩放到匹配最长边即可）
    target_extent = np.array(size_m, dtype=float)
    # 用最长轴反算 scale（避免选错轴导致过拉伸）
    raw_max = float(extent_before.max())
    target_max = float(target_extent.max())
    if raw_max <= 0:
        raise ValueError(f"degenerate bounds in {src}: {extent_before}")
    scale = target_max / raw_max
    # 检查是否仍然在容差内（不依赖单轴等比缩放，但记录下来给 validate）
    scaled_extent = extent_before * scale
    logger.debug(
        "[normalize] scale=%.4f (raw_max=%.3f → target_max=%.3f), scaled extent=%s",
        scale, raw_max, target_max, scaled_extent.tolist(),
    )

    # 应用变换矩阵：先缩放 → 再绕 Y 旋转 → 再平移使底面 y=0
    # 注意：旋转只绕 Y 轴，不动 Y 维度
    rad = np.deg2rad(rotation_y_deg)
    cos_r, sin_r = np.cos(rad), np.sin(rad)
    rot_y = trimesh.transformations.rotation_matrix(rad, [0, 1, 0])
    scale_mat = trimesh.transformations.scale_matrix(scale, origin=[0, 0, 0])
    composed = trimesh.transformations.concatenate_matrices(scale_mat, rot_y)
    scene.apply_transform(composed)

    # 重新计算 bounds → 平移使 y_min = 0
    bounds_after = scene.bounds
    y_min = float(bounds_after[0, 1])
    scene.apply_translation([0, -y_min, 0])
    final_bounds = scene.bounds[1] - scene.bounds[0]
    logger.info(
        "[normalize] %s → scale=%.4f rot=%.1f° final bounds=%s (target %s)",
        src.name, scale, rotation_y_deg, final_bounds.tolist(), list(size_m),
    )

    dst.parent.mkdir(parents=True, exist_ok=True)
    scene.export(str(dst))

    return NormalizeResult(
        output_path=dst,
        original_bounds=tuple(extent_before.tolist()),
        final_bounds=tuple(final_bounds.tolist()),
        scale=scale,
        rotation_deg=rotation_y_deg,
    )
