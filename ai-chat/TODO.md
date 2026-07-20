# ai-chat 実装計画 TODO

CLAUDE.md の仕様に基づく実行計画。上から順に進める想定（各フェーズは概ね前フェーズに依存）。

## Phase 0: プロジェクト初期化

- [x] `npx create-next-app@latest` で Next.js (App Router, TypeScript, Tailwind CSS, ESLint) プロジェクトを作成
- [x] `npm install hono @hono/node-server`（Next.js Route Handler上でHonoをマウントするための依存関係）
- [x] `npm install @mastra/core`（Mastra本体）
- [x] ~~`npm install @anthropic-ai/sdk`~~ → 不要と判断。Mastraのモデルルーター形式（`model: "anthropic/claude-sonnet-5"`）を使うことで `@mastra/core` と `ANTHROPIC_API_KEY` 環境変数のみで動作するため、追加のAnthropic用パッケージは導入しない
- [x] `npm install prisma @prisma/client`（`prisma` はCLIのためdevDependencies、`@prisma/client` は実行時に必要なためdependenciesに配置）
- [x] `.gitignore` に `.env` が含まれていることを確認（create-next-appのデフォルトで `.env*` が既に除外設定済み）
- [x] `.env.example` を作成（`ANTHROPIC_API_KEY`, `DATABASE_URL` のキー名のみ記載、値は空）

## Phase 1: Prisma / MongoDB セットアップ

- [x] `prisma/schema.prisma` を作成し、datasourceを `mongodb` に設定
- [x] CLAUDE.md記載の `Conversation` / `Message` モデルを `schema.prisma` に定義（画像添付対応のため `Attachment` モデルも追加）
- [ ] MongoDB接続先を用意（ローカルDocker or MongoDB Atlas 無料枠）し、`.env` の `DATABASE_URL` を設定 — 実行環境の制約上、実際のDB用意は未実施。利用者側で用意し `.env.example` を参考に設定してください
- [ ] `npx prisma generate` でPrisma Clientを生成 — `npm install` がサンドボックス環境で実行できず未検証
- [ ] `npx prisma db push` でMongoDBにスキーマを反映 — 上記と同様、DB接続後に実施してください
- [x] `src/lib/prisma.ts` にPrismaClientのシングルトンを実装（Next.js Hot Reload対策込み）

## Phase 2: Mastra Agent（Claude連携）

- [x] `src/server/mastra/agent.ts` に会話用Agentを1つ定義
- [x] AnthropicモデルID を最新推奨モデル（`claude-sonnet-5`）に設定
- [x] `ANTHROPIC_API_KEY` を環境変数から読み込む設定を実装（Mastraのモデルルーター形式のため追加コード不要）
- [x] Tools/Memory機能は実装しない（現時点ではスコープ外であることをコード上も明確にする）
- [ ] 単体でAgentが応答を返せるか簡単な動作確認 — APIキー/DB未設定・`npm install`不可のため未実施

## Phase 3: Hono APIルーティング

- [x] `src/app/api/[[...route]]/route.ts` を作成し、Honoアプリをマウント
- [x] `src/server/hono/app.ts` にHonoのルーティング定義を実装
- [x] `POST /api/chat` を実装
  - [x] リクエストボディから `conversationId`（任意）とメッセージ本文・画像添付（`attachments`）を受け取る
  - [x] `conversationId` が無ければ新規 `Conversation` をPrisma経由で作成
  - [x] ユーザーメッセージを `Message`（+`Attachment`）として保存（role: "user"）
  - [x] Mastra Agentを呼び出し、Claudeの応答をストリーミングで返す（`hono/streaming` の `streamText`）
  - [x] ストリーミング完了後、アシスタントの応答を `Message` として保存（role: "assistant"）
- [x] `GET /api/conversations/:id` を実装
  - [x] 指定した会話のメッセージ履歴（添付メタ情報含む）をPrisma経由で取得し返す
- [x] エラーハンドリング（不正な `conversationId`、画像バリデーションエラーなど）
- [x] 画像添付: サイズ・枚数・形式のバリデーション（`src/lib/attachments.ts`、最大4枚/5MB/jpeg,png,webp,gif）

## Phase 4: フロントエンド（チャットUI）

- [x] `src/components/ChatWindow.tsx` にチャットUIコンポーネントを実装
  - [x] メッセージ入力欄
  - [x] メッセージ表示エリア（ユーザー/アシスタントの吹き出し等、最小構成）
  - [x] 送信ボタン / Enter送信
- [x] `src/app/page.tsx` でチャットUIをレンダリング
- [x] `/api/chat` へのリクエスト送信とストリーミングレスポンスの逐次表示を実装
- [x] ページを開いた際の会話継続方針を決定・実装（MVPでは常に新規会話。再訪時の会話継続はスコープ外として今後の課題）
- [x] Tailwind CSSで最低限のスタイリング（Markdown描画等は初期スコープ外のため未実装のままにする）
- [x] 画像添付UI（ファイル選択ボタン + ドラッグ&ドロップ）、プレビュー表示・削除、クライアント側バリデーション

## Phase 5: 動作確認

- [ ] `npm run dev` でローカル起動し、メッセージ送信〜ストリーミング応答〜DB保存までの一連の流れを確認 — サンドボックス環境で `npm install` が実行できず未実施。ローカル/CI環境での確認をお願いします
- [ ] MongoDBに `Conversation` / `Message` / `Attachment` が正しく保存されているか確認
- [ ] `GET /api/conversations/:id` で履歴が正しく取得できるか確認
- [ ] `npm run lint` を実行しエラーがないことを確認 — 同上の理由で未実施

## Phase 6: デプロイ（Google Cloud Run）

- [ ] `next.config.ts` に `output: "standalone"` を設定
- [ ] マルチステージの `Dockerfile` を作成（ビルドステージ / 実行ステージ）
- [ ] コンテナがCloud Run注入の `PORT` 環境変数でリッスンするよう実装確認
- [ ] Cloud Run側で `ANTHROPIC_API_KEY` / `DATABASE_URL` をシークレット/環境変数として設定
- [ ] Cloud Runへのデプロイ・疎通確認

## 備考

- 新規機能や抽象化は要件が実際に必要になってから追加する（過度な先読み実装をしない）
- APIキー・DB接続文字列はサーバー側の環境変数でのみ扱い、クライアントに渡さない
