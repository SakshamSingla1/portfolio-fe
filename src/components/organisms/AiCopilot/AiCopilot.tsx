import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocation } from "react-router-dom";
import DOMPurify from "dompurify";
import {
  FiX, FiSend, FiCheck, FiArrowRight, FiRefreshCw, FiUser, FiFileText, FiBriefcase, FiFolder, FiSearch, FiAlertCircle, FiTrash2,
} from "react-icons/fi";
import { useColors } from "../../../utils/types";
import { useTheme } from "../../../contexts/ThemeContext";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { useAuthenticatedUser } from "../../../hooks/useAuthenticatedUser";
import { useAi } from "../../../hooks/useAi";
import { useApplyAiProposal } from "../../../hooks/useApplyAiProposal";
import { useAiService, aiErrorMessage, type AiChatMessage, type AiProposal } from "../../../services/useAiService";
import { HTTP_STATUS } from "../../../utils/types";
import AiSpark from "../../atoms/AiSpark/AiSpark";

type Turn =
  | { kind: "user"; text: string }
  | { kind: "assistant"; text: string; proposals: AiProposal[] }
  | { kind: "error"; text: string };

type ApplyState = { status: "idle" | "applying" | "applied" | "dismissed" | "error"; message?: string };

const STARTERS = [
  { icon: <FiSearch />, text: "Review my portfolio and tell me the 3 biggest improvements" },
  { icon: <FiUser />, text: "Rewrite my About me so it's sharper and more specific" },
  { icon: <FiFileText />, text: "Write an SEO title, description and keywords for my portfolio" },
  { icon: <FiBriefcase />, text: "Improve the description of my current job" },
];

const EASE = [0.22, 1, 0.36, 1] as const;
const isRich = (p: AiProposal) => p.type === "UPDATE_EXPERIENCE" || p.type === "UPDATE_PROJECT" || p.field === "aboutMe";
const typeIcon = (p: AiProposal) =>
  p.type === "UPDATE_PROFILE" ? <FiUser /> : p.type === "UPDATE_SEO" ? <FiSearch /> : p.type === "UPDATE_EXPERIENCE" ? <FiBriefcase /> : p.type === "UPDATE_PROJECT" ? <FiFolder /> : <FiArrowRight />;

/** Renders the copilot's plain-text reply: "- " lines become a list. */
const ReplyText: React.FC<{ text: string; color: string }> = ({ text, color }) => {
  const blocks: React.ReactNode[] = [];
  let bullets: string[] = [];
  const flush = (key: string) => {
    if (bullets.length) {
      blocks.push(
        <ul key={key} className="list-disc pl-5 space-y-1 my-1.5">
          {bullets.map((b, i) => <li key={i}>{b}</li>)}
        </ul>,
      );
      bullets = [];
    }
  };
  text.split("\n").forEach((line, i) => {
    const t = line.trim();
    if (/^[-•*]\s+/.test(t)) bullets.push(t.replace(/^[-•*]\s+/, ""));
    else {
      flush(`ul-${i}`);
      if (t) blocks.push(<p key={i} className="my-1.5">{t}</p>);
    }
  });
  flush("ul-end");
  return <div className="text-[13.5px] leading-relaxed" style={{ color }}>{blocks}</div>;
};

