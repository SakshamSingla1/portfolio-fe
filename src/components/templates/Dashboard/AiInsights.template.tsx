import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { FiArrowRight, FiCheckCircle, FiMessageSquare, FiRefreshCw, FiAlertCircle } from "react-icons/fi";
import { useColors } from "../../../utils/types";
import { useAi } from "../../../hooks/useAi";
import { useAiService, aiErrorMessage, type AiInsights } from "../../../services/useAiService";
import { HTTP_STATUS } from "../../../utils/types";
import AiSpark from "../../atoms/AiSpark/AiSpark";
import { Card, SkeletonBlock } from "./shared/DashboardUI";

const timeAgo = (iso: string) => {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  return `${Math.round(mins / 60)} h ago`;
};

/**
 * Dashboard "AI briefing": a plain-language read of the user's analytics plus
 * ranked, specific improvements, each with a jump to the page where it's done
 * and a hand-off to the copilot. Generated on the server (cached an hour) from
 * the user's real portfolio + traffic. Shows a slim notice when AI is off.
 */
const AiInsightsTemplate: React.FC = () => {
  const colors = useColors();
  const navigate = useNavigate();
  const { enabled, status, openCopilot } = useAi();
  const ai = useAiService();
  const [data, setData] = useState<AiInsights | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (refresh: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const res = await ai.insights(refresh);
      if (res?.status === HTTP_STATUS.OK) setData(res.data.data);
      else setError(aiErrorMessage(res));
    } catch {
      setError(aiErrorMessage(null));
    } finally {
      setLoading(false);
    }
  }, [ai]);

  useEffect(() => {
    if (enabled) load(false);
  }, [enabled, load]);

  if (status === null) return null;

  if (!enabled) {
    return (
      <Card>
        <div className="flex items-center gap-3">
          <AiSpark size={20} />
          <div className="min-w-0">
            <div className="text-[13px] font-bold" style={{ color: colors.neutral800 }}>AI briefing is off</div>
            <div className="text-[12px]" style={{ color: colors.neutral500 }}>
              Add a Gemini API key (GEMINI_API_KEY) on the server to get an AI read of your analytics and tailored suggestions here.
            </div>
          </div>
        </div>
      </Card>
    );
  }

  const impactStyle = (impact: string) =>
    impact === "HIGH"
      ? { bg: `${colors.primary500}18`, fg: colors.primary700 }
      : impact === "MEDIUM"
        ? { bg: `${colors.warning500}1f`, fg: colors.warning700 }
        : { bg: colors.neutral100, fg: colors.neutral600 };

  return (
    <div
      className="rounded-2xl p-[1.5px]"
      style={{ background: `linear-gradient(120deg, ${colors.primary400}, ${colors.secondary500 ?? colors.primary700} 45%, ${colors.neutral300} 80%)` }}
    >
      <div className="relative rounded-[15px] overflow-hidden" style={{ background: colors.neutral0 }}>
        <div aria-hidden className="absolute inset-0 pointer-events-none"
          style={{ background: `radial-gradient(600px 200px at 0% 0%, ${colors.primary500}12, transparent 70%)` }} />
        <div className="relative p-5 sm:p-6">
          <div className="flex items-center gap-2.5 mb-4">
            <AiSpark size={18} thinking={loading} />
            <span className="text-[10px] font-black uppercase tracking-[0.12em]" style={{ color: colors.primary700 }}>AI briefing</span>
            {data && !loading && (
              <span className="text-[11px]" style={{ color: colors.neutral400 }}>· updated {timeAgo(data.generatedAt)}</span>
            )}
            <button
              onClick={() => load(true)}
              disabled={loading}
              title="Regenerate (uses 1 AI request)"
              className="ml-auto flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11.5px] font-semibold"
              style={{ background: "transparent", border: `1px solid ${colors.neutral300}`, color: colors.neutral600, cursor: loading ? "wait" : "pointer" }}
            >
              <FiRefreshCw size={12} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
          </div>

          <AnimatePresence mode="wait">
            {loading && !data ? (
              <motion.div key="loading" exit={{ opacity: 0 }} className="grid gap-5 lg:grid-cols-12">
                <div className="lg:col-span-5 space-y-3">
                  <div className="ai-shimmer-text text-[15px] font-bold">Reading your portfolio and traffic…</div>
                  <SkeletonBlock height={14} />
                  <SkeletonBlock height={14} className="!w-4/5" />
                  <SkeletonBlock height={14} className="!w-3/5" />
                </div>
                <div className="lg:col-span-7 space-y-2.5">
                  {[0, 1, 2].map((i) => <SkeletonBlock key={i} height={58} />)}
                </div>
              </motion.div>
            ) : error && !data ? (
              <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 text-[13px]" style={{ color: colors.error600 }}>
                <FiAlertCircle /> {error}
                <button onClick={() => load(false)} className="ml-2 underline" style={{ background: "none", border: "none", color: colors.primary600, cursor: "pointer" }}>Try again</button>
              </motion.div>
            ) : data ? (
              <motion.div key="data" initial={{ opacity: 0, y: 6 }} animate={{ opacity: loading ? 0.6 : 1, y: 0 }} className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="m-0 font-black tracking-tight leading-snug" style={{ fontSize: 20, color: colors.neutral900, letterSpacing: "-0.02em" }}>
                    {data.headline}
                  </h2>
                  <p className="mt-2.5 mb-0 text-[13.5px] leading-relaxed" style={{ color: colors.neutral600 }}>{data.summary}</p>
                  {data.wins.length > 0 && (
                    <ul className="mt-4 space-y-2 p-0 list-none">
                      {data.wins.map((w, i) => (
                        <motion.li key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.07 }}
                          className="flex items-start gap-2 text-[12.5px]" style={{ color: colors.neutral700 }}>
                          <FiCheckCircle className="mt-0.5 shrink-0" color={colors.success500} /> {w}
                        </motion.li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="lg:col-span-7 space-y-2.5">
                  {data.suggestions.map((s, i) => {
                    const st = impactStyle(s.impact);
                    return (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.08 + i * 0.07, duration: 0.35 }}
                        className="group rounded-xl px-4 py-3 flex items-start gap-3"
                        style={{ background: colors.neutral50, border: `1px solid ${colors.neutral200}` }}
                      >
                        <span className="mt-0.5 shrink-0 rounded-md px-1.5 py-0.5 text-[9.5px] font-black tracking-[0.06em]" style={{ background: st.bg, color: st.fg }}>
                          {s.impact}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13.5px] font-bold" style={{ color: colors.neutral900 }}>{s.title}</div>
                          <div className="text-[12.5px] mt-0.5 leading-snug" style={{ color: colors.neutral500 }}>{s.detail}</div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            title="Ask the copilot to help"
                            onClick={() => openCopilot(`Help me with this: ${s.title}. ${s.detail}`)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center"
                            style={{ background: colors.neutral0, border: `1px solid ${colors.neutral200}`, color: colors.primary600, cursor: "pointer" }}
                          >
                            <FiMessageSquare size={14} />
                          </button>
                          {s.route && (
                            <button
                              title="Go there"
                              onClick={() => navigate(s.route!)}
                              className="w-8 h-8 rounded-lg flex items-center justify-center"
                              style={{ background: colors.primary600, border: "none", color: "#fff", cursor: "pointer" }}
                            >
                              <FiArrowRight size={14} />
                            </button>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default AiInsightsTemplate;
