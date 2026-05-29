from __future__ import annotations

from pathlib import Path

from classifile.config import load_config, get_user_config_path
from classifile.ext_classifier import ExtClassifier
from classifile.name_classifier import NameClassifier
from classifile.renamer import Renamer
from classifile.archiver import Archiver
from classifile.utils import save_operation_log, load_all_operation_logs, remove_last_operation_log


class Organizer:
    def __init__(self, config: dict | None = None):
        self.config = config or load_config(get_user_config_path())

    def _get_ext_classifier(self, **overrides) -> ExtClassifier:
        params = {
            "rules": self.config.get("ext_rules", {}),
            "conflict_strategy": self.config.get("conflict_strategy", "suffix"),
            "unmatched_action": self.config.get("unmatched_action", "move_to_unclassified"),
            "unmatched_folder": self.config.get("unmatched_folder", "未分类"),
        }
        params.update(overrides)
        return ExtClassifier(**params)

    def _get_name_classifier(self, **overrides) -> NameClassifier:
        params = {
            "rules": self.config.get("name_rules", []),
            "conflict_strategy": self.config.get("conflict_strategy", "suffix"),
            "unmatched_action": self.config.get("unmatched_action", "move_to_unclassified"),
            "unmatched_folder": self.config.get("unmatched_folder", "未分类"),
        }
        params.update(overrides)
        return NameClassifier(**params)

    def _get_renamer(self, **overrides) -> Renamer:
        params = {
            "conflict_strategy": self.config.get("conflict_strategy", "suffix"),
        }
        params.update(overrides)
        return Renamer(**params)

    def _get_archiver(self, **overrides) -> Archiver:
        params = {
            "period": self.config.get("archive_period", "year_month"),
            "time_attr": self.config.get("archive_time_attr", "mtime"),
            "conflict_strategy": self.config.get("conflict_strategy", "suffix"),
            "compress": self.config.get("archive_compress", False),
        }
        params.update(overrides)
        return Archiver(**params)

    def classify_by_ext(
        self,
        source_dir: Path,
        target_dir: Path | None = None,
        recursive: bool = False,
        dry_run: bool = False,
        **overrides,
    ) -> list[dict]:
        classifier = self._get_ext_classifier(**overrides)
        operations = classifier.execute(source_dir, target_dir, recursive, dry_run)
        if not dry_run and operations:
            save_operation_log("ext_classify", operations)
        return operations

    def classify_by_name(
        self,
        source_dir: Path,
        target_dir: Path | None = None,
        recursive: bool = False,
        dry_run: bool = False,
        **overrides,
    ) -> list[dict]:
        classifier = self._get_name_classifier(**overrides)
        operations = classifier.execute(source_dir, target_dir, recursive, dry_run)
        if not dry_run and operations:
            save_operation_log("name_classify", operations)
        return operations

    def rename_files(
        self,
        source_dir: Path,
        transform,
        recursive: bool = False,
        extensions: list[str] | None = None,
        dry_run: bool = False,
        **overrides,
    ) -> list[dict]:
        renamer = self._get_renamer(**overrides)
        operations = renamer.execute(source_dir, transform, recursive, extensions, dry_run)
        if not dry_run and operations:
            save_operation_log("rename", operations)
        return operations

    def archive_files(
        self,
        source_dir: Path,
        target_dir: Path,
        recursive: bool = False,
        dry_run: bool = False,
        **overrides,
    ) -> list[dict]:
        archiver = self._get_archiver(**overrides)
        operations = archiver.execute(source_dir, target_dir, recursive, dry_run)
        if not dry_run and operations:
            save_operation_log("archive", operations)
        return operations

    def undo_last(self) -> list[dict]:
        from classifile.utils import get_last_operation
        last = get_last_operation()
        if not last:
            return []

        undo_ops = []
        created_dirs = set()
        planned: set[Path] = set()
        operations = reversed(last.get("operations", []))
        for op in operations:
            src = Path(op["src"])
            dst = Path(op["dst"]) if op["dst"] else None
            actual_dst = Path(op["actual_dst"]) if op.get("actual_dst") else None

            original_src = src
            current_location = actual_dst or dst

            if not current_location or not current_location.exists():
                undo_ops.append({
                    "src": str(current_location) if current_location else "",
                    "dst": str(original_src),
                    "status": "skipped",
                    "reason": "源文件不存在",
                })
                continue

            try:
                original_src.parent.mkdir(parents=True, exist_ok=True)
                from classifile.utils import resolve_conflict
                resolved = resolve_conflict(original_src, self.config.get("conflict_strategy", "suffix"), planned)
                if resolved is None:
                    undo_ops.append({
                        "src": str(current_location),
                        "dst": str(original_src),
                        "status": "skipped",
                        "reason": "目标冲突(跳过)",
                    })
                    continue

                planned.add(resolved)
                if current_location.parent != original_src.parent:
                    created_dirs.add(current_location.parent)

                shutil_move(current_location, resolved)
                undo_ops.append({
                    "src": str(current_location),
                    "dst": str(resolved),
                    "status": "success",
                })
            except Exception as e:
                undo_ops.append({
                    "src": str(current_location),
                    "dst": str(original_src),
                    "status": "failed",
                    "reason": str(e),
                })

        remove_last_operation_log()
        if undo_ops:
            save_operation_log("undo", undo_ops)

        self._cleanup_empty_dirs(created_dirs)

        return undo_ops

    def _cleanup_empty_dirs(self, dirs: set[Path]) -> None:
        import shutil
        for d in sorted(dirs, key=lambda p: len(p.parts), reverse=True):
            try:
                if d.exists() and d.is_dir() and not any(d.iterdir()):
                    shutil.rmtree(str(d), ignore_errors=True)
                    parent = d.parent
                    for _ in range(5):
                        if parent.exists() and parent.is_dir() and not any(parent.iterdir()):
                            shutil.rmtree(str(parent), ignore_errors=True)
                            parent = parent.parent
                        else:
                            break
            except Exception:
                pass


def shutil_move(src: Path, dst: Path) -> None:
    import shutil
    shutil.move(str(src), str(dst))
