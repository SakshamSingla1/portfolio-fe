import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { FiCheck, FiLayout, FiShield, FiTrendingUp } from "react-icons/fi";
import { AiSpark } from "../../atoms/AiSpark/AiSpark";
import BrandLogo from "../../atoms/BrandLogo/BrandLogo";
import { BRAND, BRAND_MARK_PATH } from "../../../utils/brand";

/* Left-hand showcase on the auth screens (desktop only): the brand, one clear
   promise, and a small animated mosaic of what's inside the portal. Purely
   illustrative — nothing here reads real data. */

const EASE = [0.22, 1, 0.36, 1] as const;

const Tile: React.FC<{ className?: string; delay: number; children: React.ReactNode; float?: boolean }> = ({ className = "", delay, children, float }) => (
  <motion.div
    className={`auth-tile relative rounded-[20px] p-4 overflow-hidden ${className}`}
    initial={{ opacity: 0, y: 22, scale: 0.97 }}
    animate={float ? { opacity: 1, y: [0, -6, 0], scale: 1 } : { opacity: 1, y: 0, scale: 1 }}
    transition={
      float
        ? { opacity: { duration: 0.6, delay }, scale: { duration: 0.6, delay, ease: EASE }, y: { duration: 6, delay: delay + 0.6, repeat: Infinity, ease: "easeInOut" } }
        : { duration: 0.6, delay, ease: EASE }
    }
    whileHover={{ y: -4, transition: { duration: 0.25 } }}
  >
    {children}
  </motion.div>
);

const Bar: React.FC<{ w: string; o?: number; h?: number }> = ({ w, o = 0.14, h = 7 }) => (
  <div className="rounded-full" style={{ width: w, height: h, background: `rgba(255,255,255,${o})` }} />
);

const TEMPLATE_SWATCHES = [
  ["#0f172a", "#38bdf8"], ["#fafaf9", "#18181b"], ["#1e1b4b", "#a78bfa"],
  ["#052e16", "#4ade80"], ["#fff7ed", "#ea580c"], ["#0a0a0a", "#fafafa"],
  ["#172554", "#60a5fa"], ["#fdf2f8", "#db2777"], ["#111827", "#fbbf24"],
];

const SUGGESTIONS = [
  "Your About section skips your strongest result. Want a sharper version?",
  "Two projects have no outcome. Add the numbers that prove the impact?",
  "Your SEO description is empty. I drafted one in 150 characters.",
];

/** Types each example suggestion out, holds it, then moves to the next. */
const useTypewriter = (lines: string[]) => {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [n, setN] = useState(reduce ? lines[0].length : 0);
  useEffect(() => {
    if (reduce) return;
    const full = lines[i].length;
    const t = n < full
      ? setTimeout(() => setN(n + 1), 22)
      : setTimeout(() => { setI((i + 1) % lines.length); setN(0); }, 3200);
    return () => clearTimeout(t);
  }, [n, i, lines, reduce]);
  return { text: lines[i].slice(0, n), typing: n < lines[i].length, key: i };
};

