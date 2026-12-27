/** Client for the backend's /chat endpoint. */

import { API_BASE_URL, type Source } from "@/lib/tripPlannerAPI";

/** Dispatch this event on window to open the chat from anywhere on the site. */
export const OPEN_CHAT_EVENT = "open-chat";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ChatSource {
  number: number;
  title: string;
  links: Source[];
}

export interface ChatReply {
  reply: string;
  sources: ChatSource[];
}

/** Sends the conversation and returns the reply, or throws an Error with a message for the user. */
export async function sendChat(messages: ChatTurn[]): Promise<ChatReply> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: messages.slice(-10) }),
    });
  } catch {
    throw new Error("Can't reach the chat server. Is the backend running?");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    throw new Error(body?.error || "Something went wrong. Please try again.");
  }
  return { ...body, reply: withoutCitations(body.reply) } as ChatReply;
}

/** Removes citation numbers like [1]. The sources are listed under the answer instead. */
const withoutCitations = (text: string) => text.replace(/\s*\[\d+\](?!\()/g, "");

/** Removes Markdown, so text-to-speech reads naturally. */
export const toSpeech = (text: string) =>
  text.replace(/[*_#`|>]/g, "").replace(/\s+/g, " ").trim();
