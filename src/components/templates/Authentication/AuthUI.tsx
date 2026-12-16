import React, { useRef, useState } from "react";
import { motion } from "framer-motion";
import { FiArrowLeft, FiCheckCircle, FiMail, FiPhone } from "react-icons/fi";
import { BRAND } from "../../../utils/brand";
import { AUTH_TEXT } from "./authText";

/* Shared building blocks for every auth step, so login, sign-up, OTP, 2FA and
   password reset all read as one product. The auth screens always sit on a dark
   surface (see .auth-input in index.css), so colours here are fixed dark-mode
   values plus the theme's primary scale. */

const EASE = [0.22, 1, 0.36, 1] as const;

/** Wraps one step: entrance motion, width, and Enter-to-submit. */
export const AuthStep: React.FC<{ children: React.ReactNode; onSubmit?: () => void }> = ({ children, onSubmit }) => (
  <motion.form
    noValidate
    className="w-full max-w-[400px] mx-auto"
    initial={{ opacity: 0, y: 14 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.45, ease: EASE }}
    onSubmit={(e) => {
      e.preventDefault();
      onSubmit?.();
    }}
  >
    {children}
    {/* lets Enter in any field submit; the visible buttons stay onClick-driven */}
    {onSubmit && <button type="submit" hidden aria-hidden tabIndex={-1} />}
  </motion.form>
);

export const AuthHeader: React.FC<{
  icon: React.ReactNode;
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
}> = ({ icon, eyebrow, title, subtitle }) => {
  return (
    <div className="mb-7">
      <div className="flex items-center gap-3 mb-5">
        <motion.span
          className="relative inline-flex items-center justify-center w-11 h-11 rounded-[14px] text-white text-[19px]"
          style={{
            background: BRAND.gradient,
            boxShadow: `0 12px 30px -10px ${BRAND.blue}, inset 0 1px 0 rgba(255,255,255,0.3)`,
          }}
          initial={{ scale: 0.6, opacity: 0, rotate: -12 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 18, delay: 0.05 }}
        >
          {icon}
        </motion.span>
        {eyebrow && (
          <span
            className="text-[11px] font-semibold uppercase tracking-[0.18em] px-2.5 py-1 rounded-full"
            style={{ color: BRAND.blueSoft, background: `${BRAND.blue}1f`, border: `1px solid ${BRAND.blue}40` }}
          >
            {eyebrow}
          </span>
        )}
      </div>
      <h2 className="text-[28px] leading-[1.15] font-bold tracking-[-0.02em]" style={{ color: AUTH_TEXT.strong }}>
        {title}
      </h2>
      {subtitle && (
        <p className="text-[14.5px] mt-2 leading-relaxed" style={{ color: AUTH_TEXT.body }}>
          {subtitle}
        </p>
      )}
    </div>
  );
};

