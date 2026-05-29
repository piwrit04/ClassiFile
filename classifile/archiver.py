from __future__ import annotations

import os
import shutil
import zipfile
from datetime import datetime
from pathlib import Path

from classifile.utils import resolve_conflict, execute_operation, scan_files


class Archiver:
    def __init__(self, period: str = "year_month", time_attr: str = "mtime",
                 conflict_strategy: str = "suffix", compress: bool = False):
        self.period = period
        self.time_attr = time_attr
        self.conflict_strategy = conflict_strategy
        self.compress = compress

    def _get_file_time(self, file_path: Path) -> datetime:
        stat = file_path.stat()
        if self.time_attr == "ctime":
            ts = stat.st_ctime
        else:
            ts = stat.st_mtime
        return datetime.fromtimestamp(ts)

    def _get_subfolder(self, file_time: datetime) -> str:
        match self.period:
            case "year":
                return str(file_time.year)
            case "year_month":
                return os.path.join(str(file_time.year), f"{file_time.month:02d}")
            case "year_month_day":
                return os.path.join(
                    str(file_time.year),
                    f"{file_time.month:02d}",
                    f"{file_time.day:02d}",
                )
            case _:
                return os.path.join(str(file_time.year), f"{file_time.month:02d}")

    def preview(
        self,
        source_dir: Path,
        target_dir: Path,
        recursive: bool = False,
    ) -> list[dict]:
        results = []
        planned: set[Path] = set()
        for file_path in scan_files(source_dir, recursive=recursive):
            file_time = self._get_file_time(file_path)
            subfolder = self._get_subfolder(file_time)
            dest = target_dir / subfolder / file_path.name

            if dest.resolve() == file_path.resolve():
                results.append({
                    "src": file_path,
                    "dst": dest,
                    "action": "skip",
                    "reason": "已在目标位置",
                })
                continue

            resolved = resolve_conflict(dest, self.conflict_strategy, planned)
            if resolved is None:
                results.append({
                    "src": file_path,
                    "dst": dest,
                    "action": "skip",
                    "reason": "文件名冲突(跳过)",
                })
            else:
                planned.add(resolved)
                results.append({
                    "src": file_path,
                    "dst": resolved,
                    "action": "move",
                    "reason": "冲突已解决" if resolved != dest else "",
                    "subfolder": subfolder,
                })
        return results

    def execute(
        self,
        source_dir: Path,
        target_dir: Path,
        recursive: bool = False,
        dry_run: bool = False,
    ) -> list[dict]:
        preview_results = self.preview(source_dir, target_dir, recursive)
        operations = []
        for item in preview_results:
            if item["action"] != "move":
                operations.append({
                    "src": str(item["src"]),
                    "dst": str(item["dst"]) if item["dst"] else "",
                    "status": "skipped",
                    "reason": item.get("reason", ""),
                })
                continue

            success = execute_operation(item["src"], item["dst"], dry_run=dry_run)
            operations.append({
                "src": str(item["src"]),
                "dst": str(item["dst"]),
                "status": "success" if success else "failed",
                "actual_dst": str(item["dst"]) if success else "",
            })

        if self.compress and not dry_run and any(
            op["status"] == "success" for op in operations
        ):
            self._compress_archives(target_dir)

        return operations

    def _compress_archives(self, target_dir: Path) -> None:
        if self.period == "year":
            self._compress_by_period(target_dir, depth=1)
        elif self.period == "year_month":
            self._compress_by_period(target_dir, depth=2)
        elif self.period == "year_month_day":
            self._compress_by_period(target_dir, depth=3)

    def _compress_by_period(self, target_dir: Path, depth: int) -> None:
        if depth == 1:
            for year_dir in sorted(target_dir.iterdir()):
                if year_dir.is_dir() and year_dir.name.isdigit():
                    self._zip_directory(year_dir)
        elif depth == 2:
            for year_dir in sorted(target_dir.iterdir()):
                if year_dir.is_dir() and year_dir.name.isdigit():
                    for month_dir in sorted(year_dir.iterdir()):
                        if month_dir.is_dir():
                            self._zip_directory(month_dir)
        elif depth == 3:
            for year_dir in sorted(target_dir.iterdir()):
                if year_dir.is_dir() and year_dir.name.isdigit():
                    for month_dir in sorted(year_dir.iterdir()):
                        if month_dir.is_dir():
                            for day_dir in sorted(month_dir.iterdir()):
                                if day_dir.is_dir():
                                    self._zip_directory(day_dir)

    @staticmethod
    def _zip_directory(directory: Path) -> None:
        zip_path = directory.with_suffix(".zip")
        if zip_path.exists():
            return
        with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
            for file_path in directory.rglob("*"):
                if file_path.is_file():
                    arcname = file_path.relative_to(directory)
                    zf.write(file_path, arcname)
