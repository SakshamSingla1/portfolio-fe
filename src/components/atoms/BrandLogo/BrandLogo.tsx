import React, { useId } from "react";
import { motion, useAnimationControls } from "framer-motion";
import { BRAND, BRAND_MARK_PATH } from "../../../utils/brand";

interface BrandLogoProps {
  /** Height of the mark in px. */
  size?: number;
  /** Show the "PortfoliosBuilder" wordmark next to the mark. */
  withName?: boolean;
  /** Wordmark colour for "Portfolios": light for dark surfaces, dark for light ones. */
  tone?: "light" | "dark";
  /** Soft brand-coloured glow behind the mark. */
  glow?: boolean;
  className?: string;
}

/** Vector PortfoliosBuilder logo: crisp at any size, with a light sweep across
 * the mark when it first appears and on hover. */
const BrandLogo: React.FC<BrandLogoProps> = ({ size = 32, withName = true, tone = "light", glow = true, className = "" }) => {
  const id = useId().replace(/:/g, "");
  const sweep = useAnimationControls();
  const run = () => {
    sweep.set({ x: -70 });
    sweep.start({ x: 170, transition: { duration: 1.1, ease: [0.4, 0, 0.2, 1] } });
  };

  return (
    <div
      className={`inline-flex items-center gap-2.5 select-none ${className}`}
      onMouseEnter={run}
      aria-label="PortfoliosBuilder"
      role="img"
    >
      <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
        {glow && (
          <span
            aria-hidden
            className="absolute inset-[-35%] rounded-full pointer-events-none"
            style={{ background: `radial-gradient(circle, ${BRAND.blue}55 0%, transparent 65%)`, filter: "blur(6px)" }}
          />
        )}
        <svg viewBox="0 0 100 100" width={size} height={size} className="relative" aria-hidden>
          <defs>
            <linearGradient id={`pb-g-${id}`} x1="0" y1="0" x2="1" y2="0.35">
              <stop offset="0" stopColor={BRAND.violet} />
              <stop offset="0.5" stopColor={BRAND.blue} />
              <stop offset="1" stopColor={BRAND.cyan} />
            </linearGradient>
            <linearGradient id={`pb-s-${id}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.5" stopColor="#fff" stopOpacity="0.75" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <clipPath id={`pb-c-${id}`}>
              <path d={BRAND_MARK_PATH} />
            </clipPath>
          </defs>
          <path d={BRAND_MARK_PATH} fill={`url(#pb-g-${id})`} />
          <g clipPath={`url(#pb-c-${id})`}>
            <motion.rect
              y="-20"
              width="34"
              height="140"
              fill={`url(#pb-s-${id})`}
              transform="skewX(-18)"
              initial={{ x: -70 }}
              animate={sweep}
              onViewportEnter={run}
            />
          </g>
        </svg>
      </span>
      {withName && (
        <span
          className="font-bold tracking-[-0.015em] leading-none"
          style={{ fontSize: Math.max(15, size * 0.56), color: tone === "light" ? "#fff" : "#0b1533" }}
        >
          Portfolios
          <span style={{ background: BRAND.gradient, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>Builder</span>
        </span>
      )}
    </div>
  );
};

export default BrandLogo;
