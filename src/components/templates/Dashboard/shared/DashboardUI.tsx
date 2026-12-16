import React from "react";
import { motion } from "framer-motion";
import { useColors } from "../../../../utils/types";
import { useTheme } from "../../../../contexts/ThemeContext";
import { useGlassSurface } from "./dashboardMotion";
import { useIsMobile } from "../../../../hooks/useIsMobile";

/* ─── Shared surface language ────────────────────────────────────────────
 * Matches the rest of the portal (see ListingShell.template.tsx's card):
 * a plain neutral surface, a neutral border, a soft colorless two-layer
 * shadow, and -- at most -- one or two very faint, static ambient blobs
 * behind the page. Previously this was a "premium glass + glow" look
 * (frosted blur, saturated colored shadows, a continuously animated
 * shimmer sweep, neon text); none of that matched how every other admin
 * page already looks, so the Dashboard read as a different product.
 *
 * useGlassSurface/useTilt/useMagnetic/glowTextShadow live in ./dashboardMotion
 * (not here) so this file exports only components -- react-refresh/only-export-
 * components flags a file mixing component and non-component exports since
 * Fast Refresh can't hot-reload it reliably. */

/** Two faint, static color washes behind a page's cards -- the same
 * treatment ListingShell.template.tsx already uses (so this page reads as
 * the same product as every other admin page), just reused here instead of
 * each page hand-rolling its own pair of divs. Deliberately not animated
 * and capped at a very low opacity: a barely-there ambient tint, not a
 * decoration you're meant to notice. Parent must be `position: relative`
 * (and ideally `overflow: hidden`) so the blobs stay clipped to that
 * section instead of bleeding into the rest of the app shell. */
export const AmbientAurora: React.FC<{ className?: string; accent?: string }> = ({ className = "", accent }) => {
  const colors = useColors();
  const tint = accent ?? colors.primary600;

  return (
    <div className={`absolute inset-0 pointer-events-none ${className}`} style={{ zIndex: 0 }}>
      <div
        className="absolute rounded-full"
        style={{
          top: "-20%", right: "-8%",
          width: "45vw", height: "45vw",
          background: `radial-gradient(circle, ${tint}, transparent)`,
          filter: "blur(120px)",
          opacity: 0.05,
        }}
      />
      <div
        className="absolute rounded-full"
        style={{
          bottom: "-10%", left: "-5%",
          width: "30vw", height: "30vw",
          background: `radial-gradient(circle, ${colors.neutral400}, transparent)`,
          filter: "blur(100px)",
          opacity: 0.04,
        }}
      />
    </div>
  );
};

/** A flat, static gradient accent bar -- the same topline ListingShell's
 * header card uses. No longer animated (it used to carry a continuously
 * sweeping light streak); a calm admin dashboard doesn't need a looping
 * animation on every card, all the time, whether or not anything changed. */
export const ShimmerTopline: React.FC<{ color: string; color2?: string }> = ({ color, color2 }) => (
  // Draws itself in from the left once on mount (never loops).
  <motion.div
    initial={{ scaleX: 0 }}
    animate={{ scaleX: 1 }}
    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
    style={{
      height: 3,
      transformOrigin: "left center",
      position: "relative",
      zIndex: 1,
      background: `linear-gradient(90deg, ${color} 0%, ${color2 ?? `${color}28`} 100%)`,
    }}
  />
);

interface CardProps {
  children: React.ReactNode;
  className?: string;
  /** Adds the flat accent topline used by section header panels, so any
   * section can opt into the same "this is a header/primary panel" cue. */
  hero?: boolean;
  noPadding?: boolean;
  /** Tints the topline when hero is set; defaults to the theme's primary hue. */
  accent?: string;
}

export const Card: React.FC<CardProps> = ({ children, className = "", hero = false, noPadding = false, accent }) => {
  const colors = useColors();
  const surface = useGlassSurface();
  const topline = accent ?? colors.primary600;

  return (
    <div className={`rounded-2xl overflow-hidden relative ${className}`} style={surface}>
      {hero && <ShimmerTopline color={topline} color2={accent ?? colors.primary400} />}
      <div className={noPadding ? "" : "p-5 sm:p-6"}>{children}</div>
    </div>
  );
};

interface SectionLabelProps {
  children: React.ReactNode;
  count?: number;
  accent?: string;
}

