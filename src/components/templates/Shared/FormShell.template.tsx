import React from "react";
import { motion } from "framer-motion";
import { FiArrowLeft, FiPlus, FiEdit2, FiEye, FiCornerDownLeft } from "react-icons/fi";
import { useColors } from "../../../utils/types";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { STAGGER, TILE, HOVER_LIFT, TOPLINE_DRAW, EASE_OUT } from "../../../utils/motion";
import { TileDecor } from "../Dashboard/shared/DashboardUI";

interface FormShellProps {
  title: string;
  subtitle?: string;
  accentColor?: string;
  breadcrumb?: string;
  onBack?: () => void;
  onSubmit?: () => void;
  children: React.ReactNode;
}

const FormShell: React.FC<FormShellProps> = ({
  title,
  subtitle,
  accentColor,
  breadcrumb,
  onBack,
  onSubmit,
  children,
}) => {
  const colors = useColors();
  const isMobile = useIsMobile();

  const cardShadow = "0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.03)";

  const accent = accentColor ?? colors.primary600;

  // Lets Enter submit the form from any field, without a native <form> (no
  // button here is type="submit"). Defers to any inner handler that already
  // consumed Enter itself (radio pills, MUI Autocomplete option selection)
  // by checking defaultPrevented, since those fire first during bubbling.
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!onSubmit) return;
    if (e.key !== "Enter" || e.shiftKey || e.defaultPrevented) return;
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === "TEXTAREA" || tag === "BUTTON" || tag === "A") return;
    e.preventDefault();
    onSubmit();
  };

  // Every Add/Edit/View page reuses this shell, and their titles already say
  // which mode they're in ("Add New …", "Edit …", "… Details"), so the mode
  // tile can be derived here instead of threading a new prop through ~60 pages.
  const lowerTitle = title.toLowerCase();
  const mode: "add" | "edit" | "view" | null =
    /^(add|new|create)\b/.test(lowerTitle)
      ? "add"
      : /^(edit|update)\b/.test(lowerTitle)
        ? "edit"
        : /^view\b/.test(lowerTitle) || /\bdetails$/.test(lowerTitle)
          ? "view"
          : null; // e.g. "Landing Page Management": no mode tile, full-width header
  const MODE_META = {
    add: { label: "Creating", Icon: FiPlus, hint: "Fill in the details below, then save." },
    edit: { label: "Editing", Icon: FiEdit2, hint: "Changes apply once you save." },
    view: { label: "Viewing", Icon: FiEye, hint: "Read-only. Use Edit from the list to change it." },
  } as const;
  // Hidden on phones, where it would only push the form further down.
  const modeMeta = mode && !isMobile ? MODE_META[mode] : null;

  const tileStyle: React.CSSProperties = {
    background: colors.neutral0,
    border: `1.5px solid ${colors.neutral300}`,
    boxShadow: cardShadow,
  };

  /* ─── Bento layout (lg+: 12-column grid) ───────────────────────────────
   *  ┌──────── Header (8) ────────┐┌── Mode (4) ──┐
   *  ├──────────────── Form (12) ─────────────────┤ */
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      style={{ padding: isMobile ? "8px 4px 16px" : "16px 16px 24px" }}
    >
      <motion.div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-4" variants={STAGGER} initial="hidden" animate="visible">
        {/* ── Header tile ─────────────────────────── */}
        <motion.div variants={TILE} className={`${modeMeta ? "lg:col-span-8" : "lg:col-span-12"} rounded-2xl overflow-hidden relative`} style={tileStyle}>
          <TileDecor accent={accent} />
          <motion.div
            {...TOPLINE_DRAW}
            style={{ ...TOPLINE_DRAW.style, height: 3, background: `linear-gradient(90deg, ${accent} 0%, ${accent}28 100%)`, position: "relative", zIndex: 1 }}
          />

          <div className={`relative z-[1] ${isMobile ? "px-3 py-3" : "px-6 py-5"}`}>
            {(breadcrumb || onBack) && (
              <button
                onClick={onBack}
                className="flex items-center gap-1.5 mb-3 rounded-full hover:opacity-70 transition-opacity duration-150"
                style={{
                  background: colors.neutral100,
                  border: `1px solid ${colors.neutral200}`,
                  cursor: onBack ? "pointer" : "default",
                  padding: "4px 10px 4px 8px",
                }}
              >
                {onBack && <FiArrowLeft size={12} color={colors.neutral500} />}
                <span
                  className="font-black uppercase"
                  style={{ fontSize: "9px", color: colors.neutral500, letterSpacing: "0.12em" }}
                >
                  {breadcrumb || "Back"}
                </span>
              </button>
            )}

            <h1
              className="font-black tracking-tight"
              style={{ fontSize: isMobile ? 18 : 24, lineHeight: 1.2, color: colors.neutral900, letterSpacing: "-0.025em" }}
            >
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs sm:text-sm mt-1" style={{ color: colors.neutral500 }}>
                {subtitle}
              </p>
            )}
          </div>
        </motion.div>

        {/* ── Mode tile ───────────────────────────── */}
        {modeMeta && (
        <motion.div
          variants={TILE}
          {...HOVER_LIFT}
          className="lg:col-span-4 rounded-2xl overflow-hidden relative flex items-center"
          style={tileStyle}
        >
          <motion.div
            className="absolute pointer-events-none"
            style={{ right: -14, bottom: -22, color: accent }}
            initial={{ opacity: 0, rotate: -20, scale: 0.7 }}
            animate={{ opacity: 0.07, rotate: 0, scale: 1 }}
            transition={{ duration: 0.9, ease: EASE_OUT, delay: 0.25 }}
          >
            <modeMeta.Icon size={110} />
          </motion.div>
          <div className={`relative flex items-center gap-4 w-full ${isMobile ? "px-3 py-3" : "px-6 py-5"}`}>
            <motion.div
              className="flex items-center justify-center shrink-0 rounded-2xl"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.3 }}
              style={{
                width: isMobile ? 40 : 48,
                height: isMobile ? 40 : 48,
                background: `linear-gradient(135deg, ${accent}1f 0%, ${accent}0a 100%)`,
                border: `1.5px solid ${accent}25`,
                color: accent,
              }}
            >
              <modeMeta.Icon size={isMobile ? 16 : 20} />
            </motion.div>
            <div className="min-w-0">
              <div
                className="font-black uppercase"
                style={{ fontSize: 10, letterSpacing: "0.1em", color: accent }}
              >
                {modeMeta.label}
              </div>
              <div className="text-xs mt-1" style={{ color: colors.neutral500, lineHeight: 1.4 }}>
                {modeMeta.hint}
              </div>
              {onSubmit && !isMobile && (
                <div className="flex items-center gap-1.5 mt-2 text-[10px]" style={{ color: colors.neutral400 }}>
                  <span
                    className="inline-flex items-center gap-1 rounded-md font-semibold"
                    style={{ padding: "1px 6px", border: `1px solid ${colors.neutral300}`, background: colors.neutral50 }}
                  >
                    <FiCornerDownLeft size={10} /> Enter
                  </span>
                  saves from any field
                </div>
              )}
            </div>
          </div>
        </motion.div>
        )}
      </motion.div>

      {/* ── Form tile ───────────────────────────── */}
      <motion.div
        className="rounded-2xl overflow-clip"
        style={tileStyle}
        onKeyDown={handleKeyDown}
        data-ai-scope
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: EASE_OUT, delay: 0.18 }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
};

export default FormShell;
