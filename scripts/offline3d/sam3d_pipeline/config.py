"""配置加载：从 config.yaml 读取并展开 dataclass"""
from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import yaml


@dataclass(frozen=True)
class ModelCfg:
    name: str
    mc_resolution: int
    cleanup: str
    texture_mode: str
    texture_resolution: int
    texture_completion: str
    format: str


@dataclass(frozen=True)
class TriangleBudget:
    A: int
    B: int
    C: int

    def for_level(self, level: str) -> int:
        return getattr(self, level, self.C)


@dataclass(frozen=True)
class Paths:
    output_dir: Path
    work_dir: Path
    inputs_dir: Path
    equipment_json: Path


@dataclass(frozen=True)
class Runtime:
    timeout_seconds: int
    max_retries: int
    retry_backoff_seconds: int


@dataclass(frozen=True)
class Validation:
    size_tolerance_pct: float
    min_watertight_ratio: float
    texture_must_be_2n: bool


@dataclass(frozen=True)
class Config:
    backend: str
    device: str
    model: ModelCfg
    triangle_budget: TriangleBudget
    paths: Paths
    runtime: Runtime
    validation: Validation

    @property
    def output_dir(self) -> Path:
        return self.paths.output_dir

    @property
    def work_dir(self) -> Path:
        return self.paths.work_dir


def load_config(path: str | Path) -> Config:
    """读取 YAML 配置；相对路径以 config.yaml 所在目录为基准解析"""
    config_path = Path(path).resolve()
    base = config_path.parent
    raw: dict[str, Any] = yaml.safe_load(config_path.read_text(encoding="utf-8"))

    def resolve(p: str) -> Path:
        pp = Path(p)
        return pp.resolve() if pp.is_absolute() else (base / pp).resolve()

    paths_raw = raw["paths"]
    return Config(
        backend=raw["backend"],
        device=raw["device"],
        model=ModelCfg(**raw["model"]),
        triangle_budget=TriangleBudget(**raw["triangle_budget"]),
        paths=Paths(
            output_dir=resolve(paths_raw["output_dir"]),
            work_dir=resolve(paths_raw["work_dir"]),
            inputs_dir=resolve(paths_raw["inputs_dir"]),
            equipment_json=resolve(paths_raw["equipment_json"]),
        ),
        runtime=Runtime(**raw["runtime"]),
        validation=Validation(**raw["validation"]),
    )
