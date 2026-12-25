# AGENTS.md — 大泉衛生 業務ツール ハブ

**このファイルは Codex と Claude Code の両方が読みます。** どちらが作業する場合も、
**まず下の「作業を始める前に」を実行してから**コードに触ってください。

---

## 作業を始める前に（必ず）

```bash
git pull --rebase origin gh-pages
```

**Codex と Claude Code が同じリポジトリを同じ日に触ります。** 実際に 2026-12-25 に衝突しました
（Claude が作業中に Codex がハブを全面的に作り直し、push が弾かれた）。
`git pull --rebase` を省くと、相手の仕事を上書きするか、やり直しになります。

そのうえで、この3つを読んでください。

| ファイル | 中身 |
|---|---|
| `PROGRESS.md` | いまどこまで進んだか。何を試して、どこまで動いたか |
| `TODO.md` | 次に何をやるか。何ができたら終わりか |
| `DESIGN.md` | どう作ってあるか。なぜその作り方を選んだか |

---

## 作業の区切りごとに（必ず）

1. `PROGRESS.md` に**やったことと確認結果**を追記する（日付つき）
2. `TODO.md` から終わった項目を消し、気づいた項目を足す
3. 作り方の方針を変えたら `DESIGN.md` を直す
4. commit して **`git push origin HEAD:gh-pages`**

**全部終わってから書くのでは間に合いません。** 途中で中断されても次の担当が続けられるよう、
区切りごとに更新してください。

---

## このリポジトリの基本

- **公開先**: https://osaka-daisen.github.io/daisen-tools/
- **公開ブランチ**: `gh-pages`（default branch も `gh-pages`）
- ビルドなし。HTML/JS/CSS をそのまま配信しています

| ファイル | 役割 |
|---|---|
| `index.html` | ハブ本体。サイドバー＋iframe 構成（2026-12-25 に Codex が作り直し） |
| `tools-menu.html` | 全ツール一覧。**新しいツールの入口はここに足す** |
| `doclog.js` | 全ツール共通。PDFのファイル名と、書類作成履歴の送信 |
| `rireki.html` | 書類作成履歴の閲覧 |
| `kuchikomi.html` | クチコミ依頼ツール |
| `review_card.png` | クチコミ依頼カード（A6・印刷用） |

---

## 触ってはいけないもの

### 1. 書類作成履歴APIのデプロイID

```
https://script.google.com/macros/s/AKfycbzmSkDq9_8PAc706RNqccvp0zFKVcUiO2fkwYEAxzcE41-fgMbZ-EOf9dQz5wXXnRuW/exec
```

このURLは **8か所に埋まっています**（doclog.js・rireki.html・kuchikomi.html・各ツール）。
**新しいデプロイIDを発行するとURLが変わり、全部直す必要があります。**
GASのコードを変えるときは既存IDを使い回してください。

```bash
clasp create-version "変更内容"
clasp update-deployment -V <新しい番号> AKfycbzmSkDq9_8PAc706RNqccvp0zFKVcUiO2fkwYEAxzcE41-fgMbZ-EOf9dQz5wXXnRuW
```

### 2. POST の Content-Type

`text/plain;charset=utf-8` です。**`application/json` にすると CORS の preflight (OPTIONS) が飛び、
Apps Script は OPTIONS を返せないので失敗します。**

### 3. `DocLog.record()` の失敗時の挙動

**履歴の送信に失敗しても印刷は止めない**設計です（最大1.2秒で次へ進む）。
履歴より、書類が出ることのほうが業務上は大事なためです。ここは変えないでください。

---

## 他のリポジトリを触るとき

このハブから開くツールは**別リポジトリ**です。触る前に必ず確認してください。

```bash
gh api repos/osaka-daisen/<repo>/pages --jq .source.branch
```

**`daisen-fax-tool` は default branch が `master`、公開ブランチが `gh-pages` で、
しかも `gh-pages` のほうが新しい**という罠があります。素で clone すると古い方が取れます。

各リポジトリにも `AGENTS.md` を置いてあります。そちらを先に読んでください。

---

## 人間に確認すること

- **公開するもの（GitHub Pages に出るもの）を増やすとき** — 社内向けでも、URLを知っていれば誰でも読めます
- **顧客データを扱うとき** — 顧客名・電話番号・金額が画面に出る設計にする前に、木村氏に確認してください
- **Google のクチコミまわり** — 規約違反の頼み方（対価・星の指定・選別）は絶対に実装しないこと
