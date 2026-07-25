import { test, expect } from "@playwright/test";
import { loginAsSalesA } from "./support/login";

// SC-010（日報一覧）/ SC-011（日報作成・編集）/ SC-012（日報詳細）の画面テスト骨組み。
// テスト仕様書 3.2節 TC-010〜TC-025 に対応する。
// 画面・API・DBが未実装のため、選択しているセレクタ（ラベル文言・ボタン文言）は
// 画面定義書の項目名に基づく仮のものであり、実装後に実際のマークアップに合わせて調整すること。
//
// 「タスクの追加・完了・削除」に相当する日報ドメインでの操作は以下の通り：
//   追加 → 日報の新規作成（TC-010）
//   完了 → 日報の編集・保存（TC-018。日報に完了/未完了の状態はないため、最も近い「確定操作」として編集保存を採用）
//   削除 → 日報の削除（TC-025）
test.describe("SC-010/011/012 日報のCRUD", () => {
  test.beforeEach(async ({ page }) => {
    await loginAsSalesA(page);
  });

  test.describe("日報の新規作成（追加）", () => {
    // TC-010: 正常系：新規日報作成（1顧客）
    test.fixme(
      "訪問記録を1件入力して保存すると、日報が一覧に表示される",
      async ({ page }) => {
        await page.getByRole("button", { name: "新規作成" }).click();
        await expect(page).toHaveURL(/\/reports\/new/);

        await page.getByLabel("顧客").fill("株式会社A商事");
        await page.getByRole("option", { name: "株式会社A商事" }).click();
        await page.getByLabel("訪問内容").fill("定例訪問。新製品の紹介を実施。");
        await page.getByLabel("Problem").fill("価格交渉が難航");
        await page.getByLabel("Plan").fill("見積書を再提出する");

        await page.getByRole("button", { name: "保存" }).click();

        await expect(page).toHaveURL("/reports");
        await expect(page.getByRole("row", { name: /価格交渉が難航/ })).toBeVisible();
      },
    );

    // TC-013: 異常系：訪問記録0件で保存
    test.fixme(
      "訪問記録を1件も追加せずに保存すると、エラーが表示され登録されない",
      async ({ page }) => {
        await page.getByRole("button", { name: "新規作成" }).click();
        await page.getByRole("button", { name: "保存" }).click();

        await expect(
          page.getByText("訪問記録を1件以上入力してください"),
        ).toBeVisible();
        await expect(page).toHaveURL(/\/reports\/new/);
      },
    );

    // TC-016: 異常系：同一日の日報を2件作成
    test.fixme(
      "当日分の日報が既に存在する場合、新規作成ボタンが非活性になる",
      async ({ page }) => {
        await expect(
          page.getByRole("button", { name: "新規作成" }),
        ).toBeDisabled();
      },
    );
  });

  test.describe("日報の編集・保存（完了）", () => {
    // TC-018: 正常系：日報の編集
    test.fixme(
      "詳細画面から編集し、Problemの内容を変更して保存すると反映される",
      async ({ page }) => {
        await page.goto("/reports/1");
        await page.getByRole("button", { name: "編集" }).click();
        await expect(page).toHaveURL(/\/reports\/1\/edit/);

        await page.getByLabel("Problem").fill("更新後のProblem");
        await page.getByRole("button", { name: "保存" }).click();

        await expect(page).toHaveURL(/\/reports\/1$/);
        await expect(page.getByText("更新後のProblem")).toBeVisible();
      },
    );

    // TC-020: 正常系：訪問記録の削除編集
    test.fixme(
      "編集画面で訪問記録を1行削除して保存すると、一覧から消える",
      async ({ page }) => {
        await page.goto("/reports/1/edit");

        const rows = page.getByTestId("visit-record-row");
        const before = await rows.count();
        await rows.first().getByRole("button", { name: "行削除" }).click();
        await page.getByRole("button", { name: "保存" }).click();

        await page.goto("/reports/1");
        await expect(page.getByTestId("visit-record-row")).toHaveCount(
          before - 1,
        );
      },
    );
  });

  test.describe("日報の削除", () => {
    // TC-025: 正常系：日報削除
    test.fixme(
      "自分が作成した日報を削除すると、一覧から消える",
      async ({ page }) => {
        await page.goto("/reports/1");
        await page.getByRole("button", { name: "削除" }).click();
        await page.getByRole("button", { name: "削除する" }).click(); // 確認ダイアログ（仮）

        await expect(page).toHaveURL("/reports");
        await expect(page.getByRole("row", { name: /report-1/ })).toHaveCount(
          0,
        );
      },
    );

    // TC-023/024 相当：他人の日報は削除できない（権限）
    test.fixme(
      "他人が作成した日報IDへ直接アクセスすると403となり操作できない",
      async ({ page }) => {
        await page.goto("/reports/999"); // 営業Bの日報IDを想定
        await expect(page.getByText(/403|アクセス権限がありません/)).toBeVisible();
      },
    );
  });
});
