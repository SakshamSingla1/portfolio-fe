import React from "react";
import { motion } from "framer-motion";
import { useColors } from "../../../utils/types";

/** The AI mark used everywhere AI appears: a four-point spark with the theme's
 * primary → secondary gradient. `thinking` adds a slow rotate + pulse while a
 * request is in flight (the only time it moves). */
export const AiSpark: React.FC<{ size?: number; thinking?: boolean; className?: string; from?: string; to?: string }> = ({ size = 16, thinking = false, className, from, to }) => {
  const colors = useColors();
  const id = React.useId().replace(/:/g, "");
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      aria-hidden
      animate={thinking ? { rotate: [0, 90, 180], scale: [1, 0.86, 1] } : { rotate: 0, scale: 1 }}
      transition={thinking ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" } : { duration: 0.3 }}
    >
      <defs>
        <linearGradient id={`ai-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={from ?? colors.primary400} />
          <stop offset="100%" stopColor={to ?? colors.secondary500 ?? colors.primary700} />
        </linearGradient>
      </defs>
      <path
        d="M12 1.5c.5 4.9 2.3 8.2 10.5 10.5-8.2 2.3-10 5.6-10.5 10.5-.5-4.9-2.3-8.2-10.5-10.5C9.7 9.7 11.5 6.4 12 1.5Z"
        fill={`url(#ai-${id})`}
      />
      <path d="M19.5 1.5c.2 1.6.8 2.5 2.5 3-1.7.5-2.3 1.4-2.5 3-.2-1.6-.8-2.5-2.5-3 1.7-.5 2.3-1.4 2.5-3Z" fill={colors.primary300} opacity={0.9} />
    </motion.svg>
  );
};

export default AiSpark;
