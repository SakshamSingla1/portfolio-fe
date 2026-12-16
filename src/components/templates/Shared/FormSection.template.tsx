import React from "react";
import { motion } from "framer-motion";
import { REVEAL_ON_SCROLL, EASE_OUT } from "../../../utils/motion";
import { useColors } from "../../../utils/types";
import { useTheme } from "../../../contexts/ThemeContext";

/* ─── Shared form building blocks ────────────────────────────────────────
 * Every Add/Edit/View form used to hand-roll its own bordered "section card"
 * (rounded-xl + border + coloured dot + h3) inside FormShell's own card,
 * which read as a card-inside-a-card. FormSection replaces that with the
 * settings-page layout most professional admin tools use:
 *
 *   wide container   ┌ Title ──────┐┌ fields ──────────────────────┐
 *                    │ description ││                              │
 *                    ├─────────────── hairline divider ─────────────┤
 *   narrow container  title stacked above the fields
 *
 * It switches on its *own* width (a container query, not the viewport),
 * so a section placed in a narrow side column (e.g. the Blog editor's
 * sidebar) stacks automatically instead of squeezing its fields.
 */

interface FormSectionProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Colour of the small marker beside the title; defaults to the theme primary. */
  accent?: string;
  className?: string;
  children: React.ReactNode;
}

export const FormSection: React.FC<FormSectionProps> = ({ title, description, accent, className = "", children }) => {
  const colors = useColors();
  const marker = accent ?? colors.primary500;

  return (
    <motion.section
      {...REVEAL_ON_SCROLL}
      className={`@container pt-6 first:pt-0 border-t first:border-t-0 ${className}`}
      style={{ borderColor: colors.neutral200 }}
    >
      <div className="grid grid-cols-1 @3xl:grid-cols-12 gap-x-10 gap-y-4">
        <div className="@3xl:col-span-4 @5xl:col-span-3">
          <div className="flex items-center gap-2.5 @3xl:sticky @3xl:top-4">
            <motion.span
              className="shrink-0 rounded-full"
              style={{ width: 4, height: 16, background: marker, transformOrigin: "center" }}
              initial={{ scaleY: 0 }}
              whileInView={{ scaleY: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.15 }}
              aria-hidden
            />
            <h3
              className="m-0 font-semibold tracking-tight"
              style={{ fontSize: 15, lineHeight: 1.3, color: colors.neutral900 }}
            >
              {title}
            </h3>
          </div>
          {description && (
            <p className="mt-1.5 mb-0 text-xs leading-relaxed pl-[14px]" style={{ color: colors.neutral500 }}>
              {description}
            </p>
          )}
        </div>
        <div className="@3xl:col-span-8 @5xl:col-span-9 min-w-0">{children}</div>
      </div>
    </motion.section>
  );
};

interface FormActionsProps {
  /** "between" (default): Cancel on the left, primary action on the right. */
  align?: "between" | "end";
  children: React.ReactNode;
}

/** Save/Cancel bar that stays pinned to the bottom of the viewport while a
 * long form scrolls, so the primary action is always one click away. */
export const FormActions: React.FC<FormActionsProps> = ({ align = "between", children }) => {
  const colors = useColors();
  const { isDark } = useTheme();

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 26, delay: 0.35 }}
      className={`sticky bottom-3 z-20 mt-2 flex items-center gap-3 rounded-2xl px-4 py-3 ${
        align === "end" ? "justify-end" : "justify-between"
      }`}
      style={{
        background: `${colors.neutral0}${isDark ? "f0" : "eb"}`,
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        border: `1.5px solid ${colors.neutral300}`,
        boxShadow: isDark
          ? "0 8px 24px rgba(0,0,0,0.45)"
          : "0 1px 2px rgba(15,23,42,0.04), 0 10px 28px -6px rgba(15,23,42,0.14)",
      }}
    >
      {children}
    </motion.div>
  );
};
