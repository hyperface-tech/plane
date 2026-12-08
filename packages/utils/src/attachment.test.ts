/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { describe, expect, it } from "vitest";
import { getAttachmentPreviewKind, getAttachmentPreviewURL } from "./attachment";

describe("getAttachmentPreviewKind", () => {
  it.each([
    ["image/png", "image"],
    ["application/pdf", "pdf"],
    ["text/markdown", "text"],
    ["APPLICATION/JSON; charset=utf-8", "text"],
    ["audio/mpeg", "audio"],
    ["video/mp4", "video"],
  ])("previews %s as %s", (mimeType, kind) => {
    expect(getAttachmentPreviewKind(mimeType)).toBe(kind);
  });

  it.each([["image/svg+xml"], ["text/html"], ["application/zip"], ["toString"], [""], [undefined]])(
    "does not preview %s",
    (mimeType) => {
      expect(getAttachmentPreviewKind(mimeType)).toBeUndefined();
    }
  );
});

describe("getAttachmentPreviewURL", () => {
  it("adds the inline disposition", () => {
    expect(getAttachmentPreviewURL("https://plane.example/api/a/")).toBe(
      "https://plane.example/api/a/?disposition=inline"
    );
  });

  it("keeps an existing query string", () => {
    expect(getAttachmentPreviewURL("https://plane.example/api/a/?x=1")).toBe(
      "https://plane.example/api/a/?x=1&disposition=inline"
    );
  });

  it("returns undefined without a URL", () => {
    expect(getAttachmentPreviewURL(undefined)).toBeUndefined();
  });
});
