# 営業日報システム API仕様書

要件定義書・画面定義書に基づくAPI仕様です。RESTful API（JSON形式）として設計しています。

---

## 1. 共通仕様

### 1.1 ベースURL

```
https://api.example.com/v1
```

### 1.2 認証方式

- Bearerトークン方式（ログインAPIで発行したトークンを以降のリクエストヘッダーに付与）

```
Authorization: Bearer {token}
```

### 1.3 共通リクエストヘッダー

| ヘッダー名 | 値 | 必須 |
|---|---|---|
| Content-Type | application/json | ○（body があるリクエスト時） |
| Authorization | Bearer {token} | ○（ログインAPI以外） |

### 1.4 共通レスポンス形式

**成功時**（一覧取得の例）

```json
{
  "data": [ ... ],
  "meta": {
    "total": 42,
    "page": 1,
    "per_page": 20
  }
}
```

**成功時**（単一リソース取得・更新の例）

```json
{
  "data": { ... }
}
```

### 1.5 共通エラー形式

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "入力内容に誤りがあります",
    "details": [
      { "field": "customer_id", "message": "顧客を選択してください" }
    ]
  }
}
```

### 1.6 共通HTTPステータスコード

| コード | 意味 |
|---|---|
| 200 | 取得・更新成功 |
| 201 | 登録成功 |
| 204 | 削除成功（レスポンスボディなし） |
| 400 | リクエスト不正（バリデーションエラー等） |
| 401 | 未認証（トークン未指定・無効） |
| 403 | 権限不足（ロール外の操作） |
| 404 | リソースが存在しない |
| 409 | 競合（同一日の日報が既に存在する等） |
| 500 | サーバーエラー |

### 1.7 共通エラーコード一覧

| code | 説明 |
|---|---|
| VALIDATION_ERROR | 入力値バリデーションエラー |
| UNAUTHORIZED | 未認証 |
| FORBIDDEN | 権限不足 |
| NOT_FOUND | リソースが存在しない |
| CONFLICT | 一意制約違反等の競合 |
| INTERNAL_ERROR | サーバー内部エラー |

### 1.8 権限（ロール）

| ロール | 説明 |
|---|---|
| sales | 営業担当者 |
| manager | 上長（部下の日報閲覧・コメント可） |
| admin | 管理者（マスタ管理可） |

各APIの「権限」欄に、実行可能なロールを記載します。

---

## 2. API一覧

| No | メソッド | パス | 概要 | 権限 |
|---|---|---|---|---|
| 1 | POST | /auth/login | ログイン | 全ロール |
| 2 | POST | /auth/logout | ログアウト | 全ロール |
| 3 | GET | /me | ログインユーザー情報取得 | 全ロール |
| 4 | GET | /reports | 日報一覧取得（自分） | sales |
| 5 | POST | /reports | 日報作成 | sales |
| 6 | GET | /reports/{report_id} | 日報詳細取得 | sales, manager |
| 7 | PUT | /reports/{report_id} | 日報更新 | sales |
| 8 | DELETE | /reports/{report_id} | 日報削除 | sales |
| 9 | GET | /reports/subordinates | 部下の日報一覧取得 | manager, admin |
| 10 | GET | /reports/{report_id}/comments | コメント一覧取得 | sales, manager |
| 11 | POST | /reports/{report_id}/comments | コメント投稿 | manager |
| 12 | GET | /customers | 顧客一覧取得 | 全ロール（検索用途含む） |
| 13 | POST | /customers | 顧客登録 | admin |
| 14 | GET | /customers/{customer_id} | 顧客詳細取得 | 全ロール |
| 15 | PUT | /customers/{customer_id} | 顧客更新 | admin |
| 16 | DELETE | /customers/{customer_id} | 顧客削除 | admin |
| 17 | GET | /employees | 社員一覧取得 | admin, manager |
| 18 | POST | /employees | 社員登録 | admin |
| 19 | GET | /employees/{employee_id} | 社員詳細取得 | admin |
| 20 | PUT | /employees/{employee_id} | 社員更新 | admin |
| 21 | DELETE | /employees/{employee_id} | 社員削除 | admin |

---

## 3. API詳細

### 3.1 POST /auth/login

**概要**：メールアドレス・パスワードでログインし、アクセストークンを発行する。

**権限**：全ロール（未ログイン状態で呼び出し）

**リクエスト**

```json
{
  "email": "sales01@example.com",
  "password": "password123"
}
```

**レスポンス（200）**

```json
{
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "employee": {
      "employee_id": 101,
      "name": "山田太郎",
      "role": "sales"
    }
  }
}
```

**エラー**

| コード | ケース |
|---|---|
| 400 | メールアドレス・パスワード未入力 |
| 401 | メールアドレスまたはパスワードが不正 |

---

### 3.2 POST /auth/logout

**概要**：現在のトークンを無効化する。

**権限**：全ロール

**リクエスト**：なし（Authorizationヘッダーのみ）

**レスポンス（204）**：ボディなし

---

### 3.3 GET /me

**概要**：ログイン中のユーザー自身の情報を取得する。ヘッダー表示や権限判定に利用。

**権限**：全ロール

**レスポンス（200）**

```json
{
  "data": {
    "employee_id": 101,
    "name": "山田太郎",
    "email": "sales01@example.com",
    "department": "第一営業部",
    "role": "sales",
    "manager": {
      "employee_id": 55,
      "name": "佐藤次郎"
    }
  }
}
```

---

### 3.4 GET /reports

**概要**：ログイン中の営業担当者自身の日報を一覧取得する（SC-010用）。

**権限**：sales

**クエリパラメータ**

| パラメータ | 型 | 必須 | 説明 |
|---|---|---|---|
| date_from | string(date) | - | 対象日の範囲検索（開始） |
| date_to | string(date) | - | 対象日の範囲検索（終了） |
| page | integer | - | ページ番号（デフォルト1） |
| per_page | integer | - | 1ページあたり件数（デフォルト20） |

**レスポンス（200）**

```json
{
  "data": [
    {
      "report_id": 1001,
      "report_date": "2026-07-16",
      "visit_count": 3,
      "problem": "A社の見積もり回答が遅れている...",
      "comment_count": 1,
      "updated_at": "2026-07-16T18:30:00+09:00"
    }
  ],
  "meta": { "total": 42, "page": 1, "per_page": 20 }
}
```

---

### 3.5 POST /reports

**概要**：日報を新規作成する（訪問記録を含めて一括登録、SC-011用）。

**権限**：sales

**リクエスト**

```json
{
  "report_date": "2026-07-17",
  "problem": "B社との価格交渉が難航している",
  "plan": "C社に見積書を持参して訪問予定",
  "visit_records": [
    {
      "customer_id": 5001,
      "visit_content": "新製品の提案を実施。反応は良好。",
      "visit_order": 1
    },
    {
      "customer_id": 5002,
      "visit_content": "定期フォロー訪問。特に課題なし。",
      "visit_order": 2
    }
  ]
}
```

**バリデーション**
- `report_date` は必須。ログインユーザーで同一日付の日報が既に存在する場合は 409 エラー
- `visit_records` は1件以上、20件以下（Issue #3 で決定）
- `visit_records[].customer_id` は顧客マスタに存在すること
- `visit_records[].visit_content` は必須、1000文字以内（Issue #3 で決定）
- `problem` / `plan` はそれぞれ2000文字以内（Issue #3 で決定）

**レスポンス（201）**

```json
{
  "data": {
    "report_id": 1002,
    "employee_id": 101,
    "report_date": "2026-07-17",
    "problem": "B社との価格交渉が難航している",
    "plan": "C社に見積書を持参して訪問予定",
    "visit_records": [
      {
        "visit_id": 2001,
        "customer_id": 5001,
        "customer_name": "株式会社A商事",
        "visit_content": "新製品の提案を実施。反応は良好。",
        "visit_order": 1
      },
      {
        "visit_id": 2002,
        "customer_id": 5002,
        "customer_name": "有限会社B工業",
        "visit_content": "定期フォロー訪問。特に課題なし。",
        "visit_order": 2
      }
    ],
    "created_at": "2026-07-17T19:00:00+09:00",
    "updated_at": "2026-07-17T19:00:00+09:00"
  }
}
```

**エラー**

| コード | ケース |
|---|---|
| 400 | バリデーションエラー（訪問記録0件など） |
| 409 | 同一日付の日報が既に存在する |

---

### 3.6 GET /reports/{report_id}

**概要**：日報の詳細を取得する（訪問記録・コメントを含む、SC-012／SC-021用）。

**権限**：sales（自分の日報のみ）, manager（自分の部下の日報のみ）

**パスパラメータ**

| パラメータ | 説明 |
|---|---|
| report_id | 日報ID |

**レスポンス（200）**

```json
{
  "data": {
    "report_id": 1001,
    "employee": { "employee_id": 101, "name": "山田太郎" },
    "report_date": "2026-07-16",
    "problem": "A社の見積もり回答が遅れている",
    "plan": "明日中に見積を再送する",
    "visit_records": [
      {
        "visit_id": 1900,
        "customer_id": 5001,
        "customer_name": "株式会社A商事",
        "visit_content": "見積もりの進捗を確認",
        "visit_order": 1
      }
    ],
    "comments": [
      {
        "comment_id": 3001,
        "commenter": { "employee_id": 55, "name": "佐藤次郎" },
        "comment_content": "見積もりは私からも催促しておきます",
        "created_at": "2026-07-16T20:00:00+09:00"
      }
    ],
    "created_at": "2026-07-16T18:30:00+09:00",
    "updated_at": "2026-07-16T18:30:00+09:00"
  }
}
```

**エラー**

| コード | ケース |
|---|---|
| 403 | 自分の日報でも部下の日報でもない場合 |
| 404 | report_id が存在しない |

---

### 3.7 PUT /reports/{report_id}

**概要**：日報を更新する（訪問記録・Problem・Planをまとめて更新、SC-011編集モード用）。

**権限**：sales（自分が作成した日報のみ）

**リクエスト**：3.5 POST /reports と同じ形式（`report_date` は変更不可の想定のため省略可）

```json
{
  "problem": "A社の見積もり回答が遅れている（再送済み）",
  "plan": "回答があり次第、契約手続きに進む",
  "visit_records": [
    {
      "visit_id": 1900,
      "customer_id": 5001,
      "visit_content": "見積もりを再送し、来週回答予定と確認",
      "visit_order": 1
    },
    {
      "customer_id": 5003,
      "visit_content": "新規訪問。名刺交換のみ。",
      "visit_order": 2
    }
  ]
}
```

**備考**：`visit_records` は洗い替え方式とする（`visit_id` を含まない行は新規追加、リクエストに含まれない既存行は削除）。

**レスポンス（200）**：3.6 GET /reports/{report_id} と同じ形式

**エラー**

| コード | ケース |
|---|---|
| 403 | 他人の日報を更新しようとした場合 |
| 404 | report_id が存在しない |

---

### 3.8 DELETE /reports/{report_id}

**概要**：日報を削除する。

**権限**：sales（自分が作成した日報のみ）

**レスポンス（204）**：ボディなし

**エラー**

| コード | ケース |
|---|---|
| 403 | 他人の日報を削除しようとした場合 |
| 404 | report_id が存在しない |

---

### 3.9 GET /reports/subordinates

**概要**：上長が、自分の部下（配下）が作成した日報を一覧取得する（SC-020用）。

**権限**：manager（自分の直属の部下のみ）, admin（Issue #3 で決定：全社員の日報を横断的に閲覧可能。`employee_id` 未指定時は全社員が対象）

**クエリパラメータ**

| パラメータ | 型 | 必須 | 説明 |
|---|---|---|---|
| employee_id | integer | - | 対象の部下で絞り込み。未指定時は manager は自分の配下全員、admin は全社員 |
| date_from | string(date) | - | 対象日の範囲検索（開始） |
| date_to | string(date) | - | 対象日の範囲検索（終了） |
| uncommented_only | boolean | - | 自分が未コメントの日報のみに絞り込み |
| page | integer | - | ページ番号 |
| per_page | integer | - | 1ページあたり件数 |

**レスポンス（200）**

```json
{
  "data": [
    {
      "report_id": 1001,
      "employee": { "employee_id": 101, "name": "山田太郎" },
      "report_date": "2026-07-16",
      "visit_count": 1,
      "problem": "A社の見積もり回答が遅れている",
      "comment_count": 1,
      "updated_at": "2026-07-16T18:30:00+09:00"
    }
  ],
  "meta": { "total": 12, "page": 1, "per_page": 20 }
}
```

---

### 3.10 GET /reports/{report_id}/comments

**概要**：指定した日報に紐づくコメント一覧を取得する。

**権限**：sales（自分の日報のみ）, manager（自分の部下の日報のみ）

**レスポンス（200）**

```json
{
  "data": [
    {
      "comment_id": 3001,
      "commenter": { "employee_id": 55, "name": "佐藤次郎" },
      "comment_content": "見積もりは私からも催促しておきます",
      "created_at": "2026-07-16T20:00:00+09:00"
    }
  ]
}
```

---

### 3.11 POST /reports/{report_id}/comments

**概要**：日報にコメントを投稿する（SC-021用）。

**権限**：manager（自分の部下の日報のみ）

**リクエスト**

```json
{
  "comment_content": "C社の件、進捗が気になるので明日共有してください"
}
```

**バリデーション**
- `comment_content` は必須、1文字以上1000文字以内（Issue #3 で決定）

**レスポンス（201）**

```json
{
  "data": {
    "comment_id": 3002,
    "report_id": 1001,
    "commenter": { "employee_id": 55, "name": "佐藤次郎" },
    "comment_content": "C社の件、進捗が気になるので明日共有してください",
    "created_at": "2026-07-17T09:00:00+09:00"
  }
}
```

**エラー**

| コード | ケース |
|---|---|
| 400 | comment_content が空 |
| 403 | 自分の配下ではない社員の日報にコメントしようとした場合 |
| 404 | report_id が存在しない |

---

### 3.12 GET /customers

**概要**：顧客マスタの一覧を取得する（SC-030、および日報作成時の顧客選択用）。

**権限**：全ロール

**クエリパラメータ**

| パラメータ | 型 | 必須 | 説明 |
|---|---|---|---|
| keyword | string | - | 顧客名の部分一致検索 |
| page | integer | - | ページ番号 |
| per_page | integer | - | 1ページあたり件数 |

**レスポンス（200）**

```json
{
  "data": [
    {
      "customer_id": 5001,
      "name": "株式会社A商事",
      "address": "東京都千代田区...",
      "phone": "03-1234-5678",
      "contact_person": "鈴木様"
    }
  ],
  "meta": { "total": 120, "page": 1, "per_page": 20 }
}
```

---

### 3.13 POST /customers

**概要**：顧客を新規登録する（SC-031用）。

**権限**：admin

**リクエスト**

```json
{
  "name": "株式会社D電機",
  "address": "大阪府大阪市...",
  "phone": "06-1234-5678",
  "contact_person": "田中様"
}
```

**バリデーション**
- `name` は必須

**レスポンス（201）**

```json
{
  "data": {
    "customer_id": 5010,
    "name": "株式会社D電機",
    "address": "大阪府大阪市...",
    "phone": "06-1234-5678",
    "contact_person": "田中様",
    "created_at": "2026-07-17T10:00:00+09:00",
    "updated_at": "2026-07-17T10:00:00+09:00"
  }
}
```

---

### 3.14 GET /customers/{customer_id}

**概要**：顧客の詳細を取得する。

**権限**：全ロール

**レスポンス（200）**：3.13 の `data` と同形式

**エラー**

| コード | ケース |
|---|---|
| 404 | customer_id が存在しない |

---

### 3.15 PUT /customers/{customer_id}

**概要**：顧客情報を更新する（SC-031用）。

**権限**：admin

**リクエスト**：3.13 と同形式

**レスポンス（200）**：3.13 の `data` と同形式

---

### 3.16 DELETE /customers/{customer_id}

**概要**：顧客を削除する。

**権限**：admin

**レスポンス（204）**：ボディなし

**エラー**

| コード | ケース |
|---|---|
| 409 | 訪問記録で使用中のため削除不可 |
| 404 | customer_id が存在しない |

---

### 3.17 GET /employees

**概要**：社員（営業・上長）マスタの一覧を取得する（SC-040、および部下選択・上司選択用）。

**権限**：admin, manager（自分の配下取得用に限定利用）

**クエリパラメータ**

| パラメータ | 型 | 必須 | 説明 |
|---|---|---|---|
| keyword | string | - | 氏名の部分一致検索 |
| manager_id | integer | - | 指定した社員の直属の部下のみに絞り込み |
| page | integer | - | ページ番号 |
| per_page | integer | - | 1ページあたり件数 |

**レスポンス（200）**

```json
{
  "data": [
    {
      "employee_id": 101,
      "name": "山田太郎",
      "email": "sales01@example.com",
      "department": "第一営業部",
      "role": "sales",
      "manager": { "employee_id": 55, "name": "佐藤次郎" }
    }
  ],
  "meta": { "total": 30, "page": 1, "per_page": 20 }
}
```

---

### 3.18 POST /employees

**概要**：社員を新規登録する（SC-041用）。

**権限**：admin

**リクエスト**

```json
{
  "name": "鈴木花子",
  "email": "sales02@example.com",
  "password": "初期パスワード（発行後、本人に通知）",
  "department": "第二営業部",
  "role": "sales",
  "manager_id": 55
}
```

**バリデーション**
- `name`、`email`、`role` は必須
- `email` は一意（重複不可）
- `manager_id` は自分自身のIDを指定不可

**レスポンス（201）**

```json
{
  "data": {
    "employee_id": 102,
    "name": "鈴木花子",
    "email": "sales02@example.com",
    "department": "第二営業部",
    "role": "sales",
    "manager": { "employee_id": 55, "name": "佐藤次郎" },
    "created_at": "2026-07-17T10:30:00+09:00",
    "updated_at": "2026-07-17T10:30:00+09:00"
  }
}
```

**エラー**

| コード | ケース |
|---|---|
| 400 | 必須項目未入力 |
| 409 | email が既に登録済み |

---

### 3.19 GET /employees/{employee_id}

**概要**：社員の詳細を取得する。

**権限**：admin

**レスポンス（200）**：3.18 の `data` と同形式

**エラー**

| コード | ケース |
|---|---|
| 404 | employee_id が存在しない |

---

### 3.20 PUT /employees/{employee_id}

**概要**：社員情報を更新する（SC-041用）。

**権限**：admin

**リクエスト**：3.18 と同形式（`password` は変更時のみ指定）

**レスポンス（200）**：3.18 の `data` と同形式

**エラー**

| コード | ケース |
|---|---|
| 400 | manager_id に自分自身を指定した場合 |
| 409 | email が他の社員と重複 |

---

### 3.21 DELETE /employees/{employee_id}

**概要**：社員を削除する。物理削除ではなく**論理削除（退職者フラグ）**とする（Issue #3 で決定）。対象社員の `is_active` を `false` にするのみで、レコード自体・作成済みの日報・部下からの `manager_id` 参照はすべて保持される。ログイン（認証）は以降不可にする。

**権限**：admin

**レスポンス（204）**：ボディなし

**エラー**

| コード | ケース |
|---|---|
| 404 | employee_id が存在しない |

**備考**：論理削除のため、作成済みの日報がある、または部下が存在する場合でも削除（無効化）を実行できる（物理削除前提だった旧仕様の409エラーは廃止）。

---

## 4. 未確定事項（要すり合わせ）

- ~~一覧APIのページング方式（`page`/`per_page` 以外に、無限スクロール向けカーソル方式が必要か）~~ → 【決定・Issue #3】`page`/`per_page` 方式（1.4節参照）
- パスワードの初期発行・リセットに関するAPI（招待メール送信など）の要否
- ~~社員削除時、日報を残したまま論理削除（退職者フラグ）にする運用にするか~~ → 【決定・Issue #3】論理削除とする（3.21節参照）
- ~~コメントの編集・削除APIの要否（現状は投稿のみ）~~ → 【決定・Issue #3】設けない（投稿のみ）
- ~~添付ファイル（訪問記録への写真添付など）に対応する場合、別途アップロードAPIが必要~~ → 【決定・Issue #3】今回のスコープでは対応しない
