import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { loginUser, registerUser } from "@/api/auth";
import { apiRequest } from "@/api/client";
import { NetworkError } from "@/api/http";
import {
  changeCurrentUserPassword,
  deleteCurrentUserPhoto,
  getCurrentUserPhoto,
  getCurrentUserProfile,
  updateCurrentUserProfile,
  uploadCurrentUserPhoto,
} from "@/api/users";
import { formatMemberSince } from "@/features/profile/member-since";
import { getPasswordServerErrors } from "@/features/profile/password-mappers";
import { getPhotoUploadError, PHOTO_MAX_BYTES } from "@/features/profile/photo-file";
import { getProfileServerErrors } from "@/features/profile/profile-mappers";
import { clearSession } from "@/lib/session-store";
import type { RegisterRequest } from "@/types/auth";

// Runs against the real backend (`pnpm test:integration`), like
// auth.integration.test.ts: it creates its own user and deletes it at the end.

const runId = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const user: RegisterRequest = {
  email: `it-users-${runId}@example.com`,
  username: `it_users_${runId}`,
  name: "Ada",
  password: "password123",
};

let userCreated = false;

// The smallest valid PNG: one transparent pixel.
const PNG_BYTES = Uint8Array.from(
  atob(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  ),
  (char) => char.charCodeAt(0),
);

async function rejectionOf(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("Expected the request to fail, but it succeeded");
}

beforeAll(async () => {
  try {
    await registerUser(user);
    userCreated = true;
  } catch (error) {
    if (error instanceof NetworkError) {
      throw new Error(
        `Backend not reachable at ${import.meta.env.VITE_API_URL}; start it with \`docker compose up -d\``,
        { cause: error },
      );
    }
    throw error;
  }
});

afterAll(async () => {
  if (!userCreated) return;
  try {
    await apiRequest<void>("/users/me", {
      method: "DELETE",
      body: { password: user.password },
    });
  } catch (error) {
    throw new Error(`Couldn't delete test user ${user.email}; remove it by hand`, {
      cause: error,
    });
  } finally {
    clearSession();
  }
});

describe("users against the real backend", () => {
  it("returns the signed-in user's profile", async () => {
    const profile = await getCurrentUserProfile();

    expect(profile).toMatchObject({
      email: user.email,
      username: user.username,
      name: "Ada",
      surname: null,
      phone: null,
      imgUrl: null,
      aboutMe: null,
    });
  });

  // The DTO renames this field to snake case; if that changes, "Member since"
  // would silently disappear from the profile header.
  it("includes a readable creation time for a new account", async () => {
    const { created_at: createdAt } = await getCurrentUserProfile();

    expect(createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/);
    expect(formatMemberSince(createdAt ?? "")).not.toBeNull();
  });

  it("saves the sent fields, keeps the others and returns the whole profile", async () => {
    const updated = await updateCurrentUserProfile({ surname: "Lovelace", aboutMe: "**Hi**" });

    expect(updated).toMatchObject({
      username: user.username,
      name: "Ada",
      surname: "Lovelace",
      aboutMe: "**Hi**",
    });
    // Stored, not just echoed back.
    await expect(getCurrentUserProfile()).resolves.toStrictEqual(updated);
  });

  it("clears About you with an empty string", async () => {
    const updated = await updateCurrentUserProfile({ aboutMe: "" });

    expect(updated.aboutMe ?? "").toBe("");
  });

  // The form checks phones first; this guards the field name the backend reports.
  it("reports a malformed phone under the phone field", async () => {
    const error = await rejectionOf(updateCurrentUserProfile({ phone: "12345" }));

    expect(getProfileServerErrors(error)).toStrictEqual({
      kind: "fields",
      errors: [["phone", expect.any(String)]],
    });
  });

  it("stores an uploaded photo and returns the same bytes", async () => {
    await uploadCurrentUserPhoto(new File([PNG_BYTES], "me.png", { type: "image/png" }));

    const { imgUrl } = await getCurrentUserProfile();
    const photo = await getCurrentUserPhoto();

    expect(imgUrl).toMatch(/\.png$/);
    expect(new Uint8Array(await photo.arrayBuffer())).toStrictEqual(PNG_BYTES);
  });

  // The photo cache is keyed by imgUrl; a reused name would keep showing the old photo.
  it("gives every upload a new imgUrl", async () => {
    const before = (await getCurrentUserProfile()).imgUrl;

    await uploadCurrentUserPhoto(new File([PNG_BYTES], "me.png", { type: "image/png" }));

    expect((await getCurrentUserProfile()).imgUrl).not.toBe(before);
  });

  // Guards PHOTO_MAX_BYTES, which the dialog checks before uploading.
  it("accepts a photo of exactly the size limit and refuses one byte more", async () => {
    const atLimit = new File([new Uint8Array(PHOTO_MAX_BYTES)], "big.jpg", { type: "image/jpeg" });
    const overLimit = new File([new Uint8Array(PHOTO_MAX_BYTES + 1)], "big.jpg", {
      type: "image/jpeg",
    });

    await expect(uploadCurrentUserPhoto(atLimit)).resolves.toBeUndefined();
    const error = await rejectionOf(uploadCurrentUserPhoto(overLimit));

    expect(getPhotoUploadError(error)).toBe("This photo is too big. The limit is 1 MB.");
  });

  // Runs after the upload tests, so there is a photo to remove.
  it("removes the photo", async () => {
    await deleteCurrentUserPhoto();

    expect((await getCurrentUserProfile()).imgUrl).toBeNull();
    const error = await rejectionOf(getCurrentUserPhoto());
    expect(error).toMatchObject({ status: 404, code: "AVATAR_NOT_FOUND" });
  });

  it("answers no content when there is no photo to remove", async () => {
    await expect(deleteCurrentUserPhoto()).resolves.toBeUndefined();
  });

  it("puts a wrong current password under its field", async () => {
    const error = await rejectionOf(
      changeCurrentUserPassword({ currentPassword: "wrong-password", newPassword: "new-password-123" }),
    );

    expect(getPasswordServerErrors(error)).toStrictEqual({
      kind: "fields",
      errors: [["currentPassword", "Current password is incorrect."]],
    });
  });

  // Guards the field name in the backend's validation error.
  it("calls a current password that's too short incorrect", async () => {
    const error = await rejectionOf(
      changeCurrentUserPassword({ currentPassword: "short", newPassword: "new-password-123" }),
    );

    expect(getPasswordServerErrors(error)).toStrictEqual({
      kind: "fields",
      errors: [["currentPassword", "Current password is incorrect."]],
    });
  });

  it("changes the password: the new one logs in, the old one doesn't", async () => {
    const newPassword = "new-password-123";
    await changeCurrentUserPassword({ currentPassword: user.password, newPassword });
    try {
      await expect(loginUser({ email: user.email, password: newPassword })).resolves.toBeDefined();
      const oldLogin = await rejectionOf(loginUser({ email: user.email, password: user.password }));
      expect(oldLogin).toMatchObject({ status: 401, code: "INVALID_CREDENTIALS" });
    } finally {
      // Back to the original: afterAll needs it to delete the account.
      await changeCurrentUserPassword({ currentPassword: newPassword, newPassword: user.password });
    }
  });
});
