import { describe, expect, it } from "vitest";

import { ApiError, NetworkError } from "@/api/http";
import {
  formatFileSize,
  getPhotoRemovalError,
  getPhotoUploadError,
  PHOTO_MAX_BYTES,
  validatePhoto,
} from "@/features/profile/photo-file";

describe("validatePhoto", () => {
  it("accepts JPG, PNG and WebP", () => {
    expect(validatePhoto({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(validatePhoto({ type: "image/png", size: 1000 })).toBeNull();
    expect(validatePhoto({ type: "image/webp", size: 1000 })).toBeNull();
  });

  it("rejects other types, including files the browser can't type", () => {
    const message = "Choose a JPG, PNG or WebP image.";
    expect(validatePhoto({ type: "image/gif", size: 1000 })).toBe(message);
    expect(validatePhoto({ type: "application/pdf", size: 1000 })).toBe(message);
    expect(validatePhoto({ type: "", size: 1000 })).toBe(message);
  });

  it("rejects an empty file", () => {
    expect(validatePhoto({ type: "image/png", size: 0 })).toBe("This file is empty.");
  });

  it("accepts exactly 1 MB and rejects one byte more", () => {
    expect(validatePhoto({ type: "image/png", size: PHOTO_MAX_BYTES })).toBeNull();
    expect(validatePhoto({ type: "image/png", size: PHOTO_MAX_BYTES + 1 })).toBe(
      "This photo is 1.0 MB. The limit is 1 MB.",
    );
  });

  it("names the size of a file that is too big", () => {
    expect(validatePhoto({ type: "image/jpeg", size: 2.5 * 1024 * 1024 })).toBe(
      "This photo is 2.5 MB. The limit is 1 MB.",
    );
  });
});

describe("formatFileSize", () => {
  it("uses bytes, kilobytes or megabytes", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(230 * 1024)).toBe("230 KB");
    expect(formatFileSize(3 * 1024 * 1024)).toBe("3.0 MB");
  });

  it("switches to megabytes instead of showing 1024 KB", () => {
    expect(formatFileSize(PHOTO_MAX_BYTES - 1)).toBe("1.0 MB");
  });
});

describe("getPhotoUploadError", () => {
  it("explains a photo over the server's limit", () => {
    const error = new ApiError(413, {
      code: "PAYLOAD_TOO_LARGE",
      message: "The uploaded file or request exceeds the configured limit.",
    });

    expect(getPhotoUploadError(error)).toBe("This photo is too big. The limit is 1 MB.");
  });

  it("explains a network failure", () => {
    expect(getPhotoUploadError(new NetworkError(new TypeError("Failed to fetch")))).toBe(
      "Couldn't reach the server. Check your connection and try again.",
    );
  });

  it("shows a generic message for anything else", () => {
    const error = new ApiError(500, { code: "INTERNAL_ERROR", message: "Boom" });

    expect(getPhotoUploadError(error)).toBe("Something went wrong. Please try again.");
  });
});

describe("getPhotoRemovalError", () => {
  it("explains a network failure", () => {
    expect(getPhotoRemovalError(new NetworkError(new TypeError("Failed to fetch")))).toBe(
      "Couldn't reach the server. Check your connection and try again.",
    );
  });

  it("shows a generic message for a server error", () => {
    const error = new ApiError(500, { code: "INTERNAL_ERROR", message: "Boom" });

    expect(getPhotoRemovalError(error)).toBe("Something went wrong. Please try again.");
  });
});
