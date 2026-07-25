import type { Page } from "@playwright/test";

// テスト仕様書 2章の前提テストデータ（営業A / 上長X / 管理者Z）に対応する。
// 実データ投入方法（シードスクリプト、APIログイン等）は未確定のため、
// 実装後に本体を差し替える。
export const SALES_A = { email: "sales-a@example.com", password: "password" };

/**
 * SC-001 ログイン画面からログインし、SC-010（日報一覧）への遷移を待つ。
 * TC-001 相当。
 */
export async function loginAsSalesA(page: Page): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("メールアドレス").fill(SALES_A.email);
  await page.getByLabel("パスワード").fill(SALES_A.password);
  await page.getByRole("button", { name: "ログイン" }).click();
  await page.waitForURL("/reports");
}
