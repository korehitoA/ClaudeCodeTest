# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクトの状態

営業日報システム。現時点では `docs/` の仕様書とディレクトリ骨格のみが存在し、実装（`package.json` 含む）は未着手。
コードを書き始める際は、まず本仕様に沿って Next.js プロジェクトの初期化（`npm install` 等）から行うこと。
開発コマンド（`npm run dev` / `lint` / `test` 等）は package.json 作成後に本ファイルへ追記する。

## 仕様書（正）

実装判断に迷ったら `docs/` 配下の仕様書を正とする。矛盾する実装をしない。

- `docs/営業日報システム_要件定義.md` — 機能要件・ロール定義・ER図（Mermaid）
- `docs/営業日報システム_画面定義書.md` — 画面ID（SC-xxx）ごとの項目・バリデーション・画面遷移
- `docs/営業日報システム_API仕様書.md` — エンドポイント一覧・リクエスト/レスポンス形式・エラーコード
- `docs/営業日報システム_テスト仕様書.md` — テストケース（TC-xxx）。実装時にどう振る舞うべきかの具体例として参照する

各仕様書末尾の「未確定事項」のうち、承認フロー・顧客担当割り当て・添付ファイル・ページング方式・社員削除方式（論理削除）・
コメント編集/削除API・文字数上限・manager配下判定範囲（直属のみ）・admin の `GET /reports/subordinates` 許可は Issue #3 で決定済み
（各docsファイルの該当箇所を参照）。それ以外の未確定事項（配下でない社員指定時の挙動、既読/通知UI等）に関わる実装をする前は、
仕様が固まっているか確認する。

## 技術スタック

| レイヤ | 技術 |
|---|---|
| フレームワーク | Next.js (App Router) — フロントエンド・バックエンドを単一プロジェクトで構成 |
| APIルーティング | Hono — `src/app/api/v1/[[...route]]/route.ts` にマウントし、REST APIをHonoで実装 |
| ORM | Prisma |
| DB | PostgreSQL |
| 言語 | TypeScript |

同リポジトリ内の `ai-chat/` プロジェクトと技術スタック・構成パターン（Next.js + 埋め込みHono）を統一している。
迷ったときはそちらの実装（`ai-chat/src/server/hono/`, `ai-chat/src/lib/prisma.ts` 等）を参考にしてよい。

## アーキテクチャ

- フロントエンドはNext.js App Router、`src/app/` 配下の各ルートが画面定義書の画面ID（SC-xxx）に対応する
  （対応表は `README.md` 参照）。
- APIは `src/server/hono/routes/` にリソース単位（auth, reports, comments, customers, employees）で実装し、
  `src/server/hono/app.ts` でまとめて `src/app/api/v1/[[...route]]/route.ts` にマウントする。
- 権限制御（sales / manager / admin）は `src/server/hono/middleware/` の認証・ロールチェックミドルウェアで共通化し、
  各ルートに個別実装しない。API仕様書 1.8 節のロール表が正。
- データモデルは `prisma/schema.prisma` に要件定義書 5章のER図をそのまま反映する。特に以下の制約はDB側で担保する：
  - `DAILY_REPORT` は `(employee_id, report_date)` に一意制約（1日1件）
  - `EMPLOYEE.manager_id` は自己参照（上司・部下関係）
  - `EMPLOYEE.is_active` は社員の論理削除フラグ（Issue #3 で決定。`DELETE /employees/{id}` は物理削除せず `is_active=false` にする）
- `PUT /reports/{report_id}` の訪問記録（`visit_records`）は洗い替え方式（差分更新ではなく、リクエストに
  含まれない既存行は削除、`visit_id` を含まない行は新規追加）。API仕様書 3.7 節を参照。
- 認可の基本方針：sales は自分が作成した日報のみ、manager は自分の配下（部下）の日報のみ操作可能。
  「配下かどうか」の判定は `EMPLOYEE.manager_id` が自分を直接指す**直属の部下のみ**を対象とする（階層全体の再帰判定は行わない。
  Issue #3 で決定、要件定義書 4章参照）。admin は `GET /reports/subordinates` を全社員対象で呼び出せる（API仕様書 3.9節）。

## テスト方針

- `tests/api/` はテスト仕様書 4章（APIテスト、TC-1xx〜TC-2xx）に対応させる。
- `tests/e2e/` はテスト仕様書 3章（画面テスト、TC-0xx）に対応させる。
- 権限マトリクス（テスト仕様書 5章）はロール横断のテストとして必ず自動化する。
