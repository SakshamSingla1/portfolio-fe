import React, { useEffect, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { FiLock } from "react-icons/fi";
import OnboardingSection from "./OnboardingSection.template";
import BrandLogo from "../../atoms/BrandLogo/BrandLogo";
import { AUTH_STATE } from "../../../utils/types";
import { BRAND } from "../../../utils/brand";
import { AUTH_TEXT } from "./authText";

interface AuthenticationTemplateProps {
  children: ReactNode;
  setAuthState: (authState: AUTH_STATE) => void;
}

/* Full-height split layout. Desktop: product showcase on the left, the form
   column on the right. Below lg the showcase is dropped and the form gets the
   whole screen with the brand on top (the landing page already did the
   introducing, so there's no extra "enter" screen on phones). */
const AuthenticationTemplate: React.FC<AuthenticationTemplateProps> = ({ children, setAuthState }) => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  useEffect(() => {
    if (token) setAuthState(AUTH_STATE.RESET_PASSWORD);
  }, [token, setAuthState]);

  return (
    <div className="dark auth-shell relative min-h-screen w-full overflow-x-hidden" style={{ background: "#05080f", colorScheme: "dark" }}>
      {/* ambient light behind the form column */}
      <div className="fixed inset-0 pointer-events-none" aria-hidden>
        <motion.div
          className="absolute top-[-15%] right-[-10%] w-[620px] h-[620px] rounded-full"
          style={{ background: `radial-gradient(circle, ${BRAND.blue}26 0%, transparent 65%)`, filter: "blur(40px)" }}
          animate={{ scale: [1, 1.12, 1], opacity: [0.8, 1, 0.8] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
        <div
          className="absolute bottom-[-20%] left-[30%] w-[520px] h-[520px] rounded-full"
          style={{ background: `radial-gradient(circle, ${BRAND.violet}24 0%, transparent 65%)`, filter: "blur(40px)" }}
        />
      </div>

      <div className="relative z-[1] min-h-screen grid lg:grid-cols-[1.08fr_1fr]">
        <aside className="hidden lg:block p-4 h-screen sticky top-0">
          <OnboardingSection />
        </aside>

        <main className="flex flex-col min-h-screen px-5 sm:px-10 py-6 lg:py-8">
          <div className="flex items-center justify-between lg:justify-end">
            <div className="lg:hidden">
              <BrandLogo size={30} />
            </div>
            <span
              className="inline-flex items-center gap-1.5 text-[12px] font-medium px-3 py-1.5 rounded-full"
              style={{ color: AUTH_TEXT.muted, background: "rgba(255,255,255,0.04)", border: `1px solid ${AUTH_TEXT.line}` }}
            >
              <FiLock size={11} /> Secure sign-in
            </span>
          </div>

          <div className="flex-1 flex items-center justify-center py-8 lg:py-10">
            <motion.div
              className="auth-card w-full max-w-[468px] rounded-[26px] px-6 py-8 sm:px-8 sm:py-10"
              initial={{ opacity: 0, y: 18, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-2 text-[12px]" style={{ color: AUTH_TEXT.faint }}>
            <span>© {new Date().getFullYear()} PortfoliosBuilder</span>
            <span>Encrypted sessions · Two-factor ready</span>
          </footer>
        </main>
      </div>
    </div>
  );
};

export default AuthenticationTemplate;
