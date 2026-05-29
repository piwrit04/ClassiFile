from __future__ import annotations

import json
import threading
from pathlib import Path

import webview

from classifile.config import load_config, get_user_config_path, save_config, DEFAULT_EXT_RULES
from classifile.ext_classifier import ExtClassifier
from classifile.name_classifier import NameClassifier
from classifile.renamer import Renamer
from classifile.archiver import Archiver
from classifile.organizer import Organizer
from classifile.metadata_renamer import is_metadata_available, create_metadata_transform


class Api:
    def __init__(self):
        self.config = load_config(get_user_config_path())
        self.organizer = Organizer(self.config)
        self._window = None
        self._saved_rect = None

    def _set_window(self, window):
        self._window = window

    def minimize(self):
        if self._window:
            self._window.minimize()

    def maximize_window(self, width, height):
        if self._window:
            self._saved_rect = (self._window.x, self._window.y, self._window.width, self._window.height)
            self._window.resize(width, height)
            self._window.move(0, 0)

    def restore_window(self):
        if self._window and hasattr(self, '_saved_rect') and self._saved_rect:
            x, y, w, h = self._saved_rect
            self._window.move(x, y)
            self._window.resize(w, h)
            self._saved_rect = None

    def close(self):
        if self._window:
            self._window.destroy()

    def _push_progress(self, current: int, total: int):
        if self._window:
            pct = round(current / total * 100) if total > 0 else 0
            self._window.evaluate_js(
                f"window.__classifile_progress && window.__classifile_progress({current},{total},{pct})"
            )

    def select_folder(self) -> str | None:
        result = self._window.create_file_dialog(webview.FileDialog.FOLDER)
        if result and len(result) > 0:
            return result[0]
        return None

    def get_config(self) -> dict:
        return self.config

    def save_user_config(self, config_json: str) -> bool:
        try:
            data = json.loads(config_json)
            save_config(data, get_user_config_path())
            self.config = load_config(get_user_config_path())
            self.organizer = Organizer(self.config)
            return True
        except Exception as e:
            return False

    def check_metadata_available(self) -> dict:
        return is_metadata_available()

    def open_folder(self, path: str) -> bool:
        import subprocess
        try:
            subprocess.Popen(f'explorer "{path}"')
            return True
        except Exception:
            return False

    def ext_classify_preview(self, src: str, dst: str | None,
                              recursive: bool, conflict: str, unmatched: str) -> list[dict]:
        try:
            src_path = Path(src)
            dst_path = Path(dst) if dst else None
            classifier = ExtClassifier(
                rules=self.config.get("ext_rules", DEFAULT_EXT_RULES),
                conflict_strategy=conflict,
                unmatched_action=unmatched,
            )
            results = classifier.preview(src_path, dst_path, recursive)
            return self._serialize_preview(results)
        except Exception as e:
            return [{"error": str(e)}]

    def ext_classify_execute(self, src: str, dst: str | None,
                              recursive: bool, conflict: str, unmatched: str) -> list[dict]:
        try:
            src_path = Path(src)
            dst_path = Path(dst) if dst else None
            result = self.organizer.classify_by_ext(
                src_path, dst_path, recursive, dry_run=False,
                conflict_strategy=conflict, unmatched_action=unmatched,
            )
            return result
        except Exception as e:
            return [{"error": str(e)}]

    def name_classify_preview(self, src: str, dst: str | None,
                               recursive: bool, rules_json: str, unmatched: str) -> list[dict]:
        try:
            src_path = Path(src)
            dst_path = Path(dst) if dst else None
            rules = json.loads(rules_json) if isinstance(rules_json, str) else rules_json
            classifier = NameClassifier(
                rules=rules,
                conflict_strategy="suffix",
                unmatched_action=unmatched,
            )
            results = classifier.preview(src_path, dst_path, recursive)
            return self._serialize_preview(results)
        except Exception as e:
            return [{"error": str(e)}]

    def name_classify_execute(self, src: str, dst: str | None,
                               recursive: bool, rules_json: str, unmatched: str) -> list[dict]:
        try:
            src_path = Path(src)
            dst_path = Path(dst) if dst else None
            rules = json.loads(rules_json) if isinstance(rules_json, str) else rules_json
            result = self.organizer.classify_by_name(
                src_path, dst_path, recursive, dry_run=False,
                rules=rules, unmatched_action=unmatched,
            )
            return result
        except Exception as e:
            return [{"error": str(e)}]

    def rename_preview(self, src: str, mode: str, params_json: str,
                        recursive: bool, ext_filter_json: str | None) -> list[dict]:
        try:
            src_path = Path(src)
            params = json.loads(params_json) if isinstance(params_json, str) else params_json
            ext_filter = json.loads(ext_filter_json) if ext_filter_json else None
            transform = self._build_rename_transform(mode, params)
            if transform is None:
                return [{"error": "无效的重命名参数"}]
            renamer = Renamer(conflict_strategy="suffix")
            results = renamer.preview(src_path, transform, recursive, ext_filter)
            return self._serialize_preview(results, is_rename=True)
        except Exception as e:
            return [{"error": str(e)}]

    def rename_execute(self, src: str, mode: str, params_json: str,
                        recursive: bool, ext_filter_json: str | None) -> list[dict]:
        try:
            src_path = Path(src)
            params = json.loads(params_json) if isinstance(params_json, str) else params_json
            ext_filter = json.loads(ext_filter_json) if ext_filter_json else None
            transform = self._build_rename_transform(mode, params)
            if transform is None:
                return [{"error": "无效的重命名参数"}]
            result = self.organizer.rename_files(
                src_path, transform, recursive, ext_filter, dry_run=False,
            )
            return result
        except Exception as e:
            return [{"error": str(e)}]

    def archive_preview(self, src: str, dst: str, recursive: bool,
                         period: str, time_attr: str, compress: bool) -> list[dict]:
        try:
            src_path = Path(src)
            dst_path = Path(dst)
            archiver = Archiver(
                period=period, time_attr=time_attr,
                conflict_strategy="suffix", compress=compress,
            )
            results = archiver.preview(src_path, dst_path, recursive)
            return self._serialize_preview(results)
        except Exception as e:
            return [{"error": str(e)}]

    def archive_execute(self, src: str, dst: str, recursive: bool,
                         period: str, time_attr: str, compress: bool) -> list[dict]:
        try:
            src_path = Path(src)
            dst_path = Path(dst)
            result = self.organizer.archive_files(
                src_path, dst_path, recursive, dry_run=False,
                period=period, time_attr=time_attr, compress=compress,
            )
            return result
        except Exception as e:
            return [{"error": str(e)}]

    def undo_last(self) -> list[dict]:
        try:
            result = self.organizer.undo_last()
            return result if result else []
        except Exception as e:
            return [{"error": str(e)}]

    def _build_rename_transform(self, mode: str, params: dict):
        match mode:
            case "replace":
                old = params.get("find", "")
                new = params.get("replace", "")
                if not old:
                    return None
                return lambda stem, fp, _o=old, _n=new: stem.replace(_o, _n)
            case "prefix_suffix":
                prefix = params.get("prefix", "")
                suffix = params.get("suffix", "")
                if not prefix and not suffix:
                    return None
                return lambda stem, fp, _p=prefix, _s=suffix: f"{_p}{stem}{_s}"
            case "sequential":
                template = params.get("template", "{name}_{idx}")
                start = int(params.get("start", 1))
                digits = int(params.get("digits", 3))
                counter = {"val": start}
                def seq_transform(stem, fp, _t=template, _d=digits, _c=counter):
                    result = Renamer.sequential_rename(stem, _c["val"], _d, _t)
                    _c["val"] += 1
                    return result
                return seq_transform
            case "case":
                case_mode = params.get("case_mode", "lower")
                return lambda stem, fp, _m=case_mode: Renamer.case_convert(stem, _m)
            case "delete":
                text = params.get("text", "")
                if not text:
                    return None
                return lambda stem, fp, _t=text: stem.replace(_t, "")
            case "metadata":
                meta_mode = params.get("mode", "exif_date")
                return create_metadata_transform(meta_mode)
            case _:
                return None

    def _serialize_preview(self, results: list[dict], is_rename: bool = False) -> list[dict]:
        serialized = []
        for item in results:
            entry = {
                "src": str(item["src"]),
                "dst": str(item["dst"]) if item.get("dst") else "",
                "action": item["action"],
                "reason": item.get("reason", ""),
            }
            if is_rename and item.get("dst"):
                entry["new_name"] = Path(str(item["dst"])).name
            if item.get("subfolder"):
                entry["subfolder"] = item["subfolder"]
            serialized.append(entry)
        return serialized
