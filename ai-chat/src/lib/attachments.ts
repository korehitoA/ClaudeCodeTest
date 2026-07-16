export const MAX_ATTACHMENTS_PER_MESSAGE = 4;
export const MAX_ATTACHMENT_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export const ALLOWED_ATTACHMENT_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export type AllowedAttachmentMimeType =
  (typeof ALLOWED_ATTACHMENT_MIME_TYPES)[number];

export interface IncomingAttachment {
  fileName?: string;
  mimeType: string;
  dataUrl: string;
}

export interface AttachmentValidationError {
  index: number;
  reason: string;
}

const DATA_URL_PATTERN = /^data:([^;]+);base64,([a-zA-Z0-9+/=]+)$/;

export function parseDataUrl(
  dataUrl: string
): { mimeType: string; base64: string } | null {
  const match = DATA_URL_PATTERN.exec(dataUrl);
  if (!match) return null;
  const [, mimeType, base64] = match;
  return { mimeType, base64 };
}

export function estimateBase64SizeBytes(base64: string): number {
  return Math.ceil((base64.length * 3) / 4);
}

export function isAllowedMimeType(
  mimeType: string
): mimeType is AllowedAttachmentMimeType {
  return (ALLOWED_ATTACHMENT_MIME_TYPES as readonly string[]).includes(
    mimeType
  );
}

export function validateAttachments(
  attachments: IncomingAttachment[]
): AttachmentValidationError[] {
  const errors: AttachmentValidationError[] = [];

  if (attachments.length > MAX_ATTACHMENTS_PER_MESSAGE) {
    errors.push({
      index: -1,
      reason: `画像は最大${MAX_ATTACHMENTS_PER_MESSAGE}枚まで添付できます`,
    });
  }

  attachments.forEach((attachment, index) => {
    const parsed = parseDataUrl(attachment.dataUrl);
    if (!parsed) {
      errors.push({ index, reason: "画像データの形式が不正です" });
      return;
    }

    if (!isAllowedMimeType(parsed.mimeType)) {
      errors.push({
        index,
        reason: `対応していない画像形式です: ${parsed.mimeType}`,
      });
    }

    const sizeBytes = estimateBase64SizeBytes(parsed.base64);
    if (sizeBytes > MAX_ATTACHMENT_SIZE_BYTES) {
      errors.push({
        index,
        reason: `画像サイズが上限（${
          MAX_ATTACHMENT_SIZE_BYTES / (1024 * 1024)
        }MB）を超えています`,
      });
    }
  });

  return errors;
}
