# -*- mode: python ; coding: utf-8 -*-


a = Analysis(
    ['classifile\\__main__.py'],
    pathex=[],
    binaries=[],
    datas=[('classifile/web', 'web'), ('classifile/default_config.json', 'classifile')],
    hiddenimports=['webview', 'classifile.api', 'classifile.assets', 'classifile.config', 'classifile.utils', 'classifile.ext_classifier', 'classifile.name_classifier', 'classifile.archiver', 'classifile.renamer', 'classifile.organizer', 'classifile.metadata_renamer'],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name='ClassiFile',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=['classifile\\web\\favicon.ico'],
)
