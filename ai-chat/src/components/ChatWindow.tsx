"use client";

import {
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  ALLOWED_ATTACHMENT_MIME_TYPES,
  MAX_ATTACHMENTS_PER_MESSAGE,
  MAX_ATTACHMENT_SIZE_BYTES,
} from "@/lib/attachments";

interface PendingAttachment {
  id: string;
  fileName: string;
  mimeType: string;
  dataUrl: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  attachments?: PendingAttachment[];
}

const ALLOWED_MIME_TYPES: readonly string[] = ALLOWED_ATTACHMENT_MIME_TYPES;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function ChatWindow() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pendingAttachments, setPendingAttachments] = useState<
    PendingAttachment[]
  >([]);
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const conversationIdRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function addFiles(files: FileList | File[]) {
    setError(null);
    const incoming = Array.from(files);

    if (
      pendingAttachments.length + incoming.length >
      MAX_ATTACHMENTS_PER_MESSAGE
    ) {
      setError(`画像は最大${MAX_ATTACHMENTS_PER_MESSAGE}枚まで添付できます`);
      return;
    }

    const next: PendingAttachment[] = [];
    for (const file of incoming) {
      if (!ALLOWED_MIME_TYPES.includes(file.type)) {
        setError(`対応していない画像形式です: ${file.type || file.name}`);
        continue;
      }
      if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
        setError(
          `画像サイズが上限（${
            MAX_ATTACHMENT_SIZE_BYTES / (1024 * 1024)
          }MB）を超えています: ${file.name}`
        );
        continue;
      }
      const dataUrl = await readFileAsDataUrl(file);
      next.push({
        id: `${file.name}-${file.lastModified}-${Math.random()
          .toString(36)
          .slice(2)}`,
        fileName: file.name,
        mimeType: file.type,
        dataUrl,
      });
    }

    setPendingAttachments((prev) => [...prev, ...next]);
  }

  function removeAttachment(id: string) {
    setPendingAttachments((prev) => prev.filter((a) => a.id !== id));
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (event.dataTransfer.files?.length) {
      void addFiles(event.dataTransfer.files);
    }
  }

  async function sendMessage() {
    if (isSending) return;
    if (!input.trim() && pendingAttachments.length === 0) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: input,
      attachments: pendingAttachments,
    };
    const assistantMessageId = `assistant-${Date.now()}`;

    setMessages((prev) => [
      ...prev,
      userMessage,
      { id: assistantMessageId, role: "assistant", content: "" },
    ]);
    setInput("");
    const attachmentsToSend = pendingAttachments;
    setPendingAttachments([]);
    setError(null);
    setIsSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: conversationIdRef.current,
          message: userMessage.content,
          attachments: attachmentsToSend.map(
            ({ fileName, mimeType, dataUrl }) => ({
              fileName,
              mimeType,
              dataUrl,
            })
          ),
        }),
      });

      if (!response.ok || !response.body) {
        const errorBody = await response.json().catch(() => null);
        throw new Error(errorBody?.error ?? "応答の取得に失敗しました");
      }

      const newConversationId = response.headers.get("X-Conversation-Id");
      if (newConversationId) {
        conversationIdRef.current = newConversationId;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMessageId
              ? { ...m, content: m.content + chunk }
              : m
          )
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "エラーが発生しました");
    } finally {
      setIsSending(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    await sendMessage();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  return (
    <div
      className="flex h-dvh flex-col bg-white text-neutral-900"
      onDragOver={(event) => event.preventDefault()}
      onDrop={handleDrop}
    >
      <header className="border-b border-neutral-200 px-4 py-3">
        <h1 className="text-lg font-semibold">AI Chat</h1>
      </header>

      <main className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[75%] rounded-lg px-3 py-2 ${
                message.role === "user"
                  ? "bg-blue-600 text-white"
                  : "bg-neutral-100 text-neutral-900"
              }`}
            >
              {message.attachments && message.attachments.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-2">
                  {message.attachments.map((attachment) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={attachment.id}
                      src={attachment.dataUrl}
                      alt={attachment.fileName}
                      className="h-20 w-20 rounded object-cover"
                    />
                  ))}
                </div>
              )}
              {message.content && (
                <p className="whitespace-pre-wrap">{message.content}</p>
              )}
            </div>
          </div>
        ))}
      </main>

      {error && <p className="px-4 py-1 text-sm text-red-600">{error}</p>}

      {pendingAttachments.length > 0 && (
        <div className="flex flex-wrap gap-2 px-4 py-2">
          {pendingAttachments.map((attachment) => (
            <div key={attachment.id} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={attachment.dataUrl}
                alt={attachment.fileName}
                className="h-16 w-16 rounded object-cover"
              />
              <button
                type="button"
                onClick={() => removeAttachment(attachment.id)}
                className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-neutral-800 text-xs text-white"
                aria-label={`${attachment.fileName} を削除`}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-2 border-t border-neutral-200 px-4 py-3"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ALLOWED_ATTACHMENT_MIME_TYPES.join(",")}
          multiple
          hidden
          onChange={(event) => {
            if (event.target.files?.length) {
              void addFiles(event.target.files);
            }
            event.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm"
          aria-label="画像を添付"
        >
          📎
        </button>
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder="メッセージを入力（画像はドラッグ&ドロップでも添付できます）"
          className="flex-1 resize-none rounded-md border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          disabled={isSending}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          送信
        </button>
      </form>
    </div>
  );
}
