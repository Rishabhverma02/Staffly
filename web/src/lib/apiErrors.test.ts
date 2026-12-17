import { describe, expect, it } from "vitest";
import { ApiError } from "./api-client";
import { apiErrorHint, loadOrError } from "./apiErrors";

describe("API errors on a page", () => {
  it("tells a developer how to fix an unreachable API or unknown business", () => {
    expect(apiErrorHint(new ApiError(0, "down"))).toContain("uvicorn");
    expect(apiErrorHint(new ApiError(401, "Unknown business"))).toContain("STAFFLY_DEV_TENANT_ID");
    expect(apiErrorHint(new ApiError(500, "boom"))).toBeNull();
  });

  it("returns API errors as values and rethrows anything else", async () => {
    await expect(loadOrError(async () => 5)).resolves.toBe(5);
    const error = new ApiError(404, "x");
    await expect(
      loadOrError(async () => {
        throw error;
      }),
    ).resolves.toBe(error);
    await expect(
      loadOrError(async () => {
        throw new Error("bug");
      }),
    ).rejects.toThrow("bug");
  });
});