export const SectionLabel: React.FC<SectionLabelProps> = ({ children, count, accent }) => {
  const colors = useColors();
  const { isDark } = useTheme();
  return (
    <div className="flex items-center justify-between mb-4">
      <span
        className="text-[10px] font-black uppercase tracking-[0.1em]"
        style={{ color: accent ?? colors.primary700 }}
      >
        {children}
      </span>
      {count !== undefined && count > 0 && (
        <span
          className="text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-full"
          style={{
            background: isDark ? colors.primary900 : colors.primary50,
            color: isDark ? colors.primary300 : colors.primary700,
          }}
        >
          {count}
        </span>
      )}
    </div>
  );
};

interface PageHeaderBannerProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}

/** Shared page header used by Analytics, Settings, Profile, GitHub, Guestbook and
 * Templates, so every top-level page opens with the same tile as the list screens
 * (ListingShell) and forms (FormShell): accent topline, large icon tile, title,
 * subtitle, and optional actions on the right (stacked below on phones). */
export const PageHeaderBanner: React.FC<PageHeaderBannerProps> = ({ icon, title, subtitle, right }) => {
  const colors = useColors();
  const isMobile = useIsMobile();
  const accent = colors.primary600;

  return (
    <Card hero className="mb-4">
      <TileDecor accent={accent} />
      <div className={`relative z-[1] flex gap-4 justify-between ${isMobile ? "flex-col items-stretch" : "items-center"}`}>
        <div className="flex items-center gap-4 min-w-0">
          <motion.div
            className="flex items-center justify-center rounded-2xl shrink-0"
            initial={{ scale: 0.7, opacity: 0, rotate: -8 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 20, delay: 0.1 }}
            style={{
              width: isMobile ? 44 : 56,
              height: isMobile ? 44 : 56,
              background: `linear-gradient(135deg, ${accent}1f 0%, ${accent}0a 100%)`,
              border: `1.5px solid ${accent}25`,
              color: accent,
              fontSize: isMobile ? 18 : 22,
            }}
          >
            {icon}
          </motion.div>
          <div className="min-w-0">
            <h1
              className="font-black tracking-tight"
              style={{ fontSize: isMobile ? 18 : 26, lineHeight: 1.15, color: colors.neutral900, letterSpacing: "-0.025em", margin: 0 }}
            >
              {title}
            </h1>
            {subtitle && (
              <p className="text-xs sm:text-sm mt-1 mb-0" style={{ color: colors.neutral500 }}>
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {right && <div className={isMobile ? "" : "shrink-0"}>{right}</div>}
      </div>
    </Card>
  );
};

export const SkeletonBlock: React.FC<{ height: number; className?: string }> = ({ height, className = "" }) => {
  const colors = useColors();
  return (
    <div
      className={`rounded-2xl animate-pulse ${className}`}
      style={{ height, background: colors.neutral100 }}
    />
  );
};

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, subtitle, action }) => {
  const colors = useColors();
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col items-center justify-center text-center py-10 px-6 rounded-xl"
      style={{ border: `1px dashed ${colors.neutral200}` }}
    >
      {icon && (
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center mb-3 text-xl"
          style={{ background: colors.primary50, color: colors.primary500 }}
        >
          {icon}
        </div>
      )}
      <div className="text-sm font-semibold" style={{ color: colors.neutral600 }}>
        {title}
      </div>
      {subtitle && (
        <div className="text-xs mt-1 max-w-[280px]" style={{ color: colors.neutral400 }}>
          {subtitle}
        </div>
      )}
      {action && <div className="mt-4">{action}</div>}
    </motion.div>
  );
};

/** Decorative dot-grid in the corner of header tiles: a soft texture that
 * fades out toward the content (masked), tinted with the page accent. Purely
 * visual, static, and ignored by pointer events and screen readers. */
export const TileDecor: React.FC<{ accent: string; side?: "right" | "left" }> = ({ accent, side = "right" }) => (
  <div
    aria-hidden
    className="absolute inset-y-0 pointer-events-none"
    style={{
      [side]: 0,
      width: "42%",
      backgroundImage: `radial-gradient(${accent}2e 1px, transparent 1.2px)`,
      backgroundSize: "14px 14px",
      WebkitMaskImage: `linear-gradient(to ${side === "right" ? "left" : "right"}, black 0%, transparent 85%)`,
      maskImage: `linear-gradient(to ${side === "right" ? "left" : "right"}, black 0%, transparent 85%)`,
      zIndex: 0,
    }}
  />
);
