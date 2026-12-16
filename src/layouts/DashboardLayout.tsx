import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Sidebar from "../components/molecules/Sidebar/Sidebar";
import { createUseStyles } from "react-jss";
import {
  FiSun, FiMoon,
  FiLogOut, FiSettings, FiUser, FiSearch, FiLayout, FiMenu
} from "react-icons/fi";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useColors } from "../utils/types";
import { useAuthenticatedUser } from "../hooks/useAuthenticatedUser";
import { useTheme } from "../contexts/ThemeContext";
import { getBreadcrumbsFromUrl, getOptimizedImageUrl } from "../utils/helper";
import NotificationBell from "../components/molecules/NotificationBell/NotificationBell";
import SearchPanel from "../components/molecules/SearchPanel/SearchPanel";
import CommandPalette from "../components/molecules/CommandPalette/CommandPalette";
import AiCopilot from "../components/organisms/AiCopilot/AiCopilot";
import AiSpark from "../components/atoms/AiSpark/AiSpark";
import { AiProvider } from "../contexts/AiProvider";

const useStyles = createUseStyles({
  layoutWrapper: (c: any) => ({
    display: "flex",
    height: "100vh",
    width: "100vw",
    background: c.neutral50,
    color: c.neutral800,
    position: "relative",
    overflow: "hidden",
    "&::before": {
      content: '""',
      position: "fixed",
      inset: 0,
      opacity: 0.03,
      pointerEvents: "none",
      zIndex: 1,
      backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
    }
  }),

  ambientGlow: {
    position: "fixed",
    inset: 0,
    pointerEvents: "none",
    overflow: "hidden",
    zIndex: 0,
  },

  '@keyframes glowPulse1': {
    '0%, 100%': { opacity: 0.5, transform: 'scale(1)' },
    '50%': { opacity: 0.8, transform: 'scale(1.08)' },
  },

  '@keyframes glowPulse2': {
    '0%, 100%': { opacity: 0.6, transform: 'scale(1.05)' },
    '50%': { opacity: 0.35, transform: 'scale(1)' },
  },

  glow1: (c: any) => ({
    position: "absolute",
    top: "-5%",
    right: "-5%",
    width: "26vw",
    height: "26vw",
    background: `radial-gradient(circle, ${c.primary500}10 0%, transparent 70%)`,
    filter: "blur(48px)",
    borderRadius: "50%",
    willChange: "opacity, transform",
    animation: "$glowPulse1 10s ease-in-out infinite",
    "@media (prefers-reduced-motion: reduce)": { animation: "none" },
  }),

  glow2: (c: any) => ({
    position: "absolute",
    bottom: "5%",
    left: "5%",
    width: "22vw",
    height: "22vw",
    background: `radial-gradient(circle, ${c.accent500}10 0%, transparent 70%)`,
    filter: "blur(48px)",
    borderRadius: "50%",
    willChange: "opacity, transform",
    animation: "$glowPulse2 12s ease-in-out infinite",
    "@media (prefers-reduced-motion: reduce)": { animation: "none" },
  }),

  sidebarWrapper: (c: any) => ({
    position: c.isMobile ? "fixed" : "sticky",
    top: 0,
    left: 0,
    height: "100vh",
    flexShrink: 0,
    transition: "transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
    zIndex: c.isMobile ? 200 : 100,
    transform: c.isMobile ? (c.isSidebarOpen ? "translateX(0)" : "translateX(-100%)") : "translateX(0)",
    display: "flex",
    flexDirection: "column",
    width: 260,
  }),

  contentWrapper: () => ({
    flexGrow: 1,
    background: "transparent",
    display: "flex",
    flexDirection: "column",
    height: "100vh",
    overflow: "hidden",
    position: "relative",
    zIndex: 5,
  }),

  header: (c: any) => ({
    height: c.isMobile ? 56 : 72,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    margin: c.isMobile ? "8px 12px 6px" : "12px 16px 8px",
    padding: c.isMobile ? "0 12px" : "0 20px",
    background: `${c.neutral0}aa`,
    backdropFilter: "blur(16px)",
    border: `1px solid ${c.neutral200}40`,
    borderRadius: c.isMobile ? 16 : 20,
    position: "sticky",
    top: c.isMobile ? 8 : 12,
    zIndex: 50,
    boxShadow: `0 8px 32px ${c.neutral900}05`,
    transition: "all 0.3s ease",
  }),

  headerLeft: {
    display: "flex",
    alignItems: "center",
    gap: 16,
    flex: 1,
  },

  breadcrumbs: (c: any) => ({
    display: "flex",
    alignItems: "center",
    gap: 8,
    fontSize: c.isMobile ? 12 : 14,
    color: c.neutral500,
  }),

  breadcrumbItem: (c: any) => ({
    display: "flex",
    alignItems: "center",
    gap: 6,
    cursor: "pointer",
    transition: "all 0.2s",
    fontSize: c.isMobile ? 10 : 14,
    "&:hover": {
      color: c.primary600,
    },
    "&.active": {
      color: c.neutral800,
      fontWeight: 600,
      cursor: "default",
    }
  }),

  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: 10,
  },

  iconButton: (c: any) => ({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: c.isMobile ? 20 : 40,
    height: c.isMobile ? 20 : 40,
    borderRadius: c.isMobile ? 8 : 12,
    background: "transparent",
    border: "none",
    cursor: "pointer",
    color: c.neutral600,
    transition: "all 0.3s ease",
    "&:hover": {
      background: `${c.primary500}10`,
      color: c.primary600,
      transform: "translateY(-2px)",
    },
  }),

  userDropdownTrigger: (c: any) => ({
    display: "flex",
    alignItems: "center",
    gap: c.isMobile ? 6 : 10,
    padding: c.isMobile ? "4px 4px 4px 8px" : "4px 6px 4px 12px",
    transition: "all 0.3s ease",
  }),

  userAvatar: (c: any) => ({
    width: c.isMobile ? 30 : 34,
    height: c.isMobile ? 30 : 34,
    borderRadius: c.isMobile ? 8 : 10,
    background: `linear-gradient(135deg, ${c.primary500}, ${c.primary600})`,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    color: "white",
    fontSize: c.isMobile ? 11 : 12,
    fontWeight: 700,
    boxShadow: `0 4px 12px ${c.primary500}30`,
  }),

  userName: (c: any) => ({
    fontSize: 14,
    fontWeight: 600,
    color: c.neutral800,
  }),

  dropdownMenu: (c: any) => ({
    position: "absolute",
    top: "calc(100% + 12px)",
    right: 0,
    width: 240,
    background: `${c.neutral0}`,
    backdropFilter: "blur(20px)",
    border: `1px solid ${c.neutral200}80`,
    borderRadius: 18,
    boxShadow: `0 16px 48px ${c.neutral900}15`,
    padding: "8px",
    zIndex: 100,
    overflow: "hidden",
  }),

  dropdownHeader: (c: any) => ({
    padding: "12px 16px",
    borderBottom: `1px solid ${c.neutral200}40`,
    marginBottom: 4,
  }),

  dropdownItem: (c: any) => ({
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "10px 14px",
    background: "transparent",
    border: "none",
    width: "100%",
    textAlign: "left",
    cursor: "pointer",
    fontSize: 14,
    fontWeight: 500,
    borderRadius: 12,
    color: c.neutral700,
    transition: "all 0.2s ease",
    "&:hover": {
      background: c.neutral50,
      color: c.primary600,
      paddingLeft: 18,
    },
  }),

  mainContent: (c: any) => ({
    flexGrow: 1,
    padding: c.isMobile ? "8px 12px 16px" : "12px 16px 20px",
    overflowX: "hidden",
    overflowY: "auto",
    position: "relative",
    zIndex: 1,
    "&::-webkit-scrollbar": {
      width: "6px",
    },
    "&::-webkit-scrollbar-track": {
      background: "transparent",
    },
    "&::-webkit-scrollbar-thumb": {
      background: `${c.primary500}40`,
      borderRadius: "10px",
      "&:hover": {
        background: `${c.primary500}60`,
      },
    },
  }),
});

