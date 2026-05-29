from __future__ import annotations

import json
import logging
import os
import shutil
from datetime import datetime
from pathlib import Path
from typing import Generator

logger = logging.getLogger("classifile")

APP_DATA_DIR = Path(os.environ.get("APPDATA", Path.home() / "AppData" / "Roaming")) / "ClassiFile"
OPERATIONS_LOG = APP_DATA_DIR / "operations.json"
MAX_LOG_ENTRIES = 20


def resolve_conflict(dest: Path, strategy: str = "suffix", planned: set[Path] | None = None) -> Path | None:
    occupied = dest.exists() or (planned is not None and dest in planned)

    if not occupied:
        return dest

    match strategy:
        case "overwrite":
            return dest
        case "skip":
            return None
        case "suffix":
            stem = dest.stem
            suffix = dest.suffix
            parent = dest.parent
            counter = 1
            while True:
                new_name = f"{stem}_{counter}{suffix}"
                new_dest = parent / new_name
                if not new_dest.exists() and not (planned is not None and new_dest in planned):
                    return new_dest
                counter += 1
        case _:
            return dest


def scan_files(
    directory: Path,
    recursive: bool = False,
    extensions: list[str] | None = None,
) -> Generator[Path, None, None]:
    if not directory.is_dir():
        logger.error("目录不存在或不是有效目录: %s", directory)
        return

    pattern = "**/*" if recursive else "*"
    ext_set = {e.lower() for e in extensions} if extensions else None

    for item in directory.glob(pattern):
        if not item.is_file():
            continue
        if item.is_symlink():
            continue
        if ext_set and item.suffix.lower() not in ext_set:
            continue
        yield item


def execute_operation(src: Path, dst: Path, dry_run: bool = False) -> bool:
    if dry_run:
        logger.info("[预览] %s -> %s", src, dst)
        return True

    try:
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(src), str(dst))
        logger.info("已移动: %s -> %s", src, dst)
        return True
    except shutil.Error:
        try:
            shutil.copy2(str(src), str(dst))
            src.unlink()
            logger.info("跨设备移动(复制+删除): %s -> %s", src, dst)
            return True
        except Exception as e:
            logger.error("跨设备移动失败: %s -> %s, 原因: %s", src, dst, e)
            return False
    except PermissionError as e:
        logger.error("权限不足: %s, 原因: %s", src, e)
        return False
    except OSError as e:
        logger.error("操作失败: %s -> %s, 原因: %s", src, dst, e)
        return False


def execute_rename(src: Path, dst: Path, dry_run: bool = False) -> bool:
    if dry_run:
        logger.info("[预览] 重命名: %s -> %s", src.name, dst.name)
        return True

    try:
        dst.parent.mkdir(parents=True, exist_ok=True)
        src.rename(dst)
        logger.info("已重命名: %s -> %s", src, dst)
        return True
    except PermissionError as e:
        logger.error("权限不足，无法重命名: %s, 原因: %s", src, e)
        return False
    except OSError as e:
        logger.error("重命名失败: %s -> %s, 原因: %s", src, dst, e)
        return False


def save_operation_log(op_type: str, operations: list[dict]) -> None:
    APP_DATA_DIR.mkdir(parents=True, exist_ok=True)

    entry = {
        "id": f"op_{datetime.now().strftime('%Y%m%d_%H%M%S')}",
        "timestamp": datetime.now().isoformat(),
        "type": op_type,
        "operations": operations,
    }

    logs = load_all_operation_logs()
    logs.append(entry)
    logs = logs[-MAX_LOG_ENTRIES:]

    with open(OPERATIONS_LOG, "w", encoding="utf-8") as f:
        json.dump(logs, f, ensure_ascii=False, indent=2)


def load_all_operation_logs() -> list[dict]:
    if not OPERATIONS_LOG.exists():
        return []
    try:
        with open(OPERATIONS_LOG, "r", encoding="utf-8") as f:
            return json.load(f)
    except (json.JSONDecodeError, OSError):
        return []


def get_last_operation() -> dict | None:
    logs = load_all_operation_logs()
    return logs[-1] if logs else None


def remove_last_operation_log() -> None:
    logs = load_all_operation_logs()
    if logs:
        logs.pop()
        APP_DATA_DIR.mkdir(parents=True, exist_ok=True)
        with open(OPERATIONS_LOG, "w", encoding="utf-8") as f:
            json.dump(logs, f, ensure_ascii=False, indent=2)


def setup_logging(level: int = logging.INFO, log_file: Path | None = None) -> None:
    logger.setLevel(level)

    formatter = logging.Formatter(
        "[%(asctime)s] %(levelname)s - %(message)s", datefmt="%Y-%m-%d %H:%M:%S"
    )

    console_handler = logging.StreamHandler()
    console_handler.setLevel(level)
    console_handler.setFormatter(formatter)
    logger.addHandler(console_handler)

    if log_file:
        log_file.parent.mkdir(parents=True, exist_ok=True)
        file_handler = logging.FileHandler(log_file, encoding="utf-8")
        file_handler.setLevel(level)
        file_handler.setFormatter(formatter)
        logger.addHandler(file_handler)


def format_size(size_bytes: int) -> str:
    for unit in ("B", "KB", "MB", "GB"):
        if abs(size_bytes) < 1024:
            return f"{size_bytes:.1f} {unit}"
        size_bytes /= 1024
    return f"{size_bytes:.1f} TB"
