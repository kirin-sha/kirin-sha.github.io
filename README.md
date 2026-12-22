# kirin-sha.github.io

キリン舎（KIRINSHA）のホームページです。公開URLは https://kirin-sha.github.io/ です。

ビルドの手順はなく、HTML・CSS・JavaScriptのファイルをそのままGitHub Pagesで配信します。

## ファイルの構成

| ファイル | 中身 |
| --- | --- |
| `index.html` | ページ本体。上の写真、プロフィール、リンク、タブ、投稿を並べる枠 |
| `assets/css/style.css` | 見た目。色は先頭の `:root` で変えられます |
| `assets/js/main.js` | `data/` のJSONを読んで、キーボードと週報を投稿の形で並べます |
| `assets/img/logo.svg` | キリン舎のロゴ |
| `data/works.json` | 公開しているキーボードの一覧。キーボードごとに紹介ページ・ビルドガイド・設計データのリンクを書きます（公開済みのものだけを書きます） |
| `data/feeds.json` | 週報、ブログ、note、Shuhoの新着と、BOOTHの商品（タイトル・リンク・日付・画像のURL）。GitHub Actionsが自動で書き換えます。画像はHPに保存せず、元のサイトから直接表示します |
| `scripts/fetch_feeds.py` | はてなブログ（週報・ブログ）、note、Substackのフィードと、BOOTHの商品一覧（1ページ目、12件まで）を読むスクリプト。BOOTHの商品はHPの「BOOTH」タブに画像のタイルで並びます。読むフィードは先頭の `FEEDS` に書きます |
| `.github/workflows/update-feeds.yml` | 週報・ブログ・note・Substackの新着を週1回（月曜9時）読む設定。BOOTHの商品一覧もここで読みます。SubstackはGitHubからの読み込みを断るため、[RSS2JSON](https://rss2json.com/)（鍵・登録なし）を通して読みます |

## よくある変更

- **キーボードを足す:** 公開したキーボードだけを、`data/works.json` の `keyboards` に足します（`name` と、紹介ページ・ビルドガイド・設計データの `links`）。
- **固定の投稿の写真を変える:** 写真を `assets/img/` に置き、`data/works.json` の `feature.image` に `assets/img/ファイル名.jpg` と書きます。上の帯の写真は `index.html` の `cover` で指定しています。
- **ロゴを差し替える:** `assets/img/logo.svg` を新しいロゴのファイルで上書きします（PNGにするときは `index.html` の2か所の `logo.svg` も直します）。
- **ブログの新着をすぐ更新する:** GitHubのActionsタブで「ブログの新着を更新」を開き、Run workflow を押します。

## 手元で確認する

`fetch` でJSONを読むので、ファイルを直接開くのではなく、簡易サーバーで開きます。

```
python -m http.server 8000
```

ブラウザで http://localhost:8000 を開きます。
