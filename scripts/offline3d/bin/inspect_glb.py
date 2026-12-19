#!/usr/bin/env python3
"""inspect_glb.py —— 查看 GLB 报告（不依赖 validate 流程，独立可跑）

用法：
    .venv/bin/python bin/inspect_glb.py path/to/foo.glb
    .venv/bin/python bin/inspect_glb.py path/to/foo.glb --size-m 1.14 1.36 1.5 --level A
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sam3d_pipeline.config import load_config
from sam3d_pipeline.validate import validate_glb


def main() -> int:
    parser = argparse.ArgumentParser(description="查看 GLB 校验报告")
    parser.add_argument("glb", help="GLB 文件路径")
    parser.add_argument("--size-m", nargs=3, type=float, default=[1.0, 1.0, 1.0],
                        help="目标尺寸 L W H（米）")
    parser.add_argument("--level", default="B", choices=["A", "B", "C"])
    parser.add_argument("--config", default=None)
    args = parser.parse_args()

    cfg_path = args.config or str(Path(__file__).resolve().parent.parent / "config.yaml")
    cfg = load_config(cfg_path)

    glb = Path(args.glb).resolve()
    if not glb.exists():
        print(f"GLB not found: {glb}", file=sys.stderr)
        return 2

    report = validate_glb(glb, target_size_m=tuple(args.size_m), level=args.level, cfg=cfg)
    print(json.dumps(report.to_dict(), ensure_ascii=False, indent=2))
    return 0 if report.passed else 1


if __name__ == "__main__":
    sys.exit(main())
