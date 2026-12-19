"""Backend 可插拔：当前实现 triposr（abstract3d CLI），预留 sam3d-mlx / cloud"""
from __future__ import annotations

import logging
import os
import shutil
import sys
from pathlib import Path

from .config import Config
from .io import PipelineError, run_with_retry

logger = logging.getLogger("sam3d-pipeline.reconstruct")


def _resolve_cli(name: str) -> str:
    """解析 CLI 绝对路径：优先 PATH，回退当前 venv bin/，最后回退全局 Python bin/。"""
    found = shutil.which(name)
    if found:
        return found
    venv_bin = Path(sys.prefix) / "bin" / name
    if venv_bin.is_file() and os.access(venv_bin, os.X_OK):
        return str(venv_bin)
    raise PipelineError(
        f"{name} not found. Tried PATH and {venv_bin}. "
        f"Install: .venv/bin/pip install abstract3d (and ensure TripoSR weights cached)"
    )


def reconstruct(
    image_path: Path,
    output_dir: Path,
    cfg: Config,
    mask_path: Path | None = None,
) -> Path:
    """统一入口：按 cfg.backend 分发到具体 backend 实现"""
    output_dir.mkdir(parents=True, exist_ok=True)
    backend = cfg.backend
    if backend == "triposr":
        return reconstruct_triposr(image_path, output_dir, cfg)
    if backend == "sam3d-mlx":
        if mask_path is None:
            raise PipelineError(f"{backend} requires mask_path")
        return reconstruct_sam3d_mlx(image_path, mask_path, output_dir, cfg)
    if backend == "cloud-sam3d":
        if mask_path is None:
            raise PipelineError(f"{backend} requires mask_path")
        return reconstruct_cloud_sam3d(image_path, mask_path, output_dir, cfg)
    raise PipelineError(f"unknown backend: {backend}")


def reconstruct_triposr(image_path: Path, output_dir: Path, cfg: Config) -> Path:
    """调用 abstract3d（封装 TripoSR）

    abstract3d CLI：abstract3d i23d <img> --output-dir <out> --backend triposr ...
    """
    binary = _resolve_cli("abstract3d")

    m = cfg.model
    cmd = [
        binary,
        "i23d",
        str(image_path),
        "--output-dir", str(output_dir),
        "--backend", "triposr",
        "--model", m.name,
        "--device", cfg.device,
        "--mc-resolution", str(m.mc_resolution),
        "--cleanup", m.cleanup,
        "--texture-mode", m.texture_mode,
        "--texture-resolution", str(m.texture_resolution),
        "--texture-completion", m.texture_completion,
        "--format", m.format,
    ]
    run_with_retry(
        cmd,
        timeout=cfg.runtime.timeout_seconds,
        max_retries=cfg.runtime.max_retries,
        backoff=cfg.runtime.retry_backoff_seconds,
        label="abstract3d",
    )
    # abstract3d 通常输出 <stem>.glb 到 output_dir
    candidate = output_dir / f"{image_path.stem}.glb"
    if not candidate.exists():
        # 兜底：找任何 .glb
        glbs = list(output_dir.glob("*.glb"))
        if not glbs:
            raise PipelineError(f"no GLB produced in {output_dir}")
        candidate = glbs[0]
    logger.info("[triposr] raw GLB: %s", candidate)
    return candidate


def reconstruct_sam3d_mlx(
    image_path: Path, mask_path: Path, output_dir: Path, cfg: Config
) -> Path:
    """占位实现：SAM3D 在 Apple Silicon 上的非官方端口（appautomaton/sam-3d-objects-mlx）

    实际接入时需要 mlx-spatial 包和 MLX 权重。当前阶段仅占位，避免误导。
    """
    raise PipelineError(
        "sam3d-mlx backend not yet implemented. "
        "Switch backend to 'triposr' in config.yaml, or implement this after "
        "obtaining gated SAM3D weights and mlx-spatial package."
    )


def reconstruct_cloud_sam3d(
    image_path: Path, mask_path: Path, output_dir: Path, cfg: Config
) -> Path:
    """占位实现：官方 SAM3D 必须本地 Linux+NVIDIA 32GB+，当前无云通道

    Meta SAM3D 模型卡明确写 'isn't deployed by any Inference Provider'，
    没有 Serverless 免费 API 也没有 Pro 订阅 API。如果后续接入云 GPU 推理服务，
    在此函数内实现 HTTP 调用与 GLB 下载。
    """
    raise PipelineError(
        "cloud-sam3d backend not yet implemented. "
        "HF provides no API for facebook/sam-3d-objects (model card explicit). "
        "Run SAM3D on Linux+NVIDIA 32GB+ and copy GLB here."
    )
