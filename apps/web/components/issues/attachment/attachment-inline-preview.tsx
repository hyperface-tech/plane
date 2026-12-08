/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useState } from "react";
import type { TAttachmentPreviewKind } from "@plane/utils";
import { cn } from "@plane/utils";

type TIssueAttachmentInlinePreview = {
  kind: TAttachmentPreviewKind;
  // The attachment's `?disposition=inline` URL (getAttachmentPreviewURL)
  url: string;
  title: string;
  // Shorter frames, for the attachment tiles of the intake view
  compact?: boolean;
  className?: string;
};

/**
 * Renders a previewable attachment in the work item itself: images, PDFs, text, audio and video.
 *
 * The API serves these inline with a pinned Content-Type (text-like files as text/plain), so the
 * frames only ever show a PDF or plain text. The text frame is also fully sandboxed; the PDF one
 * cannot be, as browsers do not run their PDF viewer in a sandboxed frame.
 */
export function IssueAttachmentInlinePreview(props: TIssueAttachmentInlinePreview) {
  const { kind, url, title, compact = false, className } = props;
  // state
  const [hasError, setHasError] = useState(false);

  if (hasError) return null;

  const frameClassName = "w-full rounded-md border border-subtle-1 bg-surface-1";

  return (
    // Attachments sit inside the upload dropzone, whose click and Enter/Space open the file
    // picker: keep the preview's own interactions (video controls, PDF toolbar) from reaching it.
    <div
      role="presentation"
      className={cn("w-full", className)}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {kind === "image" && (
        <img
          src={url}
          alt={title}
          loading="lazy"
          onError={() => setHasError(true)}
          className={cn(
            "max-w-full rounded-md border border-subtle-1 object-contain",
            compact ? "max-h-40" : "max-h-80"
          )}
        />
      )}
      {kind === "pdf" && (
        <iframe src={url} title={title} loading="lazy" className={cn(frameClassName, compact ? "h-72" : "h-[32rem]")} />
      )}
      {kind === "text" && (
        <iframe
          src={url}
          title={title}
          loading="lazy"
          sandbox=""
          className={cn(frameClassName, compact ? "h-40" : "h-64")}
        />
      )}
      {kind === "video" && (
        // oxlint-disable-next-line jsx-a11y/media-has-caption -- user-uploaded video has no caption track
        <video
          src={url}
          title={title}
          controls
          preload="metadata"
          onError={() => setHasError(true)}
          className={cn("w-full rounded-md border border-subtle-1 bg-black", compact ? "max-h-48" : "max-h-96")}
        />
      )}
      {kind === "audio" && (
        // oxlint-disable-next-line jsx-a11y/media-has-caption -- user-uploaded audio has no caption track
        <audio
          src={url}
          title={title}
          controls
          preload="metadata"
          onError={() => setHasError(true)}
          className="w-full"
        />
      )}
    </div>
  );
}
