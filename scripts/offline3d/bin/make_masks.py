#!/usr/bin/env python3
"""make_masks.py —— 为照片生成前景二值 mask（备用，当前 triposr backend 不需要）

未来接入 sam3d-mlx 或 cloud-sam3d 时，必须提供 mask。实现策略：
- 默认用 SAM2（Segment Anything v2）自动分割最大前景
- 也支持手动传入 mask（复制已有 mask 路径到 job_manifest.json）

用法：
    .venv/bin/python bin/make_masks.py --inputs ./inputs --out ./inputs/masks
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))


def main() -> int:
    parser = argparse.ArgumentParser(description="生成前景 mask（备用）")
    parser.add_argument("--inputs", required=True, help="照片目录")
    parser.add_argument("--out", required=True, help="mask 输出目录")
    args = parser.parse_args()

    print(
        "[make_masks] not implemented: current backend (triposr) does not require masks. "
        "If you later switch backend to 'sam3d-mlx' or 'cloud-sam3d', use SAM2 / DINOv2 / "
        "rembg to segment the largest foreground object and save as <stem>_mask.png.",
        file=sys.stderr,
    )
    return 1


if __name__ == "__main__":
    sys.exit(main())