const OnboardingSection: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const tw = useTypewriter(SUGGESTIONS);

  // pointer spotlight: CSS variables, no re-renders
  const onMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--sx", `${e.clientX - r.left}px`);
    el.style.setProperty("--sy", `${e.clientY - r.top}px`);
  };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      className="auth-showcase relative h-full w-full overflow-hidden rounded-[28px] flex flex-col p-10 xl:p-12 text-white"
      style={{
        background: `radial-gradient(110% 80% at 0% 0%, ${BRAND.violet}38 0%, transparent 55%),
                     radial-gradient(90% 70% at 100% 100%, ${BRAND.cyan}24 0%, transparent 60%),
                     linear-gradient(160deg, #0a1022 0%, #060912 100%)`,
        border: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      {/* dotted grid, faded at the edges */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(rgba(255,255,255,0.085) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
          maskImage: "radial-gradient(ellipse 70% 60% at 50% 45%, black 30%, transparent 80%)",
          WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 50% 45%, black 30%, transparent 80%)",
        }}
      />
      {/* oversized outline of the mark as a watermark */}
      <motion.svg
        viewBox="0 0 100 100"
        className="absolute -right-[20%] -top-[18%] w-[62%] pointer-events-none"
        aria-hidden
        initial={{ opacity: 0, rotate: -6 }}
        animate={{ opacity: 1, rotate: 0 }}
        transition={{ duration: 1.6, ease: EASE }}
      >
        <defs>
          <linearGradient id="auth-wm" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={BRAND.violetSoft} stopOpacity="0.16" />
            <stop offset="1" stopColor={BRAND.cyan} stopOpacity="0.05" />
          </linearGradient>
        </defs>
        <motion.path
          d={BRAND_MARK_PATH}
          fill="none"
          stroke="url(#auth-wm)"
          strokeWidth="0.3"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 2.4, ease: "easeInOut", delay: 0.2 }}
        />
      </motion.svg>
      <div className="auth-spotlight absolute inset-0 pointer-events-none" />

      <div className="relative flex items-center justify-between">
        <BrandLogo size={34} />
        <span
          className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold px-3 py-1.5 rounded-full"
          style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.82)" }}
        >
          <AiSpark size={12} from={BRAND.violetSoft} to={BRAND.cyan} /> AI copilot built in
        </span>
      </div>

      <motion.div
        className="relative mt-auto pt-10"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
      >
        <h1 className="text-[44px] xl:text-[54px] leading-[1.03] font-bold tracking-[-0.035em]">
          Your portfolio,
          <span className="block auth-gradient-text">run with AI.</span>
        </h1>
        <p className="mt-4 max-w-[440px] text-[15.5px] leading-relaxed" style={{ color: "rgba(255,255,255,0.6)" }}>
          Manage your experience, projects and writing in one place. The copilot suggests improvements, and
          nothing changes until you approve it.
        </p>
      </motion.div>

      {/* product mosaic */}
      <div className="relative mt-9 grid grid-cols-6 gap-3">
        <Tile className="col-span-4" delay={0.15}>
          <div className="flex items-center gap-1.5 mb-3.5">
            {["#f87171", "#fbbf24", "#4ade80"].map((c) => (
              <span key={c} className="w-2 h-2 rounded-full" style={{ background: c, opacity: 0.8 }} />
            ))}
            <span className="ml-2 flex-1 h-5 rounded-md text-[10px] flex items-center gap-1.5 px-2" style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.45)" }}>
              <span className="w-1.5 h-1.5 rounded-full auth-live-dot" style={{ background: "#4ade80" }} /> Live preview
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full shrink-0" style={{ background: BRAND.gradient }} />
            <div className="space-y-1.5 flex-1">
              <Bar w="58%" o={0.32} h={8} />
              <Bar w="40%" />
            </div>
          </div>
          <div className="mt-3.5 grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-11 rounded-lg p-2 space-y-1.5" style={{ background: "rgba(255,255,255,0.045)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <Bar w="70%" o={0.16} h={5} />
                <Bar w="45%" o={0.1} h={5} />
              </div>
            ))}
          </div>
        </Tile>

        <Tile className="col-span-2 flex flex-col" delay={0.25}>
          <div className="flex items-center justify-between text-[11px] font-medium" style={{ color: "rgba(255,255,255,0.5)" }}>
            <span className="inline-flex items-center gap-1.5"><FiTrendingUp size={12} /> Visitors</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-md" style={{ background: "rgba(255,255,255,0.06)" }}>7d</span>
          </div>
          <svg viewBox="0 0 120 52" className="mt-auto w-full" aria-hidden>
            <defs>
              <linearGradient id="auth-spark-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={BRAND.cyan} stopOpacity="0.32" />
                <stop offset="100%" stopColor={BRAND.cyan} stopOpacity="0" />
              </linearGradient>
              <linearGradient id="auth-spark-line" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor={BRAND.violetSoft} />
                <stop offset="1" stopColor={BRAND.cyan} />
              </linearGradient>
            </defs>
            <motion.path
              d="M2 44 L18 38 L32 40 L46 30 L60 33 L74 22 L88 25 L102 12 L118 8 L118 52 L2 52 Z"
              fill="url(#auth-spark-fill)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 1.2 }}
            />
            <motion.path
              d="M2 44 L18 38 L32 40 L46 30 L60 33 L74 22 L88 25 L102 12 L118 8"
              fill="none"
              stroke="url(#auth-spark-line)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.4, delay: 0.5, ease: "easeInOut" }}
            />
            <motion.circle
              cx="118" cy="8" r="3" fill={BRAND.cyan}
              initial={{ scale: 0 }} animate={{ scale: [0, 1.3, 1] }} transition={{ delay: 1.8, duration: 0.5 }}
            />
          </svg>
        </Tile>

        <Tile className="col-span-3" delay={0.35} float>
          <div className="flex items-center gap-2 text-[11.5px] font-semibold" style={{ color: "rgba(255,255,255,0.88)" }}>
            <AiSpark size={14} thinking={tw.typing} from={BRAND.violetSoft} to={BRAND.cyan} /> Copilot
          </div>
          <p className="mt-2 text-[12.5px] leading-snug min-h-[3.1em]" style={{ color: "rgba(255,255,255,0.7)" }}>
            {tw.text}
            {tw.typing && <span className="inline-block w-[2px] h-[1em] -mb-[2px] ml-[1px] auth-caret" style={{ background: BRAND.cyanSoft }} />}
          </p>
          <motion.div
            key={tw.key}
            className="mt-3 flex gap-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: tw.typing ? 0.35 : 1 }}
            transition={{ duration: 0.3 }}
          >
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-md inline-flex items-center gap-1 text-white" style={{ background: BRAND.gradient }}>
              <FiCheck size={11} /> Apply
            </span>
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-md" style={{ background: "rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.6)" }}>
              Dismiss
            </span>
          </motion.div>
        </Tile>

        <Tile className="col-span-3" delay={0.45}>
          <div className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: "rgba(255,255,255,0.5)" }}>
            <FiLayout size={12} /> Templates
          </div>
          <div className="mt-2.5 grid grid-cols-9 gap-1.5">
            {TEMPLATE_SWATCHES.map(([bg, accent], i) => (
              <motion.div
                key={i}
                className="aspect-[3/4] rounded-[5px] relative overflow-hidden"
                style={{ background: bg, border: "1px solid rgba(255,255,255,0.1)" }}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 + i * 0.05, duration: 0.35 }}
                whileHover={{ y: -3, scale: 1.12 }}
              >
                <span className="absolute left-[18%] top-[22%] w-[45%] h-[9%] rounded-full" style={{ background: accent }} />
                <span className="absolute left-[18%] top-[42%] w-[64%] h-[6%] rounded-full" style={{ background: accent, opacity: 0.35 }} />
              </motion.div>
            ))}
          </div>
          <p className="mt-2.5 text-[11.5px]" style={{ color: "rgba(255,255,255,0.55)" }}>
            Switch designs in one click
          </p>
        </Tile>
      </div>

      <div className="relative mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[12.5px]" style={{ color: "rgba(255,255,255,0.55)" }}>
        {[
          { icon: <AiSpark size={12} from={BRAND.violetSoft} to={BRAND.cyan} />, label: "Suggestions you approve" },
          { icon: <FiShield size={12} />, label: "Two-factor sign-in" },
          { icon: <FiTrendingUp size={12} />, label: "Live analytics" },
        ].map((it) => (
          <span key={it.label} className="inline-flex items-center gap-2">
            {it.icon}
            {it.label}
          </span>
        ))}
      </div>
    </div>
  );
};

export default OnboardingSection;
