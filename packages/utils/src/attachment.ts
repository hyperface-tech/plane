/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

export const generateFileName = (fileName: string) => {
  const date = new Date();
  const timestamp = date.getTime();

  const _fileName = getFileName(fileName);
  const nameWithoutExtension = _fileName.length > 80 ? _fileName.substring(0, 80) : _fileName;
  const extension = getFileExtension(fileName);

  return `${nameWithoutExtension}-${timestamp}.${extension}`;
};

export const getFileExtension = (filename: string) => filename.slice(((filename.lastIndexOf(".") - 1) >>> 0) + 2);

export const getFileName = (fileName: string) => {
  const dotIndex = fileName.lastIndexOf(".");

  const nameWithoutExtension = fileName.substring(0, dotIndex);

  return nameWithoutExtension;
};

export const convertBytesToSize = (bytes: number) => {
  let size;

  if (bytes < 1024 * 1024) {
    size = Math.round(bytes / 1024) + " KB";
  } else {
    size = Math.round(bytes / (1024 * 1024)) + " MB";
  }

  return size;
};

export type TAttachmentPreviewKind = "image" | "pdf" | "text" | "audio" | "video";

/**
 * Attachment types the API serves inline for `?disposition=inline`; keep in step with
 * `ATTACHMENT_PREVIEW_MIME_TYPES` in apps/api/plane/settings/common.py. Any other type
 * downloads even when a preview is asked for.
 */
const ATTACHMENT_PREVIEW_KINDS: Record<string, TAttachmentPreviewKind> = {
  "image/jpeg": "image",
  "image/jpg": "image",
  "image/png": "image",
  "image/gif": "image",
  "image/webp": "image",
  "application/pdf": "pdf",
  "text/plain": "text",
  "text/csv": "text",
  "text/markdown": "text",
  "text/css": "text",
  "text/javascript": "text",
  "text/xml": "text",
  "application/xml": "text",
  "application/json": "text",
  "application/x-sql": "text",
  "audio/mpeg": "audio",
  "audio/wav": "audio",
  "audio/ogg": "audio",
  "audio/aac": "audio",
  "audio/flac": "audio",
  "audio/x-m4a": "audio",
  "video/mp4": "video",
  "video/webm": "video",
  "video/ogg": "video",
  "video/quicktime": "video",
};

/**
 * @description how the browser can show an attachment of this MIME type, or undefined when it can only be downloaded
 * @param {string | undefined} mimeType the attachment's stored type, e.g. "application/pdf; charset=binary"
 */
export const getAttachmentPreviewKind = (mimeType: string | undefined): TAttachmentPreviewKind | undefined => {
  if (!mimeType) return undefined;
  const baseType = mimeType.split(";")[0].trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(ATTACHMENT_PREVIEW_KINDS, baseType)
    ? ATTACHMENT_PREVIEW_KINDS[baseType]
    : undefined;
};

/**
 * @description the URL that opens an attachment in the browser instead of downloading it
 * @param {string | undefined} fileURL the attachment's download URL (`getFileURL(attachment.asset_url)`)
 */
export const getAttachmentPreviewURL = (fileURL: string | undefined): string | undefined => {
  if (!fileURL) return undefined;
  return `${fileURL}${fileURL.includes("?") ? "&" : "?"}disposition=inline`;
};
