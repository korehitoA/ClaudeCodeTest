import { Agent } from "@mastra/core/agent";

// Tools/Memory機能は現時点ではスコープ外（CLAUDE.md参照）のため実装しない。
export const chatAgent = new Agent({
  name: "chat-agent",
  instructions:
    "あなたは親切で簡潔な汎用AIアシスタントです。ユーザーからの質問に日本語で分かりやすく答えてください。" +
    "画像が添付されている場合は、その内容を踏まえて応答してください。",
  model: "anthropic/claude-sonnet-5",
});
