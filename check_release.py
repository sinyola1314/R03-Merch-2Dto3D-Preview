"""发布前运行 python check_release.py 上次发布的提交 [稿箱内置版 HTML ...]。"""
import json
import re
import subprocess
import sys
from pathlib import Path


def release(html):
    match = re.search(r'<script type="application/json" id="r03-notes">(.*?)</script>', html, re.S)
    if not match:
        sys.exit("缺少进站更新公告")
    return json.loads(match[1])


if len(sys.argv) < 2:
    sys.exit(__doc__)
old = release(subprocess.check_output(["git", "show", sys.argv[1] + ":index.html"], text=True))
page = Path("index.html").read_text()
current = release(page)
version = current["v"]
if tuple(map(int, version.lstrip("V").split("."))) <= tuple(map(int, old["v"].lstrip("V").split("."))):
    sys.exit("请提升发布版本号")
for key in ("zh", "en", "full"):
    if not current[key] or current[key] == old[key]:
        sys.exit("请更新进站公告 " + key)
for file in ["index.html", *sys.argv[2:]]:
    html = Path(file).read_text()
    first = html.split('id="releaseDialog"', 1)[1].split("</details>", 1)[0]
    if not (f">{version}</a>" in html and f"{version} 更新公告" in first
            and re.search(r'''(?:_a|APP_VERSION)\s*=\s*['"]''' + re.escape(version) + r'''['"]''', html)
            and all(title in first for title in current["zh"])):
        sys.exit(file + " 顶栏、配置版本或公告与进站更新不一致")
    print(file, version, "通过")
