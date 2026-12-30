/** Sends requests to the backend, and waits for it if the free server is asleep. */

export const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

const PAUSE_MS = 3000;
// A sleeping server needs about a minute. On a developer's own computer there is nothing to wait for.
const MAX_WAIT_MS = API_BASE_URL.includes("//localhost") ? 0 : 120_000;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Asks the server if it's awake until it says yes. Returns false if it doesn't in time. */
async function waitUntilAwake(deadline: number): Promise<boolean> {
  while (Date.now() < deadline) {
    // Not AbortSignal.timeout, because older phones don't have it
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    try {
      const response = await fetch(`${API_BASE_URL}/health`, { signal: controller.signal });
      if (response.ok) return true;
    } catch {
      // Still asleep
    } finally {
      clearTimeout(timer);
    }
    await pause(PAUSE_MS);
  }
  return false;
}

/** One try. Returns null if our backend didn't answer: no connection, or an error page from the host. */
async function send(path: string, data: unknown) {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const body = await response.json().catch(() => null);
    return body && { ok: response.ok, body };
  } catch {
    return null;
  }
}

/** Returns the reply, or throws an Error with a message that can be shown to the user. */
export async function post<T>(path: string, data: unknown, maxWaitMs = MAX_WAIT_MS): Promise<T> {
  const deadline = Date.now() + maxWaitMs;
  let reply = await send(path, data);
  // Sent again only once, because each chat question counts towards the daily limit
  if (!reply && (await waitUntilAwake(deadline))) reply = await send(path, data);
  if (!reply) throw new Error("Can't reach the server right now. Check your internet connection and try again in a minute.");
  if (!reply.ok) throw new Error(reply.body.error || "Something went wrong. Please try again.");
  return reply.body as T;
}
