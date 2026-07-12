# TODOアプリ

React製のTODOアプリ。データはブラウザの `localStorage` に保存され、GitHub Pagesで公開されている。

**公開URL: https://korehitoa.github.io/ClaudeCodeTest/**

## 構成

- `client/` — Vite + React によるフロントエンド。データは `localStorage` に永続化 (サーバー不要)
- `server/` — Express + better-sqlite3 によるREST API (現在client からは使用していない。サーバーサイド永続化が必要になった場合の参考実装として残置)

## GitHub Pagesへのデプロイ

`main` ブランチの `todo/client/**` に変更がpushされると `.github/workflows/deploy-pages.yml` が自動でビルド・公開する (手動実行も `workflow_dispatch` で可能)。

初回のみ、リポジトリの Settings → Pages → Build and deployment → Source を **GitHub Actions** に設定しておく必要がある。

## セットアップと起動 (ローカル)

```bash
cd client
npm install
npm run dev       # http://localhost:5173
```

ブラウザで http://localhost:5173 を開く。2回目以降は `npm install` は不要で `npm run dev` のみでよい。

> Dev Container / Codespaces 環境で開いても真っ白になる場合、Vite がループバックアドレスのみで待ち受けていてポートフォワーディングが機能していない可能性がある。`client/vite.config.js` の `server.host: true` が設定されていることを確認する。

## 機能

- タスクの追加・削除
- チェックボックスで完了/未完了の切り替え
- タイトルをダブルクリックして編集
- すべて/未完了/完了済みでフィルタ
- `localStorage` にデータを永続化 (ブラウザ・端末ごとに別データ)

## server/ (未使用の参考実装)

`server/` はExpress + better-sqlite3によるREST API。以前はclientがこれ経由でデータを永続化していたが、GitHub Pagesでの静的公開に伴いclientは `localStorage` 版に変更したため現在は接続していない。

```bash
cd server
npm install
npm run dev       # http://localhost:3001
```

サーバーサイド永続化に戻す場合は `client/src/App.jsx` の `storage.js` 呼び出しを `fetch` ベースの実装に戻すこと。
