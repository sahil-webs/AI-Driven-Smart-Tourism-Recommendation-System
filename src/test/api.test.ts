import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { post } from "@/lib/api";

const reply = (body: unknown, ok = true) => ({ ok, json: async () => body });
const asleep = new TypeError("Failed to fetch");
const errorPage = { ok: false, json: async () => { throw new SyntaxError("not JSON"); } };

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe("post", () => {
  it.each([["no connection", asleep], ["an error page from the host", errorPage]])(
    "waits for a sleeping server and tries again after %s", async (_, first) => {
      const fetchMock = vi.fn()
        .mockImplementationOnce(async () => { if (first instanceof Error) throw first; return first; })
        .mockRejectedValueOnce(asleep) // health: still asleep
        .mockResolvedValueOnce(reply({ status: "ok" }))
        .mockResolvedValueOnce(reply({ crowd_level: "High" }));
      vi.stubGlobal("fetch", fetchMock);
      const result = post("/predict", {}, 60_000);
      await vi.runAllTimersAsync();
      await expect(result).resolves.toEqual({ crowd_level: "High" });
      expect(fetchMock.mock.calls.map(([url]) => url.split("5000")[1])).toEqual(["/predict", "/health", "/health", "/predict"]);
    });

  it("gives up in the end with a friendly message", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(asleep));
    const result = expect(post("/predict", {}, 60_000)).rejects.toThrow("Can't reach the server");
    await vi.runAllTimersAsync();
    await result;
  });

  it("doesn't repeat a request that the backend refused", async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply({ error: "Busy" }, false));
    vi.stubGlobal("fetch", fetchMock);
    await expect(post("/chat", {}, 60_000)).rejects.toThrow("Busy");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
