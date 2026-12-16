import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocation } from "react-router-dom";
import DOMPurify from "dompurify";
import { FiCheck, FiCornerDownLeft, FiRefreshCw, FiX, FiPlus } from "react-icons/fi";
import { useColors } from "../../../utils/types";
import { useAi } from "../../../hooks/useAi";
import { useAiService, aiErrorMessage, type AiDraftType } from "../../../services/useAiService";
import { HTTP_STATUS } from "../../../utils/types";
import AiSpark from "../../atoms/AiSpark/AiSpark";

/** Which kind of content a rich-text field holds, from the page it's on. */
const TYPE_BY_SECTION: Record<string, AiDraftType> = {
  profile: "BIO",
  experience: "EXPERIENCE_DESCRIPTION",
  projects: "PROJECT_DESCRIPTION",
  blogs: "BLOG_POST",
  services: "SERVICE_DESCRIPTION",
  achievements: "ACHIEVEMENT_DESCRIPTION",
  certifications: "CERTIFICATION_DESCRIPTION",
  education: "EDUCATION_DESCRIPTION",
};
// Testimonials are other people's words about the user; drafting them with AI
// would produce fabricated reviews, so the assistant is never offered there.
const BLOCKED_SECTIONS = new Set(["testimonials", "testimonial-requests"]);
const SKIP_FIELD = /pass|email|phone|url|link|token|otp|code/i;

const isEmpty = (html: string) => !html || !html.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();

/** Collects other values already typed in the same form, as grounding context. */
const collectContext = (anchor: HTMLElement | null): Record<string, string> => {
  const scope = anchor?.closest("[data-ai-scope]") ?? anchor?.closest("form") ?? document.querySelector("main");
  const out: Record<string, string> = {};
  if (!scope) return out;
  scope.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input[name], textarea[name]").forEach((el) => {
    if (Object.keys(out).length >= 10) return;
    const type = (el as HTMLInputElement).type;
    if (type && !["text", "search", "number", "date", "month", ""].includes(type) && el.tagName === "INPUT") return;
    if (SKIP_FIELD.test(el.name) || !el.value?.trim()) return;
    out[el.name] = el.value.trim().slice(0, 200);
  });
  return out;
};

interface Props {
  value: string;
  /** Called with the HTML to put into the field. */
  onApply: (html: string) => void;
  contentType?: AiDraftType;
}

/**
 * "Write with AI" for a rich-text field: quick actions (draft / improve /
 * shorten / expand / fix) or a custom instruction, then a preview the user
 * accepts (replace or append) or discards. Nothing changes in the field until
 * they accept. Renders nothing when AI is off or on blocked pages.
 */
