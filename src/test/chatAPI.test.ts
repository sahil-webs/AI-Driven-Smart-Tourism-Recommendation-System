import { afterEach, describe, expect, it, vi } from "vitest";
import { sendChat, toSpeech, type ChatTurn } from "@/lib/chatAPI";

const turn = (content: string): ChatTurn => ({ role: "user", content });

afterEach(() => vi.unstubAllGlobals());

describe("sendChat", () => {
  it("sends only the latest 10 turns and returns the reply", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ reply: "Hi", sources: [] }) });
    vi.stubGlobal("fetch", fetchMock);
    const turns = Array.from({ length: 14 }, (_, i) => turn(String(i)));
    await expect(sendChat(turns)).resolves.toEqual({ reply: "Hi", sources: [] });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).messages).toEqual(turns.slice(4));
  });

  it("removes citation numbers but keeps links", async () => {
    const reply = "Closed on Mondays [1][2]. See [2](https://a.in) or [3].";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ reply, sources: [] }) }));
    expect((await sendChat([turn("hi")])).reply).toBe("Closed on Mondays. See [2](https://a.in) or.");
  });

  it("shows the server's error message", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: "Busy" }) }));
    await expect(sendChat([turn("hi")])).rejects.toThrow("Busy");
  });
});

it("cleans text for speech", () => {
  expect(toSpeech("**Closed** on Mondays.\n- Rs 200")).toBe("Closed on Mondays. - Rs 200");
});
