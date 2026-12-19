"""回写 equipment.json 的 assetPath 字段（仅追加，不覆盖其他字段）"""
from __future__ import annotations

import datetime as dt
import logging
from pathlib import Path

from .config import Config
from .io import read_json, write_json

logger = logging.getLogger("sam3d-pipeline.manifest")


def update_manifest(
    equipment_json_path: Path,
    items: list[dict],
) -> int:
    """对每个 item，回填 assetPath 与 assetMeta（如果 equipment_json 中存在该 id）

    items 字段约定：
    - equipment_id: str —— equipment.json 中的 id
    - output_path: Path —— 生成的 GLB 相对 public/ 的路径（以 / 开头）
    - triangles: int —— 三角面数
    - backend: str —— triposr / sam3d-mlx / cloud-sam3d
    - level: str —— A/B/C
    """
    if not equipment_json_path.exists():
        logger.warning("[manifest] %s not found, skip", equipment_json_path)
        return 0

    data = read_json(equipment_json_path)
    if not isinstance(data, list):
        logger.error("[manifest] %s is not a list, abort", equipment_json_path)
        return 0

    by_id = {e["id"]: e for e in data if isinstance(e, dict) and "id" in e}
    n_updated = 0
    today = dt.date.today().isoformat()

    for item in items:
        eq = by_id.get(item["equipment_id"])
        if eq is None:
            logger.warning(
                "[manifest] equipment_id %s not in equipment.json, skip",
                item["equipment_id"],
            )
            continue
        rel_path = item["output_path"]
        if not rel_path.startswith("/"):
            rel_path = "/" + rel_path
        eq["assetPath"] = rel_path
        eq["assetMeta"] = {
            "source": f"smoothrecon-pipeline-{item['backend']}@{today}",
            "triangles": int(item.get("triangles", 0)),
            "generatedAt": today,
            "backend": item["backend"],
            "level": item.get("level", "B"),
        }
        n_updated += 1
        logger.info("[manifest] %s → %s (%d tris)", eq["id"], rel_path, item.get("triangles", 0))

    if n_updated > 0:
        write_json(equipment_json_path, data)
    return n_updated
