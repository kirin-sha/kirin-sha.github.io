# kirin-sha.github.io

キリン舎（KIRINSHA）のホームページです。公開URLは https://kirin-sha.github.io/ です。

ビルドの手順はなく、HTML・CSS・JavaScriptのファイルをそのままGitHub Pagesで配信します。

## ファイルの構成

| ファイル | 中身 |
| --- | --- |
| `index.html` | ページ本体。プロフィール、リンク、各カードの枠 |
| `assets/css/style.css` | 見た目。色は先頭の `:root` で変えられます |
| `assets/js/main.js` | `data/` のJSONを読んでカードに表示します |
| `assets/img/logo.svg` | 仮のロゴ。本物のロゴに差し替えます |
| `data/works.json` | 公開しているキーボードの一覧。手で書き換えます（公開済みのものだけを書きます） |
| `data/x_posts.json` | HPに埋め込むXの投稿のURL。手で書き換えます |
| `data/feeds.json` | 週報とShuhoの新着。GitHub Actionsが自動で書き換えます |
| `scripts/fetch_feeds.py` | はてなブログとSubstackのフィードを読むスクリプト |
| `.github/workflows/update-feeds.yml` | 上のスクリプトを6時間ごとに動かす設定 |

## よくある変更

- **キーボードを足す:** 公開したキーボードだけを、`data/works.json` の `works` に1行足します。
- **トップのキーボードの写真を入れる:** 写真を `assets/img/` に置き、`data/works.json` の `feature.image` に `assets/img/ファイル名.jpg` と書きます。
- **ロゴを差し替える:** `assets/img/logo.svg` を本物のロゴのファイルで上書きします（PNGにするときは `index.html` の2か所の `logo.svg` も直します）。
- **ブログの新着をすぐ更新する:** GitHubのActionsタブで「ブログの新着を更新」を開き、Run workflow を押します。

## Xの投稿

HPに載せたいXの投稿のURLを、`data/x_posts.json` の `posts` に書きます（上から5件まで表示されます）。

```json
{
  "posts": [
    "https://x.com/kirinsha_keycap/status/1234567890123456789"
  ]
}
```

Xの公式のタイムライン埋め込みは、Xにログインしていない人には表示されないため使っていません。1件ずつの投稿の埋め込みは、ログインしていない人にも表示されます。

## 手元で確認する

`fetch` でJSONを読むので、ファイルを直接開くのではなく、簡易サーバーで開きます。

```
python -m http.server 8000
```

ブラウザで http://localhost:8000 を開きます。
