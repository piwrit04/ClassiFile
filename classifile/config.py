from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from classifile import __app_name__

DEFAULT_EXT_RULES: dict[str, list[str]] = {
    "图片": [".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp", ".svg", ".ico", ".tiff", ".tif"],
    "文档": [".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".txt", ".csv", ".rtf", ".odt"],
    "视频": [".mp4", ".avi", ".mkv", ".mov", ".wmv", ".flv", ".webm", ".m4v"],
    "音乐": [".mp3", ".wav", ".flac", ".aac", ".ogg", ".wma", ".m4a"],
    "压缩包": [".zip", ".rar", ".7z", ".tar", ".gz", ".bz2", ".xz"],
    "程序": [".exe", ".msi", ".dmg", ".deb", ".rpm"],
    "代码": [".py", ".js", ".ts", ".html", ".css", ".java", ".cpp", ".c", ".go", ".rs"],
}

DEFAULT_NAME_RULES: list[dict[str, Any]] = [
    {"pattern": "发票", "folder": "财务", "is_regex": False},
    {"pattern": "report|周报|月报", "folder": "报告", "is_regex": True},
    {"pattern": "合同|协议", "folder": "法务", "is_regex": False},
]

DEFAULT_CONFIG: dict[str, Any] = {
    "app_name": __app_name__,
    "theme": "system",
    "log_level": "INFO",
    "conflict_strategy": "suffix",
    "unmatched_action": "move_to_unclassified",
    "unmatched_folder": "未分类",
    "ext_rules": DEFAULT_EXT_RULES,
    "name_rules": DEFAULT_NAME_RULES,
    "archive_period": "year_month",
    "archive_time_attr": "mtime",
    "archive_compress": False,
}


def _deep_merge(base: dict, override: dict) -> dict:
    result = base.copy()
    for key, value in override.items():
        if key in result and isinstance(result[key], dict) and isinstance(value, dict):
            result[key] = _deep_merge(result[key], value)
        else:
            result[key] = value
    return result


def load_config(user_config_path: Path | None = None) -> dict[str, Any]:
    config = DEFAULT_CONFIG.copy()

    builtin_config_path = Path(__file__).parent / "default_config.json"
    if builtin_config_path.exists():
        try:
            with open(builtin_config_path, "r", encoding="utf-8") as f:
                builtin = json.load(f)
            config = _deep_merge(config, builtin)
        except (json.JSONDecodeError, OSError):
            pass

    if user_config_path and user_config_path.exists():
        try:
            with open(user_config_path, "r", encoding="utf-8") as f:
                user_config = json.load(f)
            config = _deep_merge(config, user_config)
        except (json.JSONDecodeError, OSError):
            pass

    return config


def save_config(config: dict[str, Any], path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(config, f, ensure_ascii=False, indent=2)


def get_user_config_path() -> Path:
    import os
    app_data = Path(os.environ.get("APPDATA", Path.home() / "AppData" / "Roaming"))
    return app_data / __app_name__ / "config.json"
