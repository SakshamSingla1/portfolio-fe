import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, motion, useReducedMotion } from "framer-motion";
import { FiAlertTriangle, FiCheck, FiChevronDown, FiFileText, FiRefreshCw, FiTarget, FiUploadCloud, FiX } from "react-icons/fi";
import { useColors } from "../../../utils/types";
import { useResumeService, type AtsReport, type AtsStatus } from "../../../services/useResumeService";
import { AiSpark } from "../../atoms/AiSpark/AiSpark";
import Button from "../../atoms/Button/Button";

/* Slide-over that scores a resume for ATS readiness. Opened for a saved resume
   (resumeId) or with no resume to check any PDF without saving it. The score
   itself is computed server-side by a deterministic algorithm, so the same
   file and job description always give the same result. */

interface AtsScorePanelProps {
  open: boolean;
  onClose: () => void;
  /** Score this saved resume; omit to let the user pick a PDF. */
  resumeId?: number | null;
  fileName?: string;
}

const EASE = [0.22, 1, 0.36, 1] as const;

// last result per resume, so reopening the panel shows it instantly
const lastReports = new Map<string, { report: AtsReport; jd: string }>();

const gradeTone = (score: number) =>
  score >= 85 ? { fg: "#059669", bg: "#ecfdf5", ring: "#10b981" }
    : score >= 70 ? { fg: "#2563eb", bg: "#eff6ff", ring: "#3b82f6" }
      : score >= 55 ? { fg: "#b45309", bg: "#fffbeb", ring: "#f59e0b" }
        : { fg: "#b91c1c", bg: "#fef2f2", ring: "#ef4444" };

const statusStyle: Record<AtsStatus, { icon: React.ReactNode; fg: string; bg: string; label: string }> = {
  PASS: { icon: <FiCheck size={12} strokeWidth={3} />, fg: "#047857", bg: "#d1fae5", label: "Passed" },
  WARN: { icon: <FiAlertTriangle size={11} strokeWidth={2.6} />, fg: "#b45309", bg: "#fef3c7", label: "Could improve" },
  FAIL: { icon: <FiX size={12} strokeWidth={3} />, fg: "#b91c1c", bg: "#fee2e2", label: "Needs fixing" },
};

/** Animated ring with a counting number in the middle. */
const ScoreRing: React.FC<{ value: number; size?: number; stroke?: number; color: string; label?: string; sub?: string }> = ({
  value, size = 132, stroke = 11, color, label, sub,
}) => {
  const colors = useColors();
  const reduce = useReducedMotion();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const [shown, setShown] = useState(reduce ? value : 0);
  useEffect(() => {
    if (reduce) { setShown(value); return; }
    const ctl = animate(0, value, { duration: 1.1, ease: EASE, onUpdate: (v) => setShown(Math.round(v)) });
    return () => ctl.stop();
  }, [value, reduce]);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${label ?? "Score"} ${value} out of 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colors.neutral100} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value / 100) }}
          transition={{ duration: reduce ? 0 : 1.1, ease: EASE }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-bold tabular-nums leading-none" style={{ fontSize: size * 0.3, color: colors.neutral900 }}>{shown}</span>
        {sub && <span className="text-[11px] font-medium mt-1" style={{ color: colors.neutral500 }}>{sub}</span>}
      </div>
    </div>
  );
};

