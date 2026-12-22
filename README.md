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

トップページのXの欄には、`data/x_posts.json` の先頭5件が1件ずつ埋め込まれます。Xの公式のタイムライン埋め込みは、Xにログインしていない人には表示されないため使っていません。

### 投稿を追加する・外す

1. 管理用ページ https://kirin-sha.github.io/admin.html を開き、Xの投稿のリンクを貼って「追加」（または「外す」）を押します。
2. GitHubのIssue作成画面が開くので「Submit new issue」を押します。
3. GitHub Actions（`.github/workflows/x-post-from-issue.yml`）が `data/x_posts.json` を書き換え、Issueに結果を書いて閉じます。1分ほどでトップページに反映されます。

処理されるのは、kirin-sha のアカウントが開いた、タイトルが「X投稿を追加」「X投稿を外す」のIssueだけです。

### iPhoneのショートカット

Xアプリの共有メニューから、管理用ページを開かずにIssue作成画面を開けます。

1. ショートカットアプリで新規ショートカットを作り、「共有シートに表示」をオンにします（受け取る種類は「URL」と「テキスト」）。
2. 「テキストをURLエンコード」を追加し、入力を「ショートカットの入力」にします。
3. 「URL」を追加し、`https://github.com/kirin-sha/kirin-sha.github.io/issues/new?title=X%E6%8A%95%E7%A8%BF%E3%82%92%E8%BF%BD%E5%8A%A0&body=` の後ろに「URLエンコードされたテキスト」を入れます。
4. 「URLを開く」を追加します。

## 手元で確認する

`fetch` でJSONを読むので、ファイルを直接開くのではなく、簡易サーバーで開きます。

```
python -m http.server 8000
```

ブラウザで http://localhost:8000 を開きます。
