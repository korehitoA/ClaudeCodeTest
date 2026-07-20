import { Hono } from "hono";
import { streamText } from "hono/streaming";
import { prisma } from "@/lib/prisma";
import { chatAgent } from "@/server/mastra/agent";
import {
  estimateBase64SizeBytes,
  parseDataUrl,
  validateAttachments,
  type IncomingAttachment,
} from "@/lib/attachments";

interface ChatRequestBody {
  conversationId?: string;
  message?: string;
  attachments?: IncomingAttachment[];
}

type AgentMessage =
  | { role: "user" | "assistant"; content: string }
  | {
      role: "user" | "assistant";
      content: Array<
        | { type: "text"; text: string }
        | { type: "image"; image: string }
      >;
    };

export const app = new Hono().basePath("/api");

app.post("/chat", async (c) => {
  const body = await c.req.json<ChatRequestBody>().catch(() => null);

  if (!body || typeof body.message !== "string" || body.message.trim() === "") {
    return c.json({ error: "message は必須です" }, 400);
  }

  const attachments = body.attachments ?? [];
  const validationErrors = validateAttachments(attachments);
  if (validationErrors.length > 0) {
    return c.json(
      { error: "画像の検証に失敗しました", details: validationErrors },
      400
    );
  }

  const existingConversation = body.conversationId
    ? await prisma.conversation.findUnique({
        where: { id: body.conversationId },
      })
    : null;

  if (body.conversationId && !existingConversation) {
    return c.json({ error: "指定された会話が見つかりません" }, 404);
  }

  const conversation =
    existingConversation ??
    (await prisma.conversation.create({
      data: { title: body.message.slice(0, 50) },
    }));

  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      role: "user",
      content: body.message,
      attachments: {
        create: attachments.map((attachment) => {
          // validateAttachments を通過済みなので parse は必ず成功する
          const parsed = parseDataUrl(attachment.dataUrl)!;
          return {
            fileName: attachment.fileName,
            mimeType: parsed.mimeType,
            sizeBytes: estimateBase64SizeBytes(parsed.base64),
          };
        }),
      },
    },
  });

  const priorMessages = await prisma.message.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: "asc" },
  });

  // 画像本体はDBに保存していないため、過去メッセージの添付画像はAgentへ再送できない。
  // 直近（今回送信）のユーザーメッセージにのみ画像を含める。
  const agentMessages: AgentMessage[] = priorMessages.map((message, index) => {
    const isLatestUserMessage =
      index === priorMessages.length - 1 && attachments.length > 0;

    if (isLatestUserMessage) {
      return {
        role: message.role as "user" | "assistant",
        content: [
          { type: "text", text: message.content },
          ...attachments.map((attachment) => ({
            type: "image" as const,
            image: attachment.dataUrl,
          })),
        ],
      };
    }

    return {
      role: message.role as "user" | "assistant",
      content: message.content,
    };
  });

  c.header("X-Conversation-Id", conversation.id);

  return streamText(
    c,
    async (stream) => {
      const result = await chatAgent.stream(agentMessages);

      let fullText = "";
      for await (const chunk of result.textStream) {
        fullText += chunk;
        await stream.write(chunk);
      }

      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          role: "assistant",
          content: fullText,
        },
      });
    },
    async (err, stream) => {
      console.error("Chat streaming failed:", err);
      await stream.write("\n[エラーが発生しました。もう一度お試しください]");
    }
  );
});

app.get("/conversations/:id", async (c) => {
  const id = c.req.param("id");

  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        include: { attachments: true },
      },
    },
  });

  if (!conversation) {
    return c.json({ error: "指定された会話が見つかりません" }, 404);
  }

  return c.json(conversation);
});

export default app;
