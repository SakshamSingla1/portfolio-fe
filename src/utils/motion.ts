/* ─── Shared motion language for the admin app ───────────────────────────
 * One set of timings/easings so list screens, forms and the dashboard all
 * move the same way. Everything here is entrance-only (plays once when a page
 * or section appears) - nothing loops - and App.tsx wraps the app in
 * <MotionConfig reducedMotion="user">, so people with "Reduce motion" turned
 * on in their OS get instant, static rendering.
 */
import type { Transition, Variants } from "framer-motion";

export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** Parent: reveals its children one after another. */
export const STAGGER: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07, delayChildren: 0.03 } },
};

/** Child tile: rises and un-blurs into place. */
export const TILE: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.985 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: EASE_OUT } },
};

/** Gentle lift for interactive/hoverable tiles. */
export const HOVER_LIFT = {
  whileHover: { y: -2, transition: { duration: 0.2, ease: EASE_OUT } as Transition },
};

/** Accent topline that draws itself in from the left once. */
export const TOPLINE_DRAW = {
  initial: { scaleX: 0 },
  animate: { scaleX: 1 },
  transition: { duration: 0.8, ease: EASE_OUT, delay: 0.15 } as Transition,
  style: { transformOrigin: "left center" },
};

/** Section that fades up the first time it scrolls into view. */
export const REVEAL_ON_SCROLL = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "0px 0px -60px 0px" },
  transition: { duration: 0.55, ease: EASE_OUT } as Transition,
};
