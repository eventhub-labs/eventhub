import { describe, expect, it } from "vitest";

import { ApiError, httpRequest } from "@/api/http";
import { jsonResponse, stubFetch } from "@/api/test-helpers";

// The JSON path is covered through the auth and users tests; these cover uploads and binary answers.
describe("httpRequest", () => {
  it("sends FormData as it is, leaving the Content-Type to the browser", async () => {
    const fetchMock = stubFetch(new Response(null, { status: 204 }));
    const form = new FormData();
    form.append("file", new Blob(["photo"]), "me.png");

    await httpRequest("/upload", { method: "PATCH", body: form });

    const [, init] = fetchMock.mock.calls[0];
    expect(init?.body).toBe(form);
    // Set by hand it would lack the multipart boundary the server needs.
    expect(new Headers(init?.headers).has("Content-Type")).toBe(false);
  });

  it("returns a binary answer as a Blob", async () => {
    stubFetch(new Response(new Uint8Array([1, 2, 3]), { status: 200 }));

    const blob = await httpRequest<Blob>("/photo", { responseType: "blob" });

    expect(blob).toBeInstanceOf(Blob);
    expect(new Uint8Array(await blob.arrayBuffer())).toStrictEqual(new Uint8Array([1, 2, 3]));
  });

  it("still reads a JSON error when a Blob was asked for", async () => {
    stubFetch(jsonResponse(404, { code: "AVATAR_NOT_FOUND", message: "No photo" }));

    const error: unknown = await httpRequest("/photo", { responseType: "blob" }).catch(
      (thrown: unknown) => thrown,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, code: "AVATAR_NOT_FOUND" });
  });
});
