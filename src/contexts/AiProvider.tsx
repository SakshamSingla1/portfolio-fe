import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AiContext } from "./aiContext";
import { useAiService, type AiStatus } from "../services/useAiService";
import { HTTP_STATUS } from "../utils/types";

/** Owns AI availability + the copilot panel state for the admin layout. Also
 * listens for a global "open-ai-copilot" event (detail: optional message) so
 * deeply nested UI can open the copilot without prop drilling, the same way
 * the command palette is opened. */
export const AiProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ai = useAiService();
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);
  const pendingRef = useRef<string | null>(null);

  const refreshStatus = useCallback(() => {
    ai.status()
      .then((res) => {
        if (res?.status === HTTP_STATUS.OK) setStatus(res.data.data);
        else setStatus({ enabled: false, model: null, dailyLimit: 0, remainingToday: 0 });
      })
      .catch(() => setStatus({ enabled: false, model: null, dailyLimit: 0, remainingToday: 0 }));
  }, [ai]);

  useEffect(() => { refreshStatus(); }, [refreshStatus]);

  const openCopilot = useCallback((message?: string) => {
    if (message && message.trim()) {
      pendingRef.current = message.trim();
      setPendingMessage(message.trim());
    }
    setCopilotOpen(true);
  }, []);

  const consumePendingMessage = useCallback(() => {
    const m = pendingRef.current;
    pendingRef.current = null;
    setPendingMessage(null);
    return m;
  }, []);

  useEffect(() => {
    const handler = (e: Event) => openCopilot((e as CustomEvent<string | undefined>).detail);
    const keys = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setCopilotOpen((o) => !o);
      }
    };
    window.addEventListener("open-ai-copilot", handler);
    window.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("open-ai-copilot", handler);
      window.removeEventListener("keydown", keys);
    };
  }, [openCopilot]);

  const value = useMemo(() => ({
    status,
    enabled: !!status?.enabled,
    refreshStatus,
    setRemaining: (n: number) => setStatus((s) => (s ? { ...s, remainingToday: n } : s)),
    copilotOpen,
    openCopilot,
    closeCopilot: () => setCopilotOpen(false),
    pendingMessage,
    consumePendingMessage,
  }), [status, refreshStatus, copilotOpen, openCopilot, pendingMessage, consumePendingMessage]);

  return <AiContext.Provider value={value}>{children}</AiContext.Provider>;
};
