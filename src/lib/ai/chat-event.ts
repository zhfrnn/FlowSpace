import type { UserContext } from "@/lib/ai/chat"

export const AI_CHAT_OPEN = "flowspace:ai-chat-open"

export interface AiChatOpenDetail {
  context?: UserContext
  brief?: string
  prompt?: string
}

export function openAiChat(detail?: AiChatOpenDetail) {
  window.dispatchEvent(new CustomEvent<AiChatOpenDetail>(AI_CHAT_OPEN, { detail }))
}
