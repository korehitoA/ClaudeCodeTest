# ai-chat — AIチャットボット 仕様書 / CLAUDE.md

## 1. 概要

汎用AIアシスタントとして使えるチャットボットWebアプリ。ユーザーがメッセージを送ると、Anthropic Claude
がストリーミングで応答する。会話履歴はMongoDBに永続化し、後から見返せる。ユーザー認証は行わず、
単一ユーザー・匿名利用を前提とした最小構成から始める。

## 2. 技術スタック

| レイヤ | 技術 |
|---|---|
| フレームワーク | Next.js (App Router) — フロントエンド・バックエンドを単一プロジェクトで構成 |
| APIルーティング | Hono — `app/api/[[...route]]/route.ts` 等にマウントし、REST的なAPIハンドラをHonoで実装 |
| AIエージェント | Mastra — 基本の会話Agentを1つ定義。Tools/Memory機能は現時点では未使用 |
| LLM | Anthropic Claude API（既定モデルは常に最新の推奨モデルを使用。実装時点の最新は `claude-sonnet-5`） |
| ORM | Prisma |
| DB | MongoDB |
| 言語 | TypeScript |
| スタイリング | Tailwind CSS |
| Lint | ESLint（`eslint-config-next`） |
| パッケージマネージャー | npm |
| デプロイ先 | Google Cloud Run（コンテナデプロイ、Next.jsは `output: "standalone"`） |

## 3. アーキテクチャ

```
ai-chat/
├─ src/
│  ├─ app/
│  │  ├─ page.tsx                 # チャットUI（1画面のみ、最小構成）
│  │  └─ api/
│  │     └─ [[...route]]/
│  │        └─ route.ts           # Honoアプリをマウントするエントリポイント
│  ├─ server/
│  │  ├─ hono/
│  │  │  └─ app.ts                # Honoのルーティング定義（/chat 等）
│  │  └─ mastra/
│  │     └─ agent.ts              # Mastraの会話Agent定義（Claude接続）
│  ├─ lib/
│  │  └─ prisma.ts                # PrismaClientのシングルトン
│  └─ components/
│     └─ Chat*.tsx                # チャットUIコンポーネント
├─ prisma/
│  └─ schema.prisma
├─ Dockerfile                     # Cloud Run向けマルチステージビルド
└─ CLAUDE.md
```

- フロントエンドはNext.js App Router内のクライアントコンポーネントで実装し、`/api/chat` にリクエストを送る。
- APIルートはHonoでマウントし、Honoのハンドラ内からMastraのAgentを呼び出す。
- MastraのAgentがAnthropic Claude APIを呼び出し、応答をストリーミングで返す。
- 送受信されたメッセージはPrisma経由でMongoDBに保存する。

## 4. 機能仕様

### 4.1 チャット機能
- テキストメッセージを送信し、Claudeからの応答をストリーミング（逐次表示）で受け取る。
- 会話は`Conversation`単位で管理し、ページを開くたびに新規会話 or 直近の会話を継続する（詳細はUI実装時に決定）。
- UIは入力欄と応答表示のみのシンプルな構成（Markdown描画やセッション切り替えなどは初期スコープ外）。

### 4.2 認証・永続化
- ユーザー認証は行わない（匿名利用）。
- 会話履歴・メッセージはMongoDBに保存し、後から参照できるようにする。

### 4.3 画像添付（マルチモーダル入力）
- メッセージ送信時に画像を添付できる（ファイル選択 / ドラッグ&ドロップ）。
- 添付画像はJSONボディにdata URL（base64）として含め、`/api/chat` に送信する。
- 画像はMastra Agent経由でClaudeのマルチモーダル入力（image content block）としてそのまま渡す。
- 上限: 最大4枚 / 1枚あたり5MB / 形式は jpeg・png・webp・gif のみ。上限を超える場合はAPI側・UI側の両方でバリデーションエラーを返す。
- 画像本体はDBに保存しない（後述のデータモデル参照）。そのためAgentへ渡せるのは送信時点の画像のみで、過去のやり取りの画像を会話履歴から再送することはできない（既知の制約）。

## 5. データモデル（Prisma / MongoDB 想定）

```prisma
model Conversation {
  id        String    @id @default(auto()) @map("_id") @db.ObjectId
  title     String?
  messages  Message[]
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt
}

model Message {
  id             String       @id @default(auto()) @map("_id") @db.ObjectId
  conversationId String       @db.ObjectId
  conversation   Conversation @relation(fields: [conversationId], references: [id])
  role           String       // "user" | "assistant"
  content        String
  attachments    Attachment[]
  createdAt      DateTime     @default(now())
}

// 画像本体（バイナリ/base64）は保存せず、メタ情報のみ保持する。
// 保存先を DB直接 / 外部ストレージ のどちらにするかは未確定事項だったが、
// MVPでは「リクエストごとにbase64でClaude APIへ直接渡し、DBにはメタ情報のみ保存する」方式を採用した
// （外部ストレージの導入・運用コストを避けるための初期判断。将来、会話履歴に画像を再表示する要件が
// 出てきた場合は、外部ストレージ + URL参照方式への移行を検討する）。
model Attachment {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
  messageId String   @db.ObjectId
  message   Message  @relation(fields: [messageId], references: [id])
  fileName  String?
  mimeType  String
  sizeBytes Int
  createdAt DateTime @default(now())
}
```

## 6. API仕様（初期スコープ）

| メソッド | パス | 説明 |
|---|---|---|
| POST | `/api/chat` | メッセージ（+任意で画像添付。data URL配列）を送信し、Claudeの応答をストリーミングで返す。リクエストに`conversationId`が無ければ新規会話を作成する。会話IDはレスポンスヘッダ`X-Conversation-Id`で返す |
| GET | `/api/conversations/:id` | 指定した会話のメッセージ履歴を取得する |

## 7. 環境変数

`.env`（バックエンドのみ、フロントエンドに露出させない）

```
ANTHROPIC_API_KEY=xxxxx
DATABASE_URL="mongodb+srv://..."
```

## 8. 開発コマンド

```bash
npm install
npm run dev            # ローカル開発サーバー
npm run build           # 本番ビルド（standalone出力）
npm run lint             # ESLint
npx prisma generate      # Prisma Clientの生成
npx prisma db push       # MongoDBへのスキーマ反映
```

## 9. デプロイ（Google Cloud Run）

- `next.config.ts` で `output: "standalone"` を設定する。
- マルチステージの`Dockerfile`を用意し、Cloud Runが注入する`PORT`環境変数でリッスンする。
- `ANTHROPIC_API_KEY` / `DATABASE_URL` はCloud Runのシークレット/環境変数として設定し、リポジトリにはコミットしない。

## 10. コーディング規約・注意点

- 新規機能や抽象化は要件が実際に必要になってから追加する。過度な先読み実装はしない（例: Mastraの
  Tools/Memoryは現時点では実装しない）。
- APIキーやDB接続文字列などのシークレットはサーバー側の環境変数でのみ扱い、クライアントに渡さない。
- Prisma Clientはリクエストごとに new せず、シングルトンとして再利用する（Next.jsのHot Reload対策も含む）。
- コメントは「なぜ」がコードから読み取れない場合のみ最小限に記載する。
