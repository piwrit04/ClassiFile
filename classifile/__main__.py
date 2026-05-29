import sys

print("ClassiFile 启动中...", flush=True)

def main():
    try:
        import webview
        from classifile.api import Api
        from classifile.assets import get_asset_path

        api = Api()

        html_path = get_asset_path("web") / "index.html"
        icon_path = get_asset_path("web") / "favicon.ico"
        print(f"加载页面: {html_path}", flush=True)

        window = webview.create_window(
            "ClassiFile",
            str(html_path),
            js_api=api,
            width=1080,
            height=720,
            min_size=(800, 550),
            text_select=True,
            frameless=True,
            icon=str(icon_path),
        )

        api._set_window(window)

        def center_window():
            try:
                screen = window.screen
                if screen:
                    sw = screen["width"]
                    sh = screen["height"]
                    x = (sw - 1080) // 2
                    y = (sh - 720) // 2
                    window.move(x, y)
            except Exception:
                pass

        print("ClassiFile 窗口已创建，等待加载...", flush=True)
        webview.start(center_window, debug=False)

    except ImportError as e:
        print(f"启动失败，缺少依赖: {e}", flush=True)
        print("请运行: pip install pywebview", flush=True)
        sys.exit(1)
    except Exception as e:
        print(f"启动出错: {e}", flush=True)
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    main()
