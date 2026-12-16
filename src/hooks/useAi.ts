import { useContext } from "react";
import { AiContext, type AiContextValue } from "../contexts/aiContext";

const DISABLED: AiContextValue = {
  status: null,
  enabled: false,
  refreshStatus: () => {},
  setRemaining: () => {},
  copilotOpen: false,
  openCopilot: () => {},
  closeCopilot: () => {},
  pendingMessage: null,
  consumePendingMessage: () => null,
};

/** AI state for the admin portal. Outside the provider (e.g. public pages) AI is simply off. */
export const useAi = (): AiContextValue => useContext(AiContext) ?? DISABLED;
