import { Hono } from "hono";

// API仕様書のベースURL（/v1）に対応。各リソースのルーターは routes/ 配下に実装し、
// ここで app.route("/reports", reportsRoute) のようにマウントしていく（未実装）。
export const app = new Hono().basePath("/api/v1");

app.get("/health", (c) => c.json({ status: "ok" }));

export default app;
