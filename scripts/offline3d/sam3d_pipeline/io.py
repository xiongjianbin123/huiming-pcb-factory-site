"""subprocess 封装：超时、重试、日志、错误分类"""
from __future__ import annotations

import json
import logging
import os
import subprocess
import time
from pathlib import Path

logger = logging.getLogger("sam3d-pipeline")

# 这些退出码视为可重试（资源不足、网络瞬断等）
RETRYABLE_EXIT_CODES = {1, 137, 139, 143}  # 通用失败 / OOM killed / segfault / SIGTERM


def _ensure_new_git_on_path() -> None:
    """系统自带的旧 git（如 Apple CLT 2.15）不支持 --filter=blob:none，
    abstract3d/triposr_runtime 调用 git clone 时会失败。把 brew 装的新 git
    放到 PATH 前缀即可。已存在的不重复添加。
    """
    candidates = [
        "/opt/homebrew/bin",  # Apple Silicon brew 默认
        "/usr/local/bin",     # Intel brew / 旧 mac 默认
    ]
    current = os.environ.get("PATH", "")
    parts = current.split(os.pathsep)
    to_prepend: list[str] = []
    for d in candidates:
        git_bin = Path(d) / "git"
        if git_bin.is_file() and os.access(git_bin, os.X_OK):
            try:
                out = subprocess.run(
                    [str(git_bin), "--version"],
                    capture_output=True, text=True, timeout=2,
                )
                ver = out.stdout.strip()  # "git version 2.55.0"
                major, minor = (int(x) for x in ver.split()[2].split(".")[:2])
                if (major, minor) >= (2, 19) and d not in parts:
                    to_prepend.append(d)
            except Exception:
                pass
    if to_prepend:
        os.environ["PATH"] = os.pathsep.join(to_prepend + parts)
        logger.debug("[path] prepended for newer git: %s", to_prepend)


_ensure_new_git_on_path()


class PipelineError(Exception):
    """管线中可恢复的错误（不阻塞整批）"""


def setup_logging(log_file: Path | None = None, verbose: bool = True) -> None:
    """统一日志格式；默认 stdout，可选文件"""
    handlers: list[logging.Handler] = [logging.StreamHandler()]
    if log_file:
        log_file.parent.mkdir(parents=True, exist_ok=True)
        handlers.append(logging.FileHandler(log_file, encoding="utf-8"))
    logging.basicConfig(
        level=logging.DEBUG if verbose else logging.INFO,
        format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        handlers=handlers,
        force=True,
    )


def run_with_retry(
    cmd: list[str],
    *,
    timeout: int,
    max_retries: int,
    backoff: int,
    label: str = "cmd",
) -> subprocess.CompletedProcess[str]:
    """执行外部命令；指数退避重试；返回 CompletedProcess（stdout/stderr）"""
    last_err: Exception | None = None
    for attempt in range(1, max_retries + 1):
        logger.info("[%s] attempt %d/%d: %s", label, attempt, max_retries, " ".join(cmd[:4]))
        try:
            result = subprocess.run(
                cmd,
                check=True,
                timeout=timeout,
                capture_output=True,
                text=True,
            )
            if result.stderr.strip():
                logger.debug("[%s] stderr: %s", label, result.stderr[:500])
            return result
        except subprocess.TimeoutExpired as e:
            last_err = e
            logger.warning("[%s] timeout after %ds (attempt %d)", label, timeout, attempt)
        except subprocess.CalledProcessError as e:
            last_err = e
            retryable = e.returncode in RETRYABLE_EXIT_CODES
            logger.warning(
                "[%s] exit=%d stderr=%s (attempt %d, retryable=%s)",
                label,
                e.returncode,
                (e.stderr or "")[:300],
                attempt,
                retryable,
            )
            if not retryable:
                break
        if attempt < max_retries:
            sleep_s = backoff * (2 ** (attempt - 1))
            logger.info("[%s] sleep %ds before retry", label, sleep_s)
            time.sleep(sleep_s)
    raise PipelineError(f"[{label}] failed after {max_retries} attempts: {last_err}")


def write_json(path: Path, data: dict | list) -> None:
    """原子写 JSON：先写 .tmp 再 rename，避免半截文件"""
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    tmp.replace(path)


def read_json(path: Path) -> dict | list:
    return json.loads(path.read_text(encoding="utf-8"))


def ensure_dir(path: Path) -> Path:
    path.mkdir(parents=True, exist_ok=True)
    return path
