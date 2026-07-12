# TODOアプリ

React + Express + SQLite 構成のTODOアプリ。

## 構成

- `server/` — Express + better-sqlite3 によるREST API (ポート 3001)
- `client/` — Vite + React によるフロントエンド (ポート 5173、`/api` を server へプロキシ)

## セットアップと起動

```bash
# バックエンド
cd server
npm install
npm run dev      # http://localhost:3001

# フロントエンド (別ターミナル)
cd client
npm install
npm run dev       # http://localhost:5173
```

ブラウザで http://localhost:5173 を開く。

### 2回目以降の起動

`npm install` 済みであれば、以下の2コマンドをそれぞれ別ターミナルで実行するだけでよい。

```bash
# ターミナル1: バックエンド
cd server && npm run dev      # http://localhost:3001

# ターミナル2: フロントエンド
cd client && npm run dev      # http://localhost:5173
```

起動後、ブラウザで http://localhost:5173 を開く。

> Dev Container / Codespaces 環境で開いても真っ白になる場合、Vite がループバックアドレスのみで待ち受けていてポートフォワーディングが機能していない可能性がある。`client/vite.config.js` の `server.host: true` が設定されていることを確認する。

## API

| メソッド | パス | 説明 |
|---|---|---|
| GET | /api/todos | 全件取得 |
| POST | /api/todos | 追加 (`{ title }`) |
| PUT | /api/todos/:id | 更新 (`{ title?, completed? }`) |
| DELETE | /api/todos/:id | 削除 |

## 機能

- タスクの追加・削除
- チェックボックスで完了/未完了の切り替え
- タイトルをダブルクリックして編集
- すべて/未完了/完了済みでフィルタ
- SQLiteファイル (`server/todo.db`) にデータを永続化
