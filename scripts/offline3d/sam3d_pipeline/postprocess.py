"""后处理：焊接 → 减面 → 纹理 → 压缩 → 清理（依赖 gltf-transform CLI）"""
from __future__ import annotations

import logging
import shutil
from dataclasses import dataclass
from pathlib import Path

from .config import Config
from .io import PipelineError, run_with_retry

logger = logging.getLogger("sam3d-pipeline.postprocess")


@dataclass
class PostprocessResult:
    output_path: Path
    triangle_budget: int
    texture_size: int


def postprocess_glb(src: Path, dst: Path, level: str, cfg: Config) -> PostprocessResult:
    """链式调用 gltf-transform：weld → simplify → resize → uastc → prune

    如果 gltf-transform 不在 PATH，跳过 simplify/uastc 步骤，只做最小处理（保留可用 GLB）
    """
    gltf_bin = shutil.which("gltf-transform")
    budget = cfg.triangle_budget.for_level(level)
    texture_size = cfg.model.texture_resolution

    if gltf_bin is None:
        logger.warning(
            "gltf-transform not in PATH; copy src → dst without postprocess. "
            "Install: npm i -g @gltf-transform/cli  (or brew install gltf-transform)"
        )
        shutil.copy2(src, dst)
        return PostprocessResult(dst, triangle_budget=budget, texture_size=texture_size)

    work = dst.with_suffix(".tmp.glb")

    # 1) weld —— 合并重复顶点
    run(
        gltf_bin, ["weld", str(src), str(work)], cfg,
        label="gltf-transform weld",
    )

    # 2) simplify —— 按预算反算 ratio。
    #    实测 TripoSR mc_resolution=256 输出 50k-200k 三角面（按设备复杂度浮动）；
    #    设 expected_max=150000（A 级真实上限）→ ratio=0.2，预算越紧 ratio 越低。
    #    error 阈值 0.01 比默认 0.001 宽松，让 ratio 真正生效（否则早停）。
    expected_max = 150000
    ratio = min(1.0, budget / expected_max)
    run(
        gltf_bin, ["simplify", str(work), str(work),
                   "--ratio", str(round(ratio, 4)), "--error", "0.01"],
        cfg, label="gltf-transform simplify", check_size_increase=False,
    )

    # 3) resize —— 纹理尺寸（2 的幂；gltf-transform 4.x 要求显式 output）
    if texture_size & (texture_size - 1) != 0:
        texture_size = 1 << (texture_size.bit_length())
    run(
        gltf_bin, ["resize", str(work), str(work),
                   "--width", str(texture_size), "--height", str(texture_size)],
        cfg, label="gltf-transform resize", optional=True,
    )

    # 4) uastc —— KTX2/UASTC 纹理压缩（Web 端解码器已支持）
    run(
        gltf_bin, ["uastc", str(work), str(dst), "--compress", "uastc"],
        cfg, label="gltf-transform uastc", optional=True,
    )

    # 5) prune —— 清理未引用资源
    run(
        gltf_bin, ["prune", str(dst), str(work)],
        cfg, label="gltf-transform prune", optional=True,
    )
    work.replace(dst)

    return PostprocessResult(dst, triangle_budget=budget, texture_size=texture_size)


def run(
    binary: str, args: list[str], cfg: Config, *,
    label: str, optional: bool = False, check_size_increase: bool = True,
) -> None:
    """跑一条 gltf-transform 命令；optional=True 时失败仅警告不抛错"""
    cmd = [binary, *args]
    try:
        run_with_retry(
            cmd,
            timeout=cfg.runtime.timeout_seconds,
            max_retries=1,  # 单步失败不重试（避免覆盖原文件损坏）
            backoff=0,
            label=label,
        )
    except PipelineError as e:
        if optional:
            logger.warning("[%s] skipped (optional): %s", label, e)
        else:
            raise