const ProposalCard: React.FC<{
  proposal: AiProposal;
  state: ApplyState;
  onApply: () => void;
  onDismiss: () => void;
}> = ({ proposal: p, state, onApply, onDismiss }) => {
  const colors = useColors();
  const [showBefore, setShowBefore] = useState(false);
  const rich = isRich(p);

  if (p.type === "NAVIGATE") {
    return (
      <motion.button
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ x: 2 }}
        onClick={onApply}
        className="w-full flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left"
        style={{ background: `${colors.primary500}0d`, border: `1px solid ${colors.primary500}30`, cursor: "pointer" }}
      >
        <span className="min-w-0">
          <span className="block text-[13px] font-semibold" style={{ color: colors.primary700 }}>{p.label}</span>
          <span className="block text-[11.5px] mt-0.5" style={{ color: colors.neutral500 }}>{p.reason}</span>
        </span>
        <FiArrowRight size={15} color={colors.primary600} className="shrink-0" />
      </motion.button>
    );
  }

  const html = (s?: string | null) => ({ __html: DOMPurify.sanitize(s || "") });

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: state.status === "dismissed" ? 0.5 : 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35, ease: EASE }}
      className="rounded-2xl overflow-hidden"
      style={{ background: colors.neutral0, border: `1.5px solid ${state.status === "applied" ? colors.success500 : colors.neutral300}` }}
    >
      <div className="flex items-center gap-2 px-3.5 pt-3 pb-2">
        <span className="flex items-center justify-center w-6 h-6 rounded-lg text-[12px] shrink-0" style={{ background: `${colors.primary500}14`, color: colors.primary600 }}>
          {typeIcon(p)}
        </span>
        <span className="text-[12.5px] font-bold truncate" style={{ color: colors.neutral900 }}>{p.label}</span>
        <span className="ml-auto text-[10px] font-black uppercase tracking-[0.08em] shrink-0" style={{ color: colors.neutral400 }}>
          Suggested edit
        </span>
      </div>
      <p className="px-3.5 text-[12px] leading-snug m-0" style={{ color: colors.neutral500 }}>{p.reason}</p>

      <div className="px-3.5 pt-2.5">
        {(p.currentValue ?? "").trim() !== "" && (
          rich ? (
            <button
              onClick={() => setShowBefore((v) => !v)}
              className="text-[11px] font-semibold mb-1.5"
              style={{ color: colors.neutral500, background: "none", border: "none", padding: 0, cursor: "pointer" }}
            >
              {showBefore ? "Hide current version" : "Show current version"}
            </button>
          ) : (
            <div className="text-[12.5px] line-through mb-1" style={{ color: colors.neutral400 }}>{p.currentValue}</div>
          )
        )}
        <AnimatePresence initial={false}>
          {rich && showBefore && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div
                className="ai-rich text-[12.5px] rounded-lg px-3 py-2 mb-2"
                style={{ background: `${colors.error500}08`, color: colors.neutral500, borderLeft: `3px solid ${colors.error500}55` }}
                dangerouslySetInnerHTML={html(p.currentValue)}
              />
            </motion.div>
          )}
        </AnimatePresence>
        {rich ? (
          <div
            className="ai-rich text-[12.5px] rounded-lg px-3 py-2 max-h-56 overflow-y-auto"
            style={{ background: `${colors.success500}0d`, color: colors.neutral800, borderLeft: `3px solid ${colors.success500}` }}
            dangerouslySetInnerHTML={html(p.proposedValue)}
          />
        ) : (
          <div className="text-[13px] font-medium rounded-lg px-3 py-2" style={{ background: `${colors.success500}0d`, color: colors.neutral900, borderLeft: `3px solid ${colors.success500}` }}>
            {p.proposedValue}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 px-3.5 py-3">
        {state.status === "applied" ? (
          <span className="flex items-center gap-1.5 text-[12.5px] font-semibold" style={{ color: colors.success600 }}>
            <FiCheck /> Saved to your portfolio
          </span>
        ) : state.status === "dismissed" ? (
          <span className="text-[12px]" style={{ color: colors.neutral400 }}>Dismissed</span>
        ) : (
          <>
            <motion.button
              whileTap={{ scale: 0.96 }}
              disabled={state.status === "applying"}
              onClick={onApply}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold"
              style={{ background: colors.primary600, color: "#fff", border: "none", cursor: state.status === "applying" ? "wait" : "pointer", opacity: state.status === "applying" ? 0.7 : 1 }}
            >
              {state.status === "applying" ? <FiRefreshCw className="animate-spin" size={12} /> : <FiCheck size={13} />}
              {state.status === "applying" ? "Saving…" : "Apply"}
            </motion.button>
            <button
              onClick={onDismiss}
              disabled={state.status === "applying"}
              className="rounded-lg px-3 py-1.5 text-[12.5px] font-semibold"
              style={{ background: "transparent", color: colors.neutral500, border: `1px solid ${colors.neutral300}`, cursor: "pointer" }}
            >
              Dismiss
            </button>
            {state.status === "error" && (
              <span className="flex items-center gap-1 text-[11.5px] ml-1" style={{ color: colors.error600 }}>
                <FiAlertCircle size={12} /> {state.message}
              </span>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
};

/**
 * The AI copilot: a slide-over chat grounded in the user's portfolio. It can
 * answer questions and propose edits, but every edit is a card the user must
 * Apply; nothing is saved by the AI itself. Mounted once in the layout and kept
 * mounted (hidden) so the conversation survives navigation.
 */
const AiCopilot: React.FC = () => {
  const colors = useColors();
  const { isDark } = useTheme();
  const isMobile = useIsMobile();
  const location = useLocation();
  const { user } = useAuthenticatedUser();
  const { copilotOpen, closeCopilot, enabled, status, setRemaining, pendingMessage, consumePendingMessage } = useAi();
  const ai = useAiService();
  const apply = useApplyAiProposal();

  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [applyState, setApplyState] = useState<Record<string, ApplyState>>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const firstName = (user?.fullName || "").split(" ")[0];

  // New question / thinking: follow to the bottom. New answer: scroll so the
  // answer's first line is visible (a long reply would otherwise be cut off).
  useEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    const last = turns[turns.length - 1];
    if (!thinking && last && last.kind !== "user") {
      const el = box.querySelector<HTMLElement>(`[data-turn="${turns.length - 1}"]`);
      if (el) {
        box.scrollTo({ top: el.offsetTop - 12, behavior: "smooth" });
        return;
      }
    }
    box.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
  }, [turns, thinking]);

  useEffect(() => {
    if (copilotOpen) requestAnimationFrame(() => inputRef.current?.focus());
  }, [copilotOpen]);

  const history = useMemo<AiChatMessage[]>(
    () => turns.flatMap((t): AiChatMessage[] =>
      t.kind === "user" ? [{ role: "user", content: t.text }] : t.kind === "assistant" ? [{ role: "assistant", content: t.text }] : []),
    [turns],
  );

  const send = useCallback(async (text: string) => {
    const msg = text.trim();
    if (!msg || thinking) return;
    setInput("");
    setTurns((t) => [...t, { kind: "user", text: msg }]);
    setThinking(true);
    try {
      const res = await ai.chat([...history, { role: "user", content: msg }], location.pathname);
      if (res?.status === HTTP_STATUS.OK) {
        const data = res.data.data;
        setTurns((t) => [...t, { kind: "assistant", text: data.reply, proposals: data.proposals ?? [] }]);
        setRemaining(data.remainingToday);
      } else {
        setTurns((t) => [...t, { kind: "error", text: aiErrorMessage(res) }]);
      }
    } catch {
      setTurns((t) => [...t, { kind: "error", text: aiErrorMessage(null) }]);
    } finally {
      setThinking(false);
    }
  }, [ai, history, location.pathname, setRemaining, thinking]);

  // A message queued by openCopilot("…") (command bar, insights, write button).
  useEffect(() => {
    if (copilotOpen && pendingMessage && enabled) {
      const m = consumePendingMessage();
      if (m) send(m);
    }
  }, [copilotOpen, pendingMessage, enabled, consumePendingMessage, send]);

  const onApply = async (p: AiProposal) => {
    if (p.type === "NAVIGATE") {
      await apply(p);
      if (isMobile) closeCopilot();
      return;
    }
    setApplyState((s) => ({ ...s, [p.id]: { status: "applying" } }));
    try {
      await apply(p);
      setApplyState((s) => ({ ...s, [p.id]: { status: "applied" } }));
      // Lets an open page refetch so the saved change shows up without a reload.
      window.dispatchEvent(new CustomEvent("ai-proposal-applied", { detail: p }));
    } catch (e) {
      setApplyState((s) => ({ ...s, [p.id]: { status: "error", message: (e as Error).message } }));
    }
  };

  const panelBg = isDark ? `${colors.neutral0}f2` : `${colors.neutral0}f5`;

  return (
    <AnimatePresence>
      {copilotOpen && (
        <>
          {isMobile && (
            <motion.div
              className="fixed inset-0 z-[1500]"
              style={{ background: "rgba(0,0,0,0.35)" }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeCopilot}
            />
          )}
          <motion.aside
            role="dialog"
            aria-label="AI copilot"
            initial={{ x: "105%", opacity: 0.6 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "105%", opacity: 0.6 }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="fixed z-[1600] flex flex-col overflow-hidden"
            style={{
              top: isMobile ? 0 : 12,
              right: isMobile ? 0 : 12,
              bottom: isMobile ? 0 : 12,
              width: isMobile ? "100%" : 440,
              borderRadius: isMobile ? 0 : 22,
              background: panelBg,
              backdropFilter: "blur(18px)",
              WebkitBackdropFilter: "blur(18px)",
              border: isMobile ? "none" : `1.5px solid ${colors.neutral300}`,
              boxShadow: isDark ? "0 24px 60px rgba(0,0,0,0.55)" : "0 24px 60px -12px rgba(15,23,42,0.28)",
            }}
          >
            {/* header */}
            <div className="relative flex items-center gap-3 px-4 py-3.5 shrink-0" style={{ borderBottom: `1px solid ${colors.neutral200}` }}>
              <div
                aria-hidden
                className="absolute inset-0 pointer-events-none"
                style={{ background: `linear-gradient(120deg, ${colors.primary500}14, transparent 55%, ${colors.secondary500 ?? colors.primary500}10)` }}
              />
              <div className="relative flex items-center justify-center w-9 h-9 rounded-xl" style={{ background: `${colors.primary500}14`, border: `1px solid ${colors.primary500}30` }}>
                <AiSpark size={19} thinking={thinking} />
              </div>
              <div className="relative min-w-0">
                <div className="text-[14.5px] font-black tracking-tight" style={{ color: colors.neutral900 }}>Portfolio Copilot</div>
                <div className="text-[11px]" style={{ color: colors.neutral500 }}>
                  {enabled
                    ? `Knows your portfolio · ${status?.remainingToday ?? "–"}/${status?.dailyLimit ?? "–"} left today`
                    : "AI is not configured"}
                </div>
              </div>
              <div className="relative ml-auto flex items-center gap-1">
                {turns.length > 0 && (
                  <button
                    title="New conversation"
                    onClick={() => { setTurns([]); setApplyState({}); }}
                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{ background: "transparent", border: "none", color: colors.neutral500, cursor: "pointer" }}
                  >
                    <FiTrash2 size={15} />
                  </button>
                )}
                <button
                  title="Close (Ctrl+J)"
                  onClick={closeCopilot}
                  className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{ background: "transparent", border: "none", color: colors.neutral500, cursor: "pointer" }}
                >
                  <FiX size={18} />
                </button>
              </div>
            </div>

            {/* conversation */}
            <div ref={scrollRef} className="relative flex-1 overflow-y-auto px-4 py-4 space-y-4">
              {!enabled ? (
                <div className="mt-10 text-center px-6">
                  <div className="mx-auto mb-4 w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: `${colors.primary500}12` }}>
                    <AiSpark size={28} />
                  </div>
                  <div className="text-[15px] font-bold" style={{ color: colors.neutral900 }}>AI features are switched off</div>
                  <p className="text-[13px] mt-2 leading-relaxed" style={{ color: colors.neutral500 }}>
                    {status === null
                      ? "Checking AI availability…"
                      : "Your administrator needs to add a Gemini API key (GEMINI_API_KEY) on the server to turn on the copilot, writing assistant and insights."}
                  </p>
                </div>
              ) : turns.length === 0 ? (
                <motion.div initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.06 } } }}>
                  <motion.div variants={{ hidden: { opacity: 0, y: 8 }, visible: { opacity: 1, y: 0 } }} className="pt-4 pb-5">
                    <div className="text-[20px] font-black tracking-tight leading-tight" style={{ color: colors.neutral900 }}>
                      Hi{firstName ? ` ${firstName}` : ""}, what should we improve?
                    </div>
                    <p className="text-[13px] mt-2 leading-relaxed" style={{ color: colors.neutral500 }}>
                      I can read your whole portfolio, explain your analytics, and draft changes. You review every edit and nothing is saved until you click Apply.
                    </p>
                  </motion.div>
                  {STARTERS.map((s) => (
                    <motion.button
                      key={s.text}
                      variants={{ hidden: { opacity: 0, y: 8 }, visible: { opacity: 1, y: 0 } }}
                      whileHover={{ x: 3 }}
                      onClick={() => send(s.text)}
                      className="w-full flex items-center gap-3 text-left rounded-xl px-3.5 py-3 mb-2"
                      style={{ background: colors.neutral0, border: `1px solid ${colors.neutral200}`, color: colors.neutral700, cursor: "pointer" }}
                    >
                      <span className="flex items-center justify-center w-7 h-7 rounded-lg shrink-0 text-[13px]" style={{ background: `${colors.primary500}12`, color: colors.primary600 }}>{s.icon}</span>
                      <span className="text-[13px] font-medium">{s.text}</span>
                    </motion.button>
                  ))}
                </motion.div>
              ) : (
                turns.map((t, i) => (
                  <motion.div key={i} data-turn={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE }}>
                    {t.kind === "user" ? (
                      <div className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-br-md px-3.5 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-wrap"
                          style={{ background: colors.primary600, color: "#fff" }}>
                          {t.text}
                        </div>
                      </div>
                    ) : t.kind === "error" ? (
                      <div className="flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-[13px]" style={{ background: `${colors.error500}0d`, color: colors.error600, border: `1px solid ${colors.error500}30` }}>
                        <FiAlertCircle className="mt-0.5 shrink-0" /> {t.text}
                      </div>
                    ) : (
                      <div className="flex gap-2.5">
                        <div className="shrink-0 mt-0.5"><AiSpark size={18} /></div>
                        <div className="min-w-0 flex-1 space-y-2.5">
                          <ReplyText text={t.text} color={colors.neutral800} />
                          {t.proposals.map((p) => (
                            <ProposalCard
                              key={p.id}
                              proposal={p}
                              state={applyState[p.id] ?? { status: "idle" }}
                              onApply={() => onApply(p)}
                              onDismiss={() => setApplyState((s) => ({ ...s, [p.id]: { status: "dismissed" } }))}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))
              )}

              {thinking && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2.5">
                  <AiSpark size={18} thinking />
                  <span className="ai-shimmer-text text-[13px] font-medium">Reading your portfolio…</span>
                </motion.div>
              )}
            </div>

            {/* composer */}
            {enabled && (
              <div className="shrink-0 px-3.5 pb-3.5 pt-2" style={{ borderTop: `1px solid ${colors.neutral200}` }}>
                <div className="flex items-end gap-2 rounded-2xl px-3 py-2" style={{ background: colors.neutral50, border: `1.5px solid ${colors.neutral300}` }}>
                  <textarea
                    ref={inputRef}
                    value={input}
                    rows={1}
                    placeholder="Ask anything about your portfolio…"
                    onChange={(e) => {
                      setInput(e.target.value);
                      e.target.style.height = "auto";
                      e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        send(input);
                      }
                    }}
                    className="flex-1 resize-none bg-transparent outline-none text-[13.5px] leading-relaxed py-1"
                    style={{ color: colors.neutral900, border: "none", maxHeight: 140 }}
                  />
                  <motion.button
                    whileTap={{ scale: 0.92 }}
                    disabled={!input.trim() || thinking}
                    onClick={() => send(input)}
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      background: input.trim() && !thinking ? `linear-gradient(135deg, ${colors.primary500}, ${colors.secondary500 ?? colors.primary700})` : colors.neutral200,
                      color: "#fff",
                      border: "none",
                      cursor: input.trim() && !thinking ? "pointer" : "default",
                    }}
                    title="Send (Enter)"
                  >
                    <FiSend size={15} />
                  </motion.button>
                </div>
                <div className="text-[10.5px] mt-1.5 text-center" style={{ color: colors.neutral400 }}>
                  AI can make mistakes. Review every suggestion before you apply it.
                </div>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};

export default AiCopilot;
