/** Client for the backend's /chat endpoint. */

import { post } from "@/lib/api";
import type { Source } from "@/lib/tripPlannerAPI";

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
  const answer = await post<ChatReply>("/chat", { messages: messages.slice(-10) });
  return { ...answer, reply: withoutCitations(answer.reply) };
}

/** Removes citation numbers like [1]. The sources are listed under the answer instead. */
const withoutCitations = (text: string) => text.replace(/\s*\[\d+\](?!\()/g, "");

/** Removes Markdown, so text-to-speech reads naturally. */
export const toSpeech = (text: string) =>
  text.replace(/[*_#`|>]/g, "").replace(/\s+/g, " ").trim();
