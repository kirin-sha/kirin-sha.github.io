"""Issueの本文にあるXの投稿URLを data/x_posts.json に追加する（または外す）。
.github/workflows/x-post-from-issue.yml から、kirin-sha が開いたIssueのときだけ実行される。
入力は環境変数 ISSUE_TITLE と ISSUE_BODY。結果を標準出力の最後の行に書く。
"""
import json
import os
import re
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "data" / "x_posts.json"
KEEP = 20  # ファイルに残す件数（トップページに出るのは先頭の5件）
PATTERN = re.compile(r"https://(?:www\.|mobile\.)?(?:x|twitter)\.com/kirinsha_keycap/status/(\d+)", re.I)


def main():
    title = os.environ.get("ISSUE_TITLE", "")
    body = os.environ.get("ISSUE_BODY", "")
    m = PATTERN.search(body)
    if not m:
        print("NG: @kirinsha_keycap の投稿のリンクが見つかりませんでした")
        sys.exit(1)
    url = f"https://x.com/kirinsha_keycap/status/{m.group(1)}"
    data = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {"posts": []}
    posts = [p for p in data.get("posts", []) if p != url]
    if "外す" in title:
        result = f"外しました: {url}"
    else:
        posts.insert(0, url)
        result = f"追加しました: {url}"
    data["posts"] = posts[:KEEP]
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(result)


if __name__ == "__main__":
    main()
