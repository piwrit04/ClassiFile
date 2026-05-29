from __future__ import annotations

from pathlib import Path
from typing import Generator

from classifile.utils import resolve_conflict, execute_operation, scan_files


class ExtClassifier:
    def __init__(self, rules: dict[str, list[str]], conflict_strategy: str = "suffix",
                 unmatched_action: str = "move_to_unclassified", unmatched_folder: str = "未分类"):
        self.rules = rules
        self.conflict_strategy = conflict_strategy
        self.unmatched_action = unmatched_action
        self.unmatched_folder = unmatched_folder
        self._ext_map: dict[str, str] = {}
        for folder, exts in rules.items():
            for ext in exts:
                self._ext_map[ext.lower()] = folder

    def classify(self, file_path: Path) -> str | None:
        ext = file_path.suffix.lower()
        return self._ext_map.get(ext)

    def preview(
        self,
        source_dir: Path,
        target_dir: Path | None = None,
        recursive: bool = False,
    ) -> list[dict]:
        target = target_dir or source_dir
        results = []
        planned: set[Path] = set()
        for file_path in scan_files(source_dir, recursive=recursive):
            folder_name = self.classify(file_path)
            if folder_name is None:
                if self.unmatched_action == "move_to_unclassified":
                    folder_name = self.unmatched_folder
                else:
                    results.append({
                        "src": file_path,
                        "dst": None,
                        "action": "skip",
                        "reason": "未匹配分类规则",
                    })
                    continue

            dest = target / folder_name / file_path.name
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
                })
        return results

    def execute(
        self,
        source_dir: Path,
        target_dir: Path | None = None,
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
        return operations
