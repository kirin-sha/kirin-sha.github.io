"""週報・メインブログ（はてなブログ）、note、Substackのフィード、BOOTHの商品一覧を読み、data/feeds.json に書き出す。
.github/workflows/update-feeds.yml から週1回（月曜9時）実行される。
Substackは GitHub のサーバーからの読み込みを断るため、読めないときは RSS2JSON（鍵なし）を通して読む。
BOOTHには公開のフィードがないため、ショップの商品一覧の1ページ目だけを読み、商品名とリンクを取り出す。
BOOTHの一覧には出品日が出ないので、前回の一覧になかった商品にだけ、見つけた日を日付として付ける。
標準ライブラリだけで動く。
"""
import argparse
import html
import json
import re
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

FEEDS = {
    "weekly": "https://kirinsha-report.hatenablog.com/feed",
    "blog": "https://kirinsha-keycaps.hatenablog.com/feed",
    "note": "https://note.com/kirinsha_keycap/rss",
    "shuho": "https://kirinsha.substack.com/feed",
}
BOOTH_ITEMS = "https://kirinsha.booth.pm/items"
# 一覧ページは商品の情報をJSONでページに埋め込んでいるので、そこから商品のURLと名前を取る
BOOTH_URL_RE = re.compile(r'"shop_item_url":"(https://kirinsha\.booth\.pm/items/\d+)"')
BOOTH_NAME_RE = re.compile(r'"product_name":"((?:[^"\\]|\\.)*)"')
# Substackの /feed が読めないときに通す中継（https://rss2json.com/docs）
RELAY = "https://api.rss2json.com/v1/api.json?rss_url="
SUBSTACK_PREFIX = "https://kirinsha.substack.com/"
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


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "kirin-sha.github.io feed updater"})
    with urllib.request.urlopen(req, timeout=30) as res:
        return res.read()


def read_via_relay(feed_url):
    """RSS2JSON を通してフィードを読む。タイトル・リンク・日付だけを文字として取り出す。"""
    data = json.loads(fetch(RELAY + urllib.parse.quote(feed_url, safe="")))
    if data.get("status") != "ok":
        raise RuntimeError(data.get("message") or "RSS2JSON がエラーを返しました")
    items = []
    for i in data.get("items") or []:
        title = html.unescape(re.sub(r"<[^>]+>", "", i.get("title") or "")).strip()
        link = (i.get("link") or "").strip()
        pub = (i.get("pubDate") or "").strip()
        date = parse_date(pub.replace(" ", "T") + "+00:00") if pub else ""
        if title and link.startswith(SUBSTACK_PREFIX):  # Substackの記事のURLだけを残す
            items.append({"title": title, "url": link, "date": date})
    return items[:LIMIT]


def read_booth(old_items):
    """BOOTHの商品一覧（1ページ目）から、商品名とリンクを新しい順に取り出す。"""
    page = fetch(BOOTH_ITEMS).decode("utf-8", "replace")
    known = {it["url"]: it.get("date", "") for it in old_items}
    today = datetime.now(JST).strftime("%Y-%m-%d")
    items, seen = [], set()
    text = html.unescape(page)
    for m in BOOTH_URL_RE.finditer(text):
        url = m.group(1)
        n = BOOTH_NAME_RE.search(text, m.end(), m.end() + 3000)
        if not n or url in seen:
            continue
        title = json.loads('"' + n.group(1) + '"').strip()
        if not title:
            continue
        seen.add(url)
        # 前回の一覧があり、そこになかった商品だけを新着として今日の日付にする
        date = known.get(url, today if old_items else "")
        items.append({"title": title, "url": url, "date": date})
    # 商品名の周りのキーをログに出す（長い名前の取り方を調べるため）
    m = BOOTH_URL_RE.search(text)
    if m:
        print("booth: " + text[max(0, m.start() - 900):m.start()].replace("\n", " "), file=sys.stderr)
    return items[:LIMIT]


def read_feed(url):
    root = ET.fromstring(fetch(url))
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
    else:  # RSS 2.0（note、Substack）
        for i in root.iter("item"):
            items.append({
                "title": (i.findtext("title") or "").strip(),
                "url": (i.findtext("link") or "").strip(),
                "date": parse_date(i.findtext("pubDate")),
            })
    return [it for it in items if it["title"] and it["url"].startswith("https://")][:LIMIT]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", choices=sorted([*FEEDS, "booth"]), help="これだけを読む")
    args = ap.parse_args()
    keys = [args.only] if args.only in FEEDS else ([] if args.only else list(FEEDS))

    old = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
    data = {"updated": old.get("updated", "")}
    for key in [*FEEDS, "booth"]:  # 今回読まないものは前回の内容を残す
        data[key] = old.get(key, [])
    changed = False
    for key in keys:
        url = FEEDS[key]
        items = None
        try:
            items = read_feed(url)
        except Exception as e:
            print(f"{key}: 読み込めませんでした ({e})", file=sys.stderr)
            if key == "shuho":
                try:
                    items = read_via_relay(url)
                    print(f"{key}: RSS2JSON 経由で {len(items)} 件読みました")
                except Exception as e2:
                    print(f"{key}: RSS2JSON 経由でも読み込めませんでした ({e2})", file=sys.stderr)
        if not items:  # 読めなかった、または0件のときは前回の内容を残す
            continue
        data[key] = items
        if items != old.get(key):
            changed = True
    if not args.only or args.only == "booth":
        try:
            booth = read_booth(old.get("booth", []))
            print(f"booth: {len(booth)} 件読みました")
            if booth:
                if booth != old.get("booth"):
                    changed = True
                data["booth"] = booth
        except Exception as e:
            print(f"booth: 読み込めませんでした ({e})", file=sys.stderr)
    if changed:
        data["updated"] = datetime.now(JST).strftime("%Y-%m-%d %H:%M")
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("changed" if changed else "no change")


if __name__ == "__main__":
    main()