/** Email / Phone segmented switch with a sliding thumb. */
export const AuthMethodSwitch: React.FC<{ value: "email" | "phone"; onChange: (v: "email" | "phone") => void }> = ({ value, onChange }) => {
  const items = [
    { key: "email" as const, label: "Email", icon: <FiMail size={15} /> },
    { key: "phone" as const, label: "Phone", icon: <FiPhone size={15} /> },
  ];
  return (
    <div
      role="tablist"
      aria-label="Sign-in method"
      className="relative grid grid-cols-2 p-1 rounded-[14px] mb-6"
      style={{ background: "rgba(255,255,255,0.04)", border: `1px solid ${AUTH_TEXT.line}` }}
    >
      {items.map((it) => {
        const active = it.key === value;
        return (
          <button
            key={it.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => !active && onChange(it.key)}
            className="relative z-[1] flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-[10px] transition-colors"
            style={{ color: active ? AUTH_TEXT.strong : AUTH_TEXT.muted }}
          >
            {active && (
              <motion.span
                layoutId="auth-method-thumb"
                className="absolute inset-0 -z-[1] rounded-[10px]"
                style={{
                  background: "rgba(255,255,255,0.09)",
                  boxShadow: `0 6px 18px -8px ${BRAND.blue}aa, inset 0 1px 0 rgba(255,255,255,0.08)`,
                }}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span style={{ color: active ? BRAND.blueSoft : undefined }}>{it.icon}</span>
            {it.label}
          </button>
        );
      })}
    </div>
  );
};

export const AuthDivider: React.FC<{ label?: string }> = ({ label = "or" }) => (
  <div className="flex items-center gap-3 my-6" aria-hidden>
    <div className="flex-1 h-px" style={{ background: `linear-gradient(90deg, transparent, ${AUTH_TEXT.line})` }} />
    <span className="text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: AUTH_TEXT.faint }}>
      {label}
    </span>
    <div className="flex-1 h-px" style={{ background: `linear-gradient(270deg, transparent, ${AUTH_TEXT.line})` }} />
  </div>
);

export const AuthLink: React.FC<{ onClick: () => void; children: React.ReactNode; disabled?: boolean; className?: string }> = ({
  onClick, children, disabled, className = "",
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`font-semibold underline-offset-4 hover:underline focus-visible:underline outline-none disabled:opacity-40 transition-colors ${className}`}
      style={{ color: BRAND.blueSoft }}
    >
      {children}
    </button>
  );
};

/** "Don't have an account? Create one" line under the form. */
export const AuthSwitchPrompt: React.FC<{ prompt: string; action: string; onClick: () => void }> = ({ prompt, action, onClick }) => (
  <p className="text-sm text-center" style={{ color: AUTH_TEXT.muted }}>
    {prompt} <AuthLink onClick={onClick}>{action}</AuthLink>
  </p>
);

export const AuthBack: React.FC<{ onClick: () => void; label?: string; disabled?: boolean }> = ({ onClick, label = "Back", disabled }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="group inline-flex items-center gap-2 mb-7 -ml-1 px-2.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors hover:bg-white/5 disabled:opacity-40"
    style={{ color: AUTH_TEXT.body }}
  >
    <FiArrowLeft className="transition-transform group-hover:-translate-x-0.5" /> {label}
  </button>
);

export const AuthNotice: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <motion.div
    role="status"
    initial={{ opacity: 0, y: -6 }}
    animate={{ opacity: 1, y: 0 }}
    className="flex items-center gap-2.5 mb-6 px-3.5 py-3 rounded-xl text-[13.5px] font-medium"
    style={{ background: "rgba(16,185,129,0.09)", border: "1px solid rgba(16,185,129,0.24)", color: "#6ee7b7" }}
  >
    <FiCheckCircle size={16} className="shrink-0" />
    {children}
  </motion.div>
);

/** Six separate digit boxes backed by one real input, so typing, pasting,
 * backspace, autofill ("one-time-code") and screen readers all behave like a
 * normal field. */
export const OtpCodeInput: React.FC<{
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  length?: number;
  label: string;
}> = ({ value, onChange, disabled, length = 6, label }) => {
  const ref = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const active = Math.min(value.length, length - 1);

  return (
    <div className="relative mb-5" onClick={() => ref.current?.focus()}>
      <input
        ref={ref}
        aria-label={label}
        className="absolute inset-0 w-full h-full opacity-0 cursor-text"
        style={{ caretColor: "transparent" }}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={length}
        value={value}
        disabled={disabled}
        autoFocus
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, length))}
      />
      <div className="grid gap-2.5 pointer-events-none" style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 1fr))` }} aria-hidden>
        {Array.from({ length }).map((_, i) => {
          const ch = value[i];
          const isActive = focused && i === active && value.length < length + 1;
          return (
            <motion.div
              key={i}
              className="relative flex items-center justify-center h-[58px] rounded-[14px] text-[24px] font-semibold tabular-nums"
              animate={{
                borderColor: isActive ? BRAND.blueSoft : ch ? `${BRAND.blue}80` : "rgba(255,255,255,0.12)",
                boxShadow: isActive ? `0 0 0 4px ${BRAND.blue}33` : "0 0 0 0px transparent",
              }}
              transition={{ duration: 0.18 }}
              style={{ border: "1.5px solid", background: ch ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.035)", color: AUTH_TEXT.strong }}
            >
              {ch ? (
                <motion.span initial={{ y: 6, opacity: 0, scale: 0.8 }} animate={{ y: 0, opacity: 1, scale: 1 }} transition={{ duration: 0.18 }}>
                  {ch}
                </motion.span>
              ) : (
                isActive && <span className="w-[2px] h-6 rounded-full auth-caret" style={{ background: BRAND.cyanSoft }} />
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
