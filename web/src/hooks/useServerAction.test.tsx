import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useServerAction } from "./useServerAction";

describe("useServerAction", () => {
  it("passes the arguments and keeps the error from a failed action", async () => {
    const action = vi.fn().mockResolvedValue({ ok: false, error: "Not found" });
    const { result } = renderHook(() => useServerAction(action));

    await act(async () => result.current.run("c1", 2));
    expect(action).toHaveBeenCalledWith("c1", 2);
    expect(result.current.error).toBe("Not found");
    expect(result.current.pending).toBe(false);
  });

  it("clears the error when run again and it succeeds", async () => {
    const action = vi.fn().mockResolvedValueOnce({ ok: false, error: "Down" }).mockResolvedValueOnce({ ok: true });
    const { result } = renderHook(() => useServerAction(action));

    await act(async () => result.current.run());
    expect(result.current.error).toBe("Down");
    await act(async () => result.current.run());
    expect(result.current.error).toBeNull();
  });
});