const AiWriteAssist: React.FC<Props> = ({ value, onApply, contentType }) => {
  const colors = useColors();
  const location = useLocation();
  const { enabled, setRemaining, status } = useAi();
  const ai = useAiService();
  const anchorRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastInstruction, setLastInstruction] = useState("");

  const section = location.pathname.split("/")[1] ?? "";
  const type: AiDraftType = contentType ?? TYPE_BY_SECTION[section] ?? "GENERIC";
  const empty = isEmpty(value);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => { if (!anchorRef.current?.contains(e.target as Node)) setMenuOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  if (!enabled || BLOCKED_SECTIONS.has(section)) return null;

  const run = async (instruction: string) => {
    setMenuOpen(false);
    setBusy(true);
    setError(null);
    setDraft(null);
    setLastInstruction(instruction);
    try {
      const res = await ai.draft({ contentType: type, instruction, currentText: empty ? "" : value, context: collectContext(anchorRef.current) });
      if (res?.status === HTTP_STATUS.OK) {
        setDraft(res.data.data.text);
        if (status) setRemaining(Math.max(0, status.remainingToday - 1));
      } else {
        setError(aiErrorMessage(res));
      }
    } catch {
      setError(aiErrorMessage(null));
    } finally {
      setBusy(false);
    }
  };

  const actions = empty
    ? [{ label: "Draft it for me", instruction: "Write a first draft based on my portfolio and the other fields in this form" }]
    : [
        { label: "Improve writing", instruction: "Improve it: clearer, more specific and more compelling, same facts" },
        { label: "Make it shorter", instruction: "Make it about 40% shorter, keep the strongest points" },
        { label: "Make it more detailed", instruction: "Expand it with more concrete detail, using only facts from my portfolio and this text" },
        { label: "Fix grammar & tone", instruction: "Fix grammar, spelling and tone only; keep the content and length" },
      ];

  return (
    <div ref={anchorRef} className="relative">
      <div className="flex justify-end -mt-1 mb-1.5">
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.97 }}
          disabled={busy}
          onClick={() => setMenuOpen((o) => !o)}
          className="flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold"
          style={{
            background: `linear-gradient(135deg, ${colors.primary500}14, ${(colors.secondary500 ?? colors.primary500)}14)`,
            border: `1px solid ${colors.primary500}35`,
            color: colors.primary700,
            cursor: busy ? "wait" : "pointer",
          }}
        >
          <AiSpark size={13} thinking={busy} />
          {busy ? <span className="ai-shimmer-text">Writing…</span> : "Write with AI"}
        </motion.button>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-8 z-30 w-72 rounded-2xl p-1.5"
            style={{ background: colors.neutral0, border: `1.5px solid ${colors.neutral300}`, boxShadow: "0 16px 40px -12px rgba(15,23,42,0.3)" }}
          >
            {actions.map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={() => run(a.instruction)}
                className="w-full text-left rounded-xl px-3 py-2 text-[13px] font-medium transition-colors"
                style={{ background: "transparent", border: "none", color: colors.neutral800, cursor: "pointer" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = `${colors.primary500}0f`)}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                {a.label}
              </button>
            ))}
            <form
              onSubmit={(e) => { e.preventDefault(); if (custom.trim()) run(custom.trim()); }}
              className="flex items-center gap-1.5 mt-1 rounded-xl px-2.5 py-1.5"
              style={{ background: colors.neutral50, border: `1px solid ${colors.neutral200}` }}
            >
              <input
                autoFocus
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                placeholder="Or tell AI what to write…"
                className="flex-1 bg-transparent outline-none text-[12.5px]"
                style={{ color: colors.neutral900, border: "none" }}
              />
              <button type="submit" disabled={!custom.trim()} style={{ background: "none", border: "none", color: colors.primary600, cursor: "pointer" }}>
                <FiCornerDownLeft size={14} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {(draft || error) && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="mb-3 rounded-2xl" style={{ border: `1.5px solid ${error ? colors.error500 + "50" : colors.primary500 + "45"}`, background: error ? `${colors.error500}08` : `${colors.primary500}07` }}>
              <div className="flex items-center gap-2 px-3.5 pt-2.5">
                <AiSpark size={14} />
                <span className="text-[11px] font-black uppercase tracking-[0.08em]" style={{ color: error ? colors.error600 : colors.primary700 }}>
                  {error ? "Couldn't write that" : "AI suggestion: review before using"}
                </span>
              </div>
              {error ? (
                <p className="px-3.5 pb-3 pt-1.5 text-[13px] m-0" style={{ color: colors.error600 }}>{error}</p>
              ) : (
                <div className="ai-rich px-3.5 pt-2 pb-1 text-[13.5px] max-h-72 overflow-y-auto" style={{ color: colors.neutral800 }}
                  dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(draft || "") }} />
              )}
              <div className="flex flex-wrap items-center gap-2 px-3.5 py-2.5">
                {!error && (
                  <>
                    <button type="button" onClick={() => { onApply(DOMPurify.sanitize(draft || "")); setDraft(null); }}
                      className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold"
                      style={{ background: colors.primary600, color: "#fff", border: "none", cursor: "pointer" }}>
                      <FiCheck size={13} /> {empty ? "Use this" : "Replace text"}
                    </button>
                    {!empty && (
                      <button type="button" onClick={() => { onApply(`${value}${DOMPurify.sanitize(draft || "")}`); setDraft(null); }}
                        className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold"
                        style={{ background: "transparent", color: colors.neutral700, border: `1px solid ${colors.neutral300}`, cursor: "pointer" }}>
                        <FiPlus size={13} /> Add below
                      </button>
                    )}
                  </>
                )}
                <button type="button" onClick={() => run(lastInstruction)}
                  className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-semibold"
                  style={{ background: "transparent", color: colors.neutral700, border: `1px solid ${colors.neutral300}`, cursor: "pointer" }}>
                  <FiRefreshCw size={12} /> Try again
                </button>
                <button type="button" onClick={() => { setDraft(null); setError(null); }}
                  className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12.5px] ml-auto"
                  style={{ background: "transparent", color: colors.neutral500, border: "none", cursor: "pointer" }}>
                  <FiX size={13} /> Discard
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AiWriteAssist;
