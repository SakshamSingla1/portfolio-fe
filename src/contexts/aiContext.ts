import { createContext } from "react";
import type { AiStatus } from "../services/useAiService";

export interface AiContextValue {
  /** null while the first status check is in flight. */
  status: AiStatus | null;
  enabled: boolean;
  refreshStatus: () => void;
  /** Lets AI calls update the remaining-today counter without another request. */
  setRemaining: (n: number) => void;
  copilotOpen: boolean;
  /** Opens the copilot; with `message`, sends it as the user's first question. */
  openCopilot: (message?: string) => void;
  closeCopilot: () => void;
  /** Message queued by openCopilot(message), consumed once by the panel. */
  pendingMessage: string | null;
  consumePendingMessage: () => string | null;
}

export const AiContext = createContext<AiContextValue | null>(null);
