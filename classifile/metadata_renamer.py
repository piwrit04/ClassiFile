from __future__ import annotations

from pathlib import Path
from typing import Callable

from classifile.utils import resolve_conflict, execute_rename, scan_files


def _check_pillow() -> bool:
    try:
        import PIL.Image
        return True
    except ImportError:
        return False


def _check_mutagen() -> bool:
    try:
        import mutagen
        return True
    except ImportError:
        return False


def _check_exif() -> bool:
    try:
        import exif
        return True
    except ImportError:
        return False


def get_exif_date(file_path: Path) -> str | None:
    if _check_exif():
        try:
            import exif as exif_lib
            with open(file_path, "rb") as f:
                img = exif_lib.Image(f.read())
            if hasattr(img, "get") and "datetime_original" in img.get_all():
                date_str = img.get("datetime_original")
                return date_str.replace(":", "").replace(" ", "_")
        except Exception:
            pass

    if _check_pillow():
        try:
            from PIL import Image
            from PIL.ExifTags import Base as ExifBase
            img = Image.open(file_path)
            exif_data = img.getexif()
            if exif_data:
                date_tag = ExifBase.DateTimeOriginal
                date_str = exif_data.get(date_tag)
                if date_str:
                    return date_str.replace(":", "").replace(" ", "_")
        except Exception:
            pass

    return None


def get_audio_title(file_path: Path) -> str | None:
    if not _check_mutagen():
        return None
    try:
        import mutagen
        audio = mutagen.File(file_path)
        if audio is None:
            return None
        tags = audio.tags
        if tags is None:
            return None
        for key in ("title", "TIT2", "\u00a9nam"):
            if key in tags:
                val = tags[key]
                if isinstance(val, list):
                    return str(val[0])
                return str(val)
    except Exception:
        pass
    return None


def is_metadata_available() -> dict[str, bool]:
    return {
        "exif_date": _check_exif() or _check_pillow(),
        "audio_title": _check_mutagen(),
    }


def create_metadata_transform(mode: str = "exif_date") -> Callable[[str, Path], str]:
    def transform(stem: str, file_path: Path) -> str:
        match mode:
            case "exif_date":
                date_str = get_exif_date(file_path)
                if date_str:
                    return date_str
                return stem
            case "audio_title":
                title = get_audio_title(file_path)
                if title:
                    clean = "".join(c for c in title if c not in r'\/:*?"<>|')
                    return clean.strip() or stem
                return stem
            case _:
                return stem
    return transform
