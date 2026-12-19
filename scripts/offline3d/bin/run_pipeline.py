#!/usr/bin/env python3
"""run_pipeline.py —— 单张照片 → GLB 的一键管线

用法：
    # 默认跑 job_manifest.json 全部
    .venv/bin/python bin/run_pipeline.py

    # 只跑部分
    .venv/bin/python bin/run_pipeline.py --only IMG_6496,IMG_6497

    # 跳过 manifest 回写（只想看 GLB）
    .venv/bin/python bin/run_pipeline.py --no-manifest

    # dry-run（不真跑 AI，只校验 manifest 与 photo_path 路径合法）
    .venv/bin/python bin/run_pipeline.py --dry-run
"""
from __future__ import annotations

import argparse
import json
import logging
import sys
import time
from pathlib import Path

# 让 import 能找到 sam3d_pipeline
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sam3d_pipeline.config import load_config
from sam3d_pipeline.io import ensure_dir, setup_logging, write_json
from sam3d_pipeline.manifest import update_manifest
from sam3d_pipeline.normalize import normalize_glb
from sam3d_pipeline.postprocess import postprocess_glb
from sam3d_pipeline.reconstruct import reconstruct
from sam3d_pipeline.validate import validate_glb, write_report

logger = logging.getLogger("pipeline")


def main() -> int:
    parser = argparse.ArgumentParser(description="照片 → GLB 离线管线")
    parser.add_argument(
        "--config", default=str(Path(__file__).resolve().parent.parent / "config.yaml"),
        help="配置文件路径",
    )
    parser.add_argument(
        "--job", default=str(Path(__file__).resolve().parent.parent / "jobs" / "job_manifest.json"),
        help="job_manifest.json 路径",
    )
    parser.add_argument(
        "--only", default=None,
        help="逗号分隔的 item id，仅跑这些",
    )
    parser.add_argument("--no-manifest", action="store_true", help="不回写 equipment.json")
    parser.add_argument("--dry-run", action="store_true", help="只校验不真跑 AI")
    parser.add_argument("--log-file", default=None, help="可选：写入日志文件")
    args = parser.parse_args()

    cfg = load_config(args.config)
    log_file = Path(args.log_file) if args.log_file else (cfg.work_dir / "pipeline.log")
    setup_logging(log_file=log_file, verbose=False)
    logger.info("=== Pipeline start | backend=%s device=%s ===", cfg.backend, cfg.device)

    ensure_dir(cfg.work_dir)
    ensure_dir(cfg.paths.output_dir)

    if not Path(args.job).exists():
        logger.error("job_manifest.json not found: %s", args.job)
        return 2

    job = json.loads(Path(args.job).read_text(encoding="utf-8"))
    items: list[dict] = job.get("items", [])
    if args.only:
        only = {s.strip() for s in args.only.split(",")}
        items = [it for it in items if it.get("id") in only]
        logger.info("filter --only → %d items", len(items))

    if not items:
        logger.warning("no items to process")
        return 0

    # ---- dry-run 校验 ----
    for it in items:
        photo = Path(it["photo_path"])
        if not photo.exists():
            logger.error("[dry-run] photo not found: %s (item=%s)", photo, it.get("id"))
            if not args.dry_run:
                # 真跑时同样报错，但允许用户带 --dry-run 先看
                return 3
    if args.dry_run:
        logger.info("dry-run OK, %d items", len(items))
        return 0

    # ---- 逐条跑 ----
    succeeded: list[dict] = []
    failed: list[dict] = []
    summary: list[dict] = []

    for it in items:
        item_id = it["id"]
        eq_id = it["equipment_id"]
        level = it.get("level", "B")
        size_m = tuple(it["size_m"])
        rot_y = float(it.get("rotation_y_deg", 0))
        item_dir = cfg.work_dir / item_id
        item_dir.mkdir(parents=True, exist_ok=True)

        t0 = time.time()
        try:
            photo = Path(it["photo_path"])
            if not photo.exists():
                raise FileNotFoundError(photo)

            logger.info("─── %s → %s (level=%s) ───", item_id, eq_id, level)

            # 1) 重建
            raw_glb = reconstruct(photo, item_dir / "raw", cfg)

            # 2) 归一化（按 sizeM 缩放、落地、朝向）
            norm = normalize_glb(
                raw_glb, item_dir / "normalized.glb", size_m=size_m, rotation_y_deg=rot_y,
            )

            # 3) 后处理（weld/simplify/uastc）
            post = postprocess_glb(
                norm.output_path, item_dir / "final.glb", level=level, cfg=cfg,
            )

            # 4) 校验
            report = validate_glb(
                post.output_path, target_size_m=size_m, level=level, cfg=cfg,
            )
            write_report(report, item_dir / "report.json")

            # 5) 落地到 public/models/equipment/
            asset_name = f"{eq_id.lower().replace('_', '-')}.glb"
            dst = cfg.paths.output_dir / asset_name
            # 用后处理过的 final.glb
            dst.write_bytes(post.output_path.read_bytes())

            elapsed = time.time() - t0
            logger.info(
                "✓ %s done in %.1fs | tris=%d | %s",
                item_id, elapsed, report.triangles,
                "PASS" if report.passed else f"WARN ({len(report.errors)} issues)",
            )
            succeeded.append({
                "equipment_id": eq_id,
                "output_path": f"/models/equipment/{asset_name}",
                "triangles": report.triangles,
                "backend": cfg.backend,
                "level": level,
            })
            summary.append({
                "id": item_id,
                "equipment_id": eq_id,
                "ok": True,
                "elapsed_sec": round(elapsed, 1),
                "output": f"/models/equipment/{asset_name}",
                "triangles": report.triangles,
                "report": str(item_dir / "report.json"),
                "issues": report.errors,
            })
        except Exception as e:
            elapsed = time.time() - t0
            logger.exception("✗ %s failed: %s", item_id, e)
            failed.append({"id": item_id, "equipment_id": eq_id, "error": str(e)})
            summary.append({
                "id": item_id,
                "equipment_id": eq_id,
                "ok": False,
                "elapsed_sec": round(elapsed, 1),
                "error": str(e),
            })

    # ---- 回写 equipment.json ----
    n_manifest = 0
    if succeeded and not args.no_manifest:
        n_manifest = update_manifest(cfg.paths.equipment_json, succeeded)
        logger.info("manifest updated: %d equipment entries", n_manifest)

    # ---- 写 summary ----
    write_json(cfg.work_dir / "summary.json", {
        "backend": cfg.backend,
        "device": cfg.device,
        "total": len(items),
        "succeeded": len(succeeded),
        "failed": len(failed),
        "items": summary,
        "manifest_updated": n_manifest,
    })
    logger.info(
        "=== Done. %d/%d OK, %d failed, manifest=%d ===",
        len(succeeded), len(items), len(failed), n_manifest,
    )
    return 0 if not failed else 1


if __name__ == "__main__":
    sys.exit(main())
