from __future__ import annotations

from pathlib import Path
from typing import Callable

from classifile.utils import resolve_conflict, execute_rename, scan_files


class Renamer:
    def __init__(self, conflict_strategy: str = "suffix"):
        self.conflict_strategy = conflict_strategy

    @staticmethod
    def replace_text(stem: str, old: str, new: str) -> str:
        return stem.replace(old, new)

    @staticmethod
    def add_prefix_suffix(stem: str, prefix: str = "", suffix: str = "") -> str:
        return f"{prefix}{stem}{suffix}"

    @staticmethod
    def sequential_rename(stem: str, index: int, digits: int = 3, template: str = "") -> str:
        if template:
            return template.format(name=stem, index=index, idx=str(index).zfill(digits))
        return f"{stem}_{str(index).zfill(digits)}"

    @staticmethod
    def case_convert(stem: str, mode: str = "lower") -> str:
        match mode:
            case "upper":
                return stem.upper()
            case "lower":
                return stem.lower()
            case "capitalize":
                return stem.capitalize()
            case "title":
                return stem.title()
            case _:
                return stem

    @staticmethod
    def delete_text(stem: str, text: str) -> str:
        return stem.replace(text, "")

    def preview(
        self,
        source_dir: Path,
        transform: Callable[[str, Path], str],
        recursive: bool = False,
        extensions: list[str] | None = None,
    ) -> list[dict]:
        results = []
        planned: set[Path] = set()
        for file_path in scan_files(source_dir, recursive=recursive, extensions=extensions):
            new_stem = transform(file_path.stem, file_path)
            new_name = f"{new_stem}{file_path.suffix}"
            dest = file_path.parent / new_name

            if dest.resolve() == file_path.resolve():
                results.append({
                    "src": file_path,
                    "dst": dest,
                    "action": "skip",
                    "reason": "名称未变化",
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
                    "action": "rename",
                    "reason": "冲突已解决" if resolved != dest else "",
                })
        return results

    def execute(
        self,
        source_dir: Path,
        transform: Callable[[str, Path], str],
        recursive: bool = False,
        extensions: list[str] | None = None,
        dry_run: bool = False,
    ) -> list[dict]:
        preview_results = self.preview(source_dir, transform, recursive, extensions)
        operations = []
        for item in preview_results:
            if item["action"] != "rename":
                operations.append({
                    "src": str(item["src"]),
                    "dst": str(item["dst"]) if item["dst"] else "",
                    "status": "skipped",
                    "reason": item.get("reason", ""),
                })
                continue

            success = execute_rename(item["src"], item["dst"], dry_run=dry_run)
            operations.append({
                "src": str(item["src"]),
                "dst": str(item["dst"]),
                "status": "success" if success else "failed",
                "actual_dst": str(item["dst"]) if success else "",
            })
        return operations
