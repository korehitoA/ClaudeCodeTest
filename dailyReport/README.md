# 営業日報システム

`docs/` の要件定義書・画面定義書・API仕様書・テスト仕様書に基づく実装。

## 技術スタック

- フロントエンド: Next.js (App Router) + TypeScript
- バックエンド: Hono（Next.jsのRoute Handler上にマウント。`ai-chat` プロジェクトと同じ構成）
- ORM / DB: Prisma + PostgreSQL
- テスト: `tests/api`（APIテスト） / `tests/e2e`（画面テスト）

## ディレクトリ構成

```
dailyReport/
├── docs/                        # 要件定義書・画面定義書・API仕様書・テスト仕様書
├── prisma/
│   └── schema.prisma            # 要件定義書 5章のER図に対応するデータモデル
├── public/                      # 静的アセット
├── src/
│   ├── app/                     # Next.js App Router（画面定義書の画面IDに対応）
│   │   ├── login/               # SC-001 ログイン画面
│   │   ├── reports/
│   │   │   ├── page.tsx          # SC-010 日報一覧画面（自分）
│   │   │   ├── new/              # SC-011 日報作成画面
│   │   │   └── [reportId]/
│   │   │       ├── page.tsx      # SC-012 日報詳細画面（自分）
│   │   │       └── edit/         # SC-011 日報編集画面
│   │   ├── subordinates/
│   │   │   ├── page.tsx          # SC-020 部下日報一覧画面
│   │   │   └── [reportId]/       # SC-021 日報詳細・コメント画面
│   │   ├── customers/
│   │   │   ├── page.tsx          # SC-030 顧客マスタ一覧画面
│   │   │   ├── new/              # SC-031 顧客マスタ登録画面
│   │   │   └── [customerId]/     # SC-031 顧客マスタ編集画面
│   │   ├── employees/
│   │   │   ├── page.tsx          # SC-040 社員マスタ一覧画面
│   │   │   ├── new/              # SC-041 社員マスタ登録画面
│   │   │   └── [employeeId]/     # SC-041 社員マスタ編集画面
│   │   └── api/v1/[[...route]]/  # Honoアプリのマウントポイント（API仕様書のベースURL /v1 に対応）
│   ├── components/               # 画面定義書の項目単位のUIコンポーネント
│   │   ├── layout/                # ヘッダー・ナビゲーション（共通仕様）
│   │   ├── reports/ customers/ employees/
│   │   └── ui/                    # 汎用UI部品
│   ├── server/hono/
│   │   ├── app.ts                 # Honoアプリ本体
│   │   ├── middleware/            # 認証(auth)・権限(role)チェック（API仕様書 1.8 権限）
│   │   └── routes/                # auth / reports / comments / customers / employees
│   ├── lib/                       # prisma client, 認証ヘルパー, APIクライアント等
│   └── types/                     # 共有型定義
└── tests/
    ├── api/                       # テスト仕様書 4章（API）に対応
    └── e2e/                       # テスト仕様書 3章（画面）に対応
```

## 未確定事項

各仕様書に記載の「未確定事項」（承認フロー、添付ファイル、ページング方式、権限マトリクスの一部など）は
実装前にすり合わせが必要です。詳細は各docsファイルの末尾を参照してください。
