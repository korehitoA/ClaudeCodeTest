import { handle } from "hono/vercel";
import { app } from "@/server/hono/app";

// PrismaClientを利用するためNode.jsランタイムを明示する
export const runtime = "nodejs";

export const GET = handle(app);
export const POST = handle(app);
export const PUT = handle(app);
export const DELETE = handle(app);
