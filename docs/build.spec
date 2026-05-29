import sys
from PyInstaller.utils.hooks import collect_data_files

datas = [
    ("classifile/default_config.json", "classifile"),
    ("classifile/web/favicon.ico", "classifile/web"),
    ("classifile/web/logo.png", "classifile/web"),
    ("classifile/web/index.html", "classifile/web"),
    ("classifile/web/app.js", "classifile/web"),
    ("classifile/web/styles/main.css", "classifile/web/styles"),
    ("classifile/web/components/archive.js", "classifile/web/components"),
    ("classifile/web/components/ext-classify.js", "classifile/web/components"),
    ("classifile/web/components/name-classify.js", "classifile/web/components"),
    ("classifile/web/components/rename.js", "classifile/web/components"),
]

a = Analysis(
    ["classifile/__main__.py"],
    pathex=[],
    binaries=[],
    datas=datas,
    hiddenimports=["classifile", "pywebview"],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[
        "tkinter",
        "customtkinter",
        "PyQt5",
        "PySide6",
        "qfluentwidgets",
        "siui",
        "idlelib",
        "unittest",
        "test",
        "tests",
        "setuptools",
        "pip",
        "wheel",
    ],
    noarchive=False,
)
pyz = PYZ(a.pure)
exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name="ClassiFile",
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=False,
    icon="classifile/web/favicon.ico",
)