const DashboardLayout: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const colors = useColors();
  const jssTheme = useMemo(() => ({ ...colors, isMobile, isSidebarOpen }), [colors, isMobile, isSidebarOpen]);
  const classes = useStyles(jssTheme);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthenticatedUser();
  const { isDark, setColorMode } = useTheme();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const mainContentRef = useRef<HTMLElement>(null);
  const glow1Ref = useRef<HTMLDivElement>(null);
  const glow2Ref = useRef<HTMLDivElement>(null);

  const breadcrumbs = useMemo(() => getBreadcrumbsFromUrl(location.pathname), [location.pathname]);

  const handleLogout = useCallback(() => {
    logout();
    navigate("/login");
  }, [logout, navigate]);

  const toggleTheme = useCallback(() => {
    setColorMode(isDark ? "light" : "dark");
  }, [isDark, setColorMode]);

  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) setIsSidebarOpen(false);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    if (isMobile) setIsSidebarOpen(false);
  }, [location.pathname, isMobile]);

  useEffect(() => {
    // These two glows sit behind every admin route and animate forever via
    // CSS keyframes — pausing them while the content area is actively
    // scrolling (resuming ~150ms after it settles) removes that standing
    // compositing cost during the exact moment scrolling would otherwise
    // feel janky, same fix already applied to portfolio-main's ambient
    // canvas/glow effects.
    const scrollEl = mainContentRef.current;
    if (!scrollEl) return;

    let scrollTimeout: ReturnType<typeof setTimeout> | 0 = 0;
    const setPaused = (paused: boolean) => {
      const state = paused ? "paused" : "running";
      if (glow1Ref.current) glow1Ref.current.style.animationPlayState = state;
      if (glow2Ref.current) glow2Ref.current.style.animationPlayState = state;
    };
    const handleScroll = () => {
      if (!scrollTimeout) setPaused(true);
      else clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        scrollTimeout = 0;
        if (!document.hidden) setPaused(false);
      }, 150);
    };
    const handleVisibility = () => setPaused(document.hidden);

    scrollEl.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      if (scrollTimeout) clearTimeout(scrollTimeout);
      scrollEl.removeEventListener("scroll", handleScroll);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  useEffect(() => {
    if (!isDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isDropdownOpen]);

  return (
    <AiProvider>
      <div className={classes.layoutWrapper}>
        <div className={classes.ambientGlow}>
          <div ref={glow1Ref} className={classes.glow1} />
          <div ref={glow2Ref} className={classes.glow2} />
        </div>

        <AnimatePresence>
          {isMobile && isSidebarOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0,0,0,0.3)",
                backdropFilter: "blur(2px)",
                zIndex: 150,
              }}
            />
          )}
        </AnimatePresence>

        <div className={classes.sidebarWrapper}>
          <Sidebar collapsed={false} />
        </div>

        <div className={classes.contentWrapper}>
          <header className={classes.header}>
            <div className={classes.headerLeft}>
              {isMobile && (
                <button
                  className={classes.iconButton}
                  onClick={() => setIsSidebarOpen(true)}
                  style={{ marginRight: 8 }}
                  title="Open Menu"
                >
                  <FiMenu size={20} />
                </button>
              )}
              <div className={classes.breadcrumbs}>
                <FiLayout size={16} style={{ color: colors.primary500 }} />
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  {breadcrumbs.map((crumb, index) => {
                    const isLast = index === breadcrumbs.length - 1;
                    return (
                      <React.Fragment key={crumb.path}>
                        {index > 0 && <span style={{ opacity: 0.3 }}>/</span>}
                        <span
                          className={`${classes.breadcrumbItem} ${isLast ? 'active' : ''}`}
                          onClick={() => !isLast && navigate(crumb.path)}
                        >
                          {crumb.label}
                        </span>
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

            </div>

            <div className={classes.headerRight}>
              <motion.button
                onClick={() => window.dispatchEvent(new CustomEvent("open-ai-copilot"))}
                title="AI Copilot (Ctrl+J)"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.96 }}
                className="flex items-center gap-1.5 rounded-xl font-semibold"
                style={{
                  padding: isMobile ? "6px" : "7px 12px",
                  fontSize: 12.5,
                  color: colors.primary700,
                  background: `linear-gradient(135deg, ${colors.primary500}16, ${(colors.secondary500 ?? colors.primary500)}16)`,
                  border: `1px solid ${colors.primary500}35`,
                  cursor: "pointer",
                }}
              >
                <AiSpark size={isMobile ? 16 : 15} />
                {!isMobile && <span>Copilot</span>}
                {!isMobile && (
                  <kbd className="text-[10px] font-bold px-1.5 py-0.5 rounded ml-0.5" style={{ background: `${colors.primary500}14`, color: colors.primary600 }}>
                    ⌘J
                  </kbd>
                )}
              </motion.button>
              {!isMobile && (
                <button
                  onClick={() => window.dispatchEvent(new Event("open-command-palette"))}
                  title="Command palette"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-colors"
                  style={{ border: `1px solid ${colors.neutral200}`, background: "transparent", color: colors.neutral400, cursor: "pointer" }}
                >
                  <span className="text-xs">Jump to…</span>
                  <kbd
                    className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                    style={{ background: colors.neutral100, color: colors.neutral500 }}
                  >
                    ⌘K
                  </kbd>
                </button>
              )}
              <button className={classes.iconButton} onClick={() => setIsSearchOpen(true)} title="Global Search">
                <FiSearch size={20} />
              </button>

              <button className={classes.iconButton} onClick={toggleTheme} title="Toggle Theme">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={isDark ? "dark" : "light"}
                    initial={{ opacity: 0, rotate: -90, scale: 0.5 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, rotate: 90, scale: 0.5 }}
                    transition={{ duration: 0.2 }}
                  >
                    {isDark ? <FiSun size={20} /> : <FiMoon size={20} />}
                  </motion.div>
                </AnimatePresence>
              </button>

              <NotificationBell />

              <div style={{ position: "relative" }} ref={dropdownRef}>
                <div
                  className={classes.userDropdownTrigger}
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                >
                  <div className={classes.userAvatar}>
                    {(user as any)?.profileImageUrl ? (
                      <img
                        src={getOptimizedImageUrl((user as any).profileImageUrl, { width: 80, height: 80 })}
                        alt=""
                        width={34}
                        height={34}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <span>{user?.fullName?.split(" ").map((n: string) => n[0]).join("") || "U"}</span>
                    )}
                  </div>
                  {!isMobile && (
                    <>
                      <span className={classes.userName}>{user?.fullName?.split(" ")[0]}</span>
                    </>
                  )}
                </div>

                <AnimatePresence>
                  {isDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: -10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: -10 }}
                      transition={{ type: "spring", stiffness: 300, damping: 25 }}
                      className={classes.dropdownMenu}
                    >
                      <div className={classes.dropdownHeader}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: colors.neutral800 }}>{user?.fullName}</div>
                        <div style={{ fontSize: 12, color: colors.neutral500 }}>{user?.email}</div>
                      </div>

                      <button className={classes.dropdownItem} onClick={() => navigate("/profile")}>
                        <FiUser size={16} />
                        My Profile
                      </button>

                      <button className={classes.dropdownItem} onClick={() => { window.location.href = "/settings"; }}>
                        <FiSettings size={16} />
                        Dashboard Settings
                      </button>

                      <div style={{ padding: "0 8px", margin: "4px 0" }}>
                        <div style={{ height: 1, background: `${colors.neutral200}40`, width: "100%" }} />
                      </div>

                      <button
                        className={classes.dropdownItem}
                        onClick={handleLogout}
                        style={{ color: colors.error600 }}
                      >
                        <FiLogOut size={16} />
                        Sign out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </header>

          <main ref={mainContentRef} className={classes.mainContent}>
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                style={{ minHeight: "100%" }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        <AnimatePresence>
          {isSearchOpen && <SearchPanel onClose={() => setIsSearchOpen(false)} />}
        </AnimatePresence>

        <CommandPalette />
        <AiCopilot />
      </div>
    </AiProvider>
  );
};

export default DashboardLayout;