const AtsScorePanel: React.FC<AtsScorePanelProps> = ({ open, onClose, resumeId, fileName }) => {
  const colors = useColors();
  const resumeService = useResumeService();
  const cacheKey = resumeId ? `r${resumeId}` : "";
  const cached = cacheKey ? lastReports.get(cacheKey) : undefined;

  const [report, setReport] = useState<AtsReport | null>(cached?.report ?? null);
  const [jd, setJd] = useState(cached?.jd ?? "");
  const [jdOpen, setJdOpen] = useState(Boolean(cached?.jd));
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // reset when switching resume
  useEffect(() => {
    if (!open) return;
    const c = cacheKey ? lastReports.get(cacheKey) : undefined;
    setReport(c?.report ?? null);
    setJd(c?.jd ?? "");
    setJdOpen(Boolean(c?.jd));
    setFile(null);
    setError(null);
    setExpanded(null);
  }, [open, cacheKey]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const canRun = Boolean(resumeId || file) && !loading;

  const run = async () => {
    if (!canRun) return;
    setLoading(true);
    setError(null);
    const res = resumeId ? await resumeService.atsScore(resumeId, jd) : await resumeService.atsScoreUpload(file as File, jd);
    setLoading(false);
    const data: AtsReport | undefined = res?.status === 200 ? res.data?.data : undefined;
    if (!data) {
      setError(res?.data?.message || (res ? "Couldn't score this resume. Please try again." : "Couldn't reach the server. Check your connection."));
      return;
    }
    setReport(data);
    if (cacheKey) lastReports.set(cacheKey, { report: data, jd });
    // open the weakest category by default
    const weakest = [...data.categories].sort((a, b) => a.percent - b.percent)[0];
    setExpanded(weakest && weakest.percent < 100 ? weakest.key : null);
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const askCopilot = () => {
    if (!report) return;
    const fixes = report.topFixes.slice(0, 3).map((f) => `- ${f.label}: ${f.tip}`).join("\n");
    const missing = report.jobMatched && report.keywords.missing.length
      ? `\nKeywords the job asks for that my resume lacks: ${report.keywords.missing.slice(0, 8).join(", ")}.`
      : "";
    const message = `My resume scored ${report.score}/100 on the ATS check (${report.grade}). Help me fix the top issues using what's in my portfolio:\n${fixes}${missing}\nSuggest rewritten bullet points I could use. Don't invent anything I haven't done.`;
    window.dispatchEvent(new CustomEvent("open-ai-copilot", { detail: message }));
    onClose();
  };

  const tone = report ? gradeTone(report.score) : null;
  const title = fileName || file?.name || "Check a resume PDF";

  const jdBox = (
    <div className="rounded-2xl border" style={{ borderColor: colors.neutral200, background: colors.neutral0 }}>
      <button
        type="button"
        onClick={() => setJdOpen((o) => !o)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left"
        aria-expanded={jdOpen}
      >
        <span className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: colors.primary50, color: colors.primary600 }}>
          <FiTarget size={15} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-sm font-semibold" style={{ color: colors.neutral900 }}>Match against a job</span>
          <span className="block text-xs" style={{ color: colors.neutral500 }}>
            {jd.trim() ? `${jd.trim().split(/\s+/).length} words pasted` : "Optional: paste a job description to see missing keywords"}
          </span>
        </span>
        <FiChevronDown className={`transition-transform ${jdOpen ? "rotate-180" : ""}`} style={{ color: colors.neutral500 }} />
      </button>
      <AnimatePresence initial={false}>
        {jdOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
            <div className="px-4 pb-4">
              <textarea
                value={jd}
                onChange={(e) => setJd(e.target.value.slice(0, 20000))}
                rows={6}
                placeholder="Paste the full job description: responsibilities and requirements."
                className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:ring-2 resize-y"
                style={{ borderColor: colors.neutral200, background: colors.neutral50, color: colors.neutral900 }}
              />
              <div className="flex justify-between mt-1.5 text-[11px]" style={{ color: colors.neutral400 }}>
                <span>Used only for this check. It isn't saved.</span>
                <span className="tabular-nums">{jd.length.toLocaleString()}/20,000</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  // Portal to <body>: the page sits inside an animated (transformed) container, which would
  // otherwise trap this fixed panel under the app's header and sidebar.
  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[1700]"
            style={{ background: "rgba(15,23,42,0.35)", backdropFilter: "blur(2px)" }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="ATS score"
            className="fixed z-[1701] top-0 right-0 h-full w-full sm:w-[540px] flex flex-col shadow-2xl"
            style={{ background: colors.neutral50 }}
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 340, damping: 36 }}
          >
            {/* header */}
            <div className="flex items-center gap-3 px-5 py-4 border-b" style={{ borderColor: colors.neutral200, background: colors.neutral0 }}>
              <span className="w-10 h-10 rounded-2xl flex items-center justify-center text-white" style={{ background: `linear-gradient(135deg, ${colors.primary500}, ${colors.primary700})` }}>
                <FiTarget size={18} />
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[15px] font-bold" style={{ color: colors.neutral900 }}>ATS score</div>
                <div className="text-xs truncate" style={{ color: colors.neutral500 }} title={title}>{title}</div>
              </div>
              <button onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-black/5" style={{ color: colors.neutral600 }}>
                <FiX size={18} />
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
              {!report && (
                <>
                  <div className="rounded-2xl p-5 border" style={{ borderColor: colors.neutral200, background: colors.neutral0 }}>
                    <div className="text-sm font-semibold" style={{ color: colors.neutral900 }}>How applicant tracking systems see your resume</div>
                    <p className="text-[13px] mt-1.5 leading-relaxed" style={{ color: colors.neutral600 }}>
                      We read the PDF the way an ATS does and score 20+ checks: whether the text can be parsed, contact
                      details, standard sections, action verbs and measurable results, and the keywords recruiters filter on.
                    </p>
                    {!resumeId && (
                      <button
                        type="button"
                        onClick={() => fileInput.current?.click()}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          const f = e.dataTransfer.files?.[0];
                          if (f) setFile(f);
                        }}
                        className="mt-4 w-full rounded-2xl border-2 border-dashed px-4 py-6 flex flex-col items-center gap-2 transition-colors hover:bg-black/[0.02]"
                        style={{ borderColor: file ? colors.primary400 : colors.neutral300 }}
                      >
                        {file ? <FiFileText size={22} style={{ color: colors.primary600 }} /> : <FiUploadCloud size={22} style={{ color: colors.neutral500 }} />}
                        <span className="text-sm font-semibold" style={{ color: colors.neutral800 }}>{file ? file.name : "Choose a PDF or drop it here"}</span>
                        <span className="text-xs" style={{ color: colors.neutral500 }}>{file ? `${(file.size / 1024).toFixed(0)} KB · click to change` : "PDF up to 10 MB. It isn't saved."}</span>
                        <input
                          ref={fileInput}
                          type="file"
                          accept="application/pdf,.pdf"
                          hidden
                          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                        />
                      </button>
                    )}
                  </div>
                  {jdBox}
                </>
              )}

              {loading && (
                <div className="rounded-2xl p-6 border flex items-center gap-4" style={{ borderColor: colors.neutral200, background: colors.neutral0 }}>
                  <motion.span className="w-10 h-10 rounded-full border-[3px] border-t-transparent" style={{ borderColor: colors.primary200, borderTopColor: "transparent" }}
                    animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.9, ease: "linear" }} />
                  <div>
                    <div className="text-sm font-semibold ai-shimmer-text" style={{ color: colors.neutral900 }}>Reading your resume…</div>
                    <div className="text-xs" style={{ color: colors.neutral500 }}>Parsing the PDF and running the checks</div>
                  </div>
                </div>
              )}

              {error && (
                <div role="alert" className="rounded-2xl px-4 py-3 text-sm flex gap-2.5 items-start" style={{ background: "#fef2f2", color: "#991b1b", border: "1px solid #fecaca" }}>
                  <FiAlertTriangle className="mt-0.5 shrink-0" /> {error}
                </div>
              )}

              {report && tone && !loading && (
                <motion.div className="space-y-4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
                  {/* hero */}
                  <div className="rounded-3xl p-5 border" style={{ borderColor: colors.neutral200, background: colors.neutral0 }}>
                    <div className="flex items-center gap-5">
                      <ScoreRing value={report.score} color={tone.ring} sub="out of 100" />
                      <div className="flex-1 min-w-0">
                        <span className="inline-block text-xs font-bold px-2.5 py-1 rounded-full" style={{ color: tone.fg, background: tone.bg }}>{report.grade}</span>
                        <p className="text-[13.5px] mt-2 leading-relaxed" style={{ color: colors.neutral700 }}>{report.verdict}</p>
                      </div>
                    </div>
                    {report.jobMatched && (
                      <div className="mt-4 pt-4 border-t flex items-center gap-4" style={{ borderColor: colors.neutral100 }}>
                        <ScoreRing value={report.keywords.matchPercent} size={64} stroke={7} color={gradeTone(report.keywords.matchPercent + 10).ring} label="Job keyword match" />
                        <div className="text-[13px]" style={{ color: colors.neutral600 }}>
                          <div className="font-semibold" style={{ color: colors.neutral900 }}>Job keyword match</div>
                          {report.keywords.matched.length} of {report.keywords.matched.length + report.keywords.missing.length} keywords from the job description
                        </div>
                      </div>
                    )}
                    <div className="mt-4 grid grid-cols-4 gap-2">
                      {[
                        { k: "Pages", v: report.stats.pages },
                        { k: "Words", v: report.stats.words },
                        { k: "With numbers", v: `${report.stats.quantifiedBullets}/${report.stats.bullets || "–"}` },
                        { k: "Skills", v: report.stats.skillsFound },
                      ].map((s) => (
                        <div key={s.k} className="rounded-xl px-2.5 py-2 text-center" style={{ background: colors.neutral50 }}>
                          <div className="text-[15px] font-bold tabular-nums" style={{ color: colors.neutral900 }}>{s.v}</div>
                          <div className="text-[10.5px]" style={{ color: colors.neutral500 }}>{s.k}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* top fixes */}
                  {report.topFixes.length > 0 && (
                    <div className="rounded-3xl p-5 border" style={{ borderColor: colors.neutral200, background: colors.neutral0 }}>
                      <div className="text-sm font-bold mb-3" style={{ color: colors.neutral900 }}>Fix these first</div>
                      <ol className="space-y-3">
                        {report.topFixes.map((f, i) => (
                          <motion.li key={f.label} className="flex gap-3" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.06 }}>
                            <span className="w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0" style={{ background: colors.primary50, color: colors.primary700 }}>{i + 1}</span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-[13.5px] font-semibold" style={{ color: colors.neutral900 }}>{f.label}</span>
                                <span className="text-[10.5px] font-bold px-1.5 py-0.5 rounded-md tabular-nums" style={{ background: "#ecfdf5", color: "#047857" }}>+{f.pointsAvailable} pts</span>
                              </div>
                              <p className="text-[13px] mt-0.5 leading-relaxed" style={{ color: colors.neutral600 }}>{f.tip}</p>
                            </div>
                          </motion.li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {/* keywords */}
                  <div className="rounded-3xl p-5 border" style={{ borderColor: colors.neutral200, background: colors.neutral0 }}>
                    {report.jobMatched ? (
                      <>
                        <div className="text-sm font-bold" style={{ color: colors.neutral900 }}>Keywords from the job</div>
                        {report.keywords.missing.length > 0 && (
                          <>
                            <div className="text-xs font-semibold mt-3 mb-2" style={{ color: "#b45309" }}>Missing ({report.keywords.missing.length}). Add the ones you genuinely have.</div>
                            <div className="flex flex-wrap gap-1.5">
                              {report.keywords.missing.map((k) => (
                                <span key={k} className="text-xs font-medium px-2.5 py-1 rounded-full border border-dashed" style={{ borderColor: "#f59e0b", color: "#92400e", background: "#fffbeb" }}>{k}</span>
                              ))}
                            </div>
                          </>
                        )}
                        {report.keywords.matched.length > 0 && (
                          <>
                            <div className="text-xs font-semibold mt-4 mb-2" style={{ color: "#047857" }}>Already on your resume ({report.keywords.matched.length})</div>
                            <div className="flex flex-wrap gap-1.5">
                              {report.keywords.matched.map((k) => (
                                <span key={k} className="text-xs font-medium px-2.5 py-1 rounded-full inline-flex items-center gap-1" style={{ color: "#065f46", background: "#d1fae5" }}><FiCheck size={11} />{k}</span>
                              ))}
                            </div>
                          </>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="text-sm font-bold" style={{ color: colors.neutral900 }}>Skills an ATS will recognise ({report.keywords.skillsFound.length})</div>
                        <div className="flex flex-wrap gap-1.5 mt-3">
                          {report.keywords.skillsFound.length === 0 && <span className="text-xs" style={{ color: colors.neutral500 }}>None recognised yet.</span>}
                          {report.keywords.skillsFound.map((k) => (
                            <span key={k} className="text-xs font-medium px-2.5 py-1 rounded-full" style={{ color: colors.primary700, background: colors.primary50 }}>{k}</span>
                          ))}
                        </div>
                        <button type="button" onClick={() => { setReport(null); setJdOpen(true); }} className="mt-3 text-xs font-semibold hover:underline" style={{ color: colors.primary600 }}>
                          Match against a job description →
                        </button>
                      </>
                    )}
                  </div>

                  {/* categories */}
                  <div className="space-y-2.5">
                    {report.categories.map((cat, ci) => {
                      const isOpen = expanded === cat.key;
                      const t = gradeTone(cat.percent);
                      return (
                        <div key={cat.key} className="rounded-2xl border overflow-hidden" style={{ borderColor: colors.neutral200, background: colors.neutral0 }}>
                          <button type="button" className="w-full px-4 py-3.5 flex items-center gap-3 text-left" onClick={() => setExpanded(isOpen ? null : cat.key)} aria-expanded={isOpen}>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[13.5px] font-semibold" style={{ color: colors.neutral900 }}>{cat.label}</span>
                                <span className="text-xs font-bold tabular-nums" style={{ color: t.fg }}>{cat.score}/{cat.maxScore}</span>
                              </div>
                              <div className="mt-2 h-1.5 rounded-full overflow-hidden" style={{ background: colors.neutral100 }}>
                                <motion.div className="h-full rounded-full" style={{ background: t.ring }} initial={{ width: 0 }} animate={{ width: `${cat.percent}%` }} transition={{ duration: 0.8, delay: 0.1 + ci * 0.06, ease: EASE }} />
                              </div>
                            </div>
                            <FiChevronDown className={`shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} style={{ color: colors.neutral400 }} />
                          </button>
                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.ul initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                                {cat.checks.map((ch) => {
                                  const s = statusStyle[ch.status];
                                  return (
                                    <li key={ch.key} className="px-4 py-3 border-t flex gap-3" style={{ borderColor: colors.neutral100 }}>
                                      <span className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5" style={{ background: s.bg, color: s.fg }} title={s.label}>{s.icon}</span>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-[13px] font-semibold" style={{ color: colors.neutral900 }}>{ch.label}</span>
                                          <span className="text-[11px] tabular-nums" style={{ color: colors.neutral400 }}>{ch.points}/{ch.maxPoints}</span>
                                        </div>
                                        <p className="text-[12.5px] mt-0.5" style={{ color: colors.neutral600 }}>{ch.detail}</p>
                                        {ch.tip && ch.status !== "PASS" && (
                                          <p className="text-[12.5px] mt-1.5 px-2.5 py-1.5 rounded-lg" style={{ background: colors.neutral50, color: colors.neutral700 }}>{ch.tip}</p>
                                        )}
                                      </div>
                                    </li>
                                  );
                                })}
                              </motion.ul>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-center pb-1" style={{ color: colors.neutral400 }}>
                    Scored {new Date(report.analyzedAt).toLocaleString()} · same file, same score. Each ATS weighs things a little differently.
                  </p>
                </motion.div>
              )}
            </div>

            {/* footer */}
            <div className="px-5 py-4 border-t flex gap-2.5" style={{ borderColor: colors.neutral200, background: colors.neutral0 }}>
              {report && !loading ? (
                <>
                  <Button variant="tertiaryContained" label={<span className="inline-flex items-center gap-1.5"><FiRefreshCw size={14} /> Re-check</span>} onClick={() => { setReport(null); }} />
                  <div className="flex-1" />
                  <Button variant="primaryContained" label={<span className="inline-flex items-center gap-2"><AiSpark size={14} from="#fff" to="#e0e7ff" /> Fix with Copilot</span>} onClick={askCopilot} />
                </>
              ) : (
                <Button variant="primaryContained" fullWidth disabled={!canRun} onClick={run}
                  label={loading ? "Scoring…" : resumeId || file ? "Check ATS score" : "Choose a PDF first"} />
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default AtsScorePanel;
