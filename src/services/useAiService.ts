import { useMemo } from "react";
import { request } from ".";
import { API_METHOD } from "../utils/constant";
import { useAuthenticatedUser } from "../hooks/useAuthenticatedUser";

/* ─── AI assistant API (backend: /api/v1/ai, Google Gemini) ───────────────
 * Every endpoint is read-only with respect to the portfolio: drafts and
 * proposals come back to the UI, and nothing is saved until the user
 * applies it through the normal services. */

export interface AiStatus {
  enabled: boolean;
  model: string | null;
  dailyLimit: number;
  remainingToday: number;
}

export type AiDraftType =
  | "BIO" | "HEADLINE" | "EXPERIENCE_DESCRIPTION" | "PROJECT_DESCRIPTION" | "BLOG_POST"
  | "SERVICE_DESCRIPTION" | "ACHIEVEMENT_DESCRIPTION" | "CERTIFICATION_DESCRIPTION"
  | "EDUCATION_DESCRIPTION" | "GENERIC";

export interface AiDraftRequest {
  contentType: AiDraftType;
  instruction?: string;
  currentText?: string;
  context?: Record<string, string>;
}

export interface AiChatMessage {
  role: "user" | "assistant";
  content: string;
}

export type AiProposalType = "UPDATE_PROFILE" | "UPDATE_SEO" | "UPDATE_EXPERIENCE" | "UPDATE_PROJECT" | "NAVIGATE";

export interface AiProposal {
  id: string;
  type: AiProposalType;
  targetId?: number | null;
  field?: string | null;
  label?: string | null;
  currentValue?: string | null;
  proposedValue?: string | null;
  reason: string;
  route?: string | null;
}

export interface AiChatResponse {
  reply: string;
  proposals: AiProposal[];
  remainingToday: number;
}

export interface AiInsights {
  headline: string;
  summary: string;
  wins: string[];
  suggestions: { title: string; detail: string; impact: "HIGH" | "MEDIUM" | "LOW"; route?: string | null }[];
  generatedAt: string;
}

export interface AiCommandResult {
  action: "NAVIGATE" | "ASK_COPILOT";
  route?: string | null;
  label?: string | null;
}

const AI_URLS = {
  STATUS: "/ai/status",
  DRAFT: "/ai/draft",
  CHAT: "/ai/chat",
  INSIGHTS: "/ai/insights",
  COMMAND: "/ai/command",
};

// AI calls cost money per request: never let the global axios-retry policy
// silently repeat one (it retries 5xx three times by default).
const NO_RETRY = { "axios-retry": { retries: 0 } } as unknown as { params: Record<string, unknown> };

/** Readable error text from a failed AI response (backend `message`). */
export const aiErrorMessage = (res: any, fallback = "The AI assistant couldn't answer right now. Please try again."): string =>
  res?.data?.message || fallback;

export const useAiService = () => {
  const { user } = useAuthenticatedUser();

  return useMemo(() => {
    const status = () => request(API_METHOD.GET, AI_URLS.STATUS, user, null, NO_RETRY);
    const draft = (body: AiDraftRequest) => request(API_METHOD.POST, AI_URLS.DRAFT, user, body, NO_RETRY);
    const chat = (messages: AiChatMessage[], currentRoute: string) =>
      request(API_METHOD.POST, AI_URLS.CHAT, user, { messages, currentRoute }, NO_RETRY);
    const insights = (refresh = false) =>
      request(API_METHOD.GET, AI_URLS.INSIGHTS, user, null, { ...NO_RETRY, params: { refresh } } as typeof NO_RETRY);
    const command = (text: string) => request(API_METHOD.POST, AI_URLS.COMMAND, user, { text }, NO_RETRY);
    return { status, draft, chat, insights, command };
  }, [user]);
};
