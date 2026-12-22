"""はてなブログとSubstackのフィードを読み、data/feeds.json に書き出す。
GitHub Actions（.github/workflows/update-feeds.yml）から1日4回実行される。
標準ライブラリだけで動く。
"""
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

FEEDS = {
    "weekly": "https://kirinsha-report.hatenablog.com/feed",
    "shuho": "https://kirinsha.substack.com/feed",
}
LIMIT = 5
OUT = Path(__file__).resolve().parent.parent / "data" / "feeds.json"
JST = timezone(timedelta(hours=9))
ATOM = "{http://www.w3.org/2005/Atom}"


def parse_date(text):
    if not text:
        return ""
    text = text.strip()
    try:
        d = datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError:
        try:
            d = parsedate_to_datetime(text)
        except (TypeError, ValueError):
            return ""
    return d.astimezone(JST).strftime("%Y-%m-%d")


def read_feed(url):
    req = urllib.request.Request(url, headers={"User-Agent": "kirin-sha.github.io feed updater"})
    with urllib.request.urlopen(req, timeout=30) as res:
        root = ET.fromstring(res.read())
    items = []
    if root.tag == ATOM + "feed":  # Atom（はてなブログの /feed）
        for e in root.findall(ATOM + "entry"):
            link = ""
            for l in e.findall(ATOM + "link"):
                if l.get("rel", "alternate") == "alternate":
                    link = l.get("href", "")
            # はてなブログは記事のURLに公開日が入っているので、それを使う（更新日に引きずられない）
            m = re.search(r"/entry/(\d{4})/(\d{2})/(\d{2})/", link)
            date = f"{m[1]}-{m[2]}-{m[3]}" if m else parse_date(e.findtext(ATOM + "published") or e.findtext(ATOM + "updated"))
            items.append({
                "title": (e.findtext(ATOM + "title") or "").strip(),
                "url": link,
                "date": date,
            })
    else:  # RSS 2.0（Substack）
        for i in root.iter("item"):
            items.append({
                "title": (i.findtext("title") or "").strip(),
                "url": (i.findtext("link") or "").strip(),
                "date": parse_date(i.findtext("pubDate")),
            })
    return [it for it in items if it["title"] and it["url"].startswith("https://")][:LIMIT]


def main():
    old = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
    data = {"updated": old.get("updated", "")}
    changed = False
    for key, url in FEEDS.items():
        try:
            items = read_feed(url)
        except Exception as e:  # 読めなかったフィードは前回の内容を残す
            print(f"{key}: 読み込めませんでした ({e})", file=sys.stderr)
            items = old.get(key, [])
        data[key] = items
        if items != old.get(key):
            changed = True
    if changed:
        data["updated"] = datetime.now(JST).strftime("%Y-%m-%d %H:%M")
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("changed" if changed else "no change")


if __name__ == "__main__":
    main()
