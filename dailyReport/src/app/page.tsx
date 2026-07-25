import { redirect } from "next/navigation";

// 認証状態に応じたトップ画面振り分け（SC-010/SC-020/SC-030）は未実装のため、
// 現時点では常にログイン画面へ遷移する。
export default function RootPage() {
  redirect("/login");
}
