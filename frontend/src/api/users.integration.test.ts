import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { registerUser } from "@/api/auth";
import { apiRequest } from "@/api/client";
import { NetworkError } from "@/api/http";
import { getCurrentUserProfile, updateCurrentUserProfile } from "@/api/users";
import { formatMemberSince } from "@/features/profile/member-since";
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
});
