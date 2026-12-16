import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useColors } from "../../../utils/types";
import Button from "../../atoms/Button/Button";
import { FiPlus, FiSearch, FiFilter, FiChevronUp, FiChevronDown, FiDownload, FiX } from "react-icons/fi";
import TextField from "../../atoms/TextField/TextField";
import { InputAdornment } from "@mui/material";
import { useIsMobile } from "../../../hooks/useIsMobile";
import { useCountUp } from "../../../hooks/useCountUp";
import { usePermissionHelper } from "../../../hooks/usePermissionHelper";
import { useDebounce } from "../../../utils/helper";
import { STAGGER, TILE, HOVER_LIFT, TOPLINE_DRAW } from "../../../utils/motion";
import { TileDecor } from "../Dashboard/shared/DashboardUI";

export interface ListingStat {
  label: string;
  value: number;
  icon?: React.ReactNode;
}

export interface BulkAction {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  variant?: "default" | "danger";
}

interface ListingShellProps {
  title: string;
  description?: string;
  count?: number | null;
  accentColor?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  addButtonLabel?: string;
  addButtonOnClick?: () => void;
  isAddButtonVisible?: boolean;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  filterContent?: React.ReactNode;
  stats?: ListingStat[];
  onExport?: () => void;
  exportLabel?: string;
  selectedCount?: number;
  onClearSelection?: () => void;
  bulkActions?: BulkAction[];
}

const StatChip: React.FC<{
  label: string;
  value: number;
  icon?: React.ReactNode;
  accentColor: string;
  colors: ReturnType<typeof useColors>;
}> = ({ label, value, icon, accentColor, colors }) => {
  const animatedValue = useCountUp(value);
  return (
    <div
      className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold border"
      style={{
        backgroundColor: `${accentColor}10`,
        borderColor: `${accentColor}25`,
        color: accentColor,
      }}
    >
      {icon && <span style={{ fontSize: 11 }}>{icon}</span>}
      <span className="font-black text-sm tabular-nums">{animatedValue}</span>
      <span style={{ color: colors.neutral500 }}>{label}</span>
    </div>
  );
};

/** Big headline number for the summary tile, same count-up as the chips. */
const SummaryCount: React.FC<{
  value: number;
  accent: string;
  colors: ReturnType<typeof useColors>;
}> = ({ value, accent, colors }) => {
  const animatedValue = useCountUp(value);
  return (
    <div>
      <div
        className="font-black uppercase"
        style={{ fontSize: 10, letterSpacing: "0.1em", color: colors.neutral500 }}
      >
        Total records
      </div>
      <div className="flex items-baseline gap-2 mt-1">
        <span
          className="font-black tabular-nums"
          style={{ fontSize: 40, lineHeight: 1, letterSpacing: "-0.03em", color: accent }}
        >
          {animatedValue}
        </span>
        <span className="text-xs" style={{ color: colors.neutral400 }}>
          {value === 0 ? "nothing added yet" : value === 1 ? "entry" : "entries"}
        </span>
      </div>
    </div>
  );
};

const ListingShell: React.FC<ListingShellProps> = ({
  title,
  description,
  count,
  accentColor,
  icon,
  children,
  addButtonLabel,
  addButtonOnClick,
  isAddButtonVisible = true,
  searchPlaceholder,
  searchValue,
  onSearchChange,
  filterContent,
  stats,
  onExport,
  exportLabel = "Export",
  selectedCount = 0,
  onClearSelection,
  bulkActions,
}) => {
  const colors = useColors();
  const isMobile = useIsMobile();
  const { canAdd } = usePermissionHelper();
  const [showFilters, setShowFilters] = useState(false);

  // The text field updates instantly (so typing feels responsive), but the
  // callback that actually drives each page's React Query queryKey/network
  // fetch is debounced — this one shared shell backs ~19 listing pages, and
  // none of them debounced search themselves, so every keystroke was firing
  // a full network request plus a full table recompute.
  const [localSearch, setLocalSearch] = useState(searchValue ?? "");
  useEffect(() => {
    setLocalSearch(searchValue ?? "");
  }, [searchValue]);
  const debouncedSearchChange = useDebounce((val: string) => onSearchChange?.(val), 400);
  const handleSearchInput = (val: string) => {
    setLocalSearch(val);
    debouncedSearchChange(val);
  };

  const cardShadow = "0 1px 3px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.03)";
  const accent = accentColor ?? colors.primary600;
  const tileStyle: React.CSSProperties = {
    background: colors.neutral0,
    border: `1.5px solid ${colors.neutral300}`,
    boxShadow: cardShadow,
  };

  const hasCount = count !== null && count !== undefined;
  const hasStats = !!stats && stats.length > 0;
  // The summary tile sits beside the header on wide screens; pages that pass
  // neither a count nor stats just get a full-width header tile.
  // On phones the summary tile would push the table a full screen down, so
  // the count falls back to a badge beside the title instead.
  const hasSummary = !isMobile && (hasCount || hasStats);
  const hasToolbar = !!(onSearchChange || filterContent);

  /* ─── Bento layout (lg+: 12-column grid) ───────────────────────────────
   *  ┌──────── Header (8) ────────┐┌─ Summary (4) ─┐
   *  ├──────────── Search / filters (12) ─────────┤
   *  ├──────────────── Table (12) ────────────────┤
   *  Below lg every tile stacks in DOM order. */
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      style={{ padding: isMobile ? "8px 4px 16px" : "16px 16px 24px", position: "relative", overflow: "hidden" }}
    >
      <div
        className="absolute pointer-events-none rounded-full"
        style={{
          top: "-20%", right: "-8%",
          width: "45vw", height: "45vw",
          background: `radial-gradient(circle, ${accent}, transparent)`,
          filter: "blur(120px)",
          opacity: 0.05,
          zIndex: 0,
        }}
      />
      <div
        className="absolute pointer-events-none rounded-full"
        style={{
          bottom: "-10%", left: "-5%",
          width: "30vw", height: "30vw",
          background: `radial-gradient(circle, ${colors.secondary500 ?? colors.neutral400}, transparent)`,
          filter: "blur(100px)",
          opacity: 0.04,
          zIndex: 0,
        }}
      />

      <motion.div
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-4 relative"
        style={{ zIndex: 1 }}
        variants={STAGGER}
        initial="hidden"
        animate="visible"
      >
        {/* ── Header tile ─────────────────────────── */}
        <motion.div
          variants={TILE}
          className={`rounded-2xl overflow-hidden flex flex-col relative ${hasSummary ? "lg:col-span-8" : "lg:col-span-12"}`}
          style={tileStyle}
        >
          <TileDecor accent={accent} />
          <motion.div
            {...TOPLINE_DRAW}
            style={{ ...TOPLINE_DRAW.style, height: 3, background: `linear-gradient(90deg, ${accent} 0%, ${accent}28 100%)`, position: "relative", zIndex: 1 }}
          />

          {selectedCount > 0 ? (
            <div
              className={`relative z-[1] flex-1 flex items-center justify-between gap-3 flex-wrap ${isMobile ? "px-3 py-3" : "px-6 py-5"}`}
              style={{ background: `${accent}0a` }}
            >
              <div className="flex items-center gap-2.5">
                <button
                  onClick={onClearSelection}
                  title="Clear selection"
                  className="flex items-center justify-center rounded-full shrink-0"
                  style={{ width: 28, height: 28, background: `${accent}18`, color: accent, border: "none", cursor: "pointer" }}
                >
                  <FiX size={14} />
                </button>
                <span className="text-sm font-bold tabular-nums" style={{ color: colors.neutral800 }}>
                  {selectedCount} selected
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {bulkActions?.map((action, idx) => (
                  <Button
                    key={idx}
                    label={action.label}
                    startIcon={action.icon}
                    onClick={action.onClick}
                    variant={action.variant === "danger" ? "dangerContained" : "tertiaryContained"}
                    size="extraSmall"
                    rounded={false}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className={`relative z-[1] flex-1 flex items-center justify-between gap-4 ${isMobile ? "px-3 py-3.5" : "px-6 py-5"}`}>
              <div className="flex items-center gap-4 min-w-0 flex-1">
                {icon && (
                  <div
                    className="flex items-center justify-center shrink-0 rounded-2xl"
                    style={{
                      width: isMobile ? 44 : 56,
                      height: isMobile ? 44 : 56,
                      background: `linear-gradient(135deg, ${accent}1f 0%, ${accent}0a 100%)`,
                      border: `1.5px solid ${accent}25`,
                      color: accent,
                      fontSize: isMobile ? 18 : 24,
                    }}
                  >
                    {icon}
                  </div>
                )}
                <div className="min-w-0">
                  <h1
                    className="font-black tracking-tight m-0"
                    style={{
                      fontSize: isMobile ? 18 : 26,
                      lineHeight: 1.15,
                      color: colors.neutral900,
                      letterSpacing: "-0.025em",
                    }}
                  >
                    {title}
                    {isMobile && hasCount && Number(count) > 0 && (
                      <span
                        className="text-xs font-bold px-2.5 py-0.5 rounded-full tabular-nums align-middle ml-2"
                        style={{ background: `${accent}12`, color: accent, border: `1.5px solid ${accent}25` }}
                      >
                        {count}
                      </span>
                    )}
                  </h1>
                  {description && (
                    <p className="text-xs sm:text-sm mt-1 m-0" style={{ color: colors.neutral500 }}>
                      {description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {onExport && (
                  <Button
                    label={isMobile ? undefined : exportLabel}
                    variant="tertiaryContained"
                    startIcon={<FiDownload />}
                    onClick={onExport}
                    size={isMobile ? "small" : "medium"}
                    style={
                      isMobile
                        ? { minWidth: 36, width: 36, height: 36, borderRadius: "50%", padding: 0, display: "flex", alignItems: "center", justifyContent: "center" }
                        : {}
                    }
                  />
                )}
                {isAddButtonVisible && canAdd && (
                  <Button
                    label={isMobile ? <FiPlus size={18} /> : addButtonLabel}
                    variant="primaryContained"
                    startIcon={isMobile ? undefined : <FiPlus />}
                    onClick={addButtonOnClick}
                    size={isMobile ? "small" : "medium"}
                    style={
                      isMobile
                        ? {
                            minWidth: 36,
                            width: 36,
                            height: 36,
                            borderRadius: "50%",
                            padding: 0,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }
                        : {}
                    }
                  />
                )}
              </div>
            </div>
          )}
        </motion.div>

        {/* ── Summary tile ────────────────────────── */}
        {hasSummary && (
          <motion.div variants={TILE} {...HOVER_LIFT} className="lg:col-span-4 rounded-2xl overflow-hidden relative" style={tileStyle}>
            {icon && (
              <motion.div
                className="absolute pointer-events-none"
                style={{ right: -10, bottom: -18, fontSize: 96, color: accent, lineHeight: 1 }}
                initial={{ opacity: 0, rotate: -14, scale: 0.8 }}
                animate={{ opacity: 0.07, rotate: 0, scale: 1 }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
              >
                {icon}
              </motion.div>
            )}
            <div className={`relative h-full flex flex-col justify-center ${isMobile ? "px-3 py-3" : "px-6 py-5"}`}>
              {hasCount && <SummaryCount value={Number(count)} accent={accent} colors={colors} />}
              {hasStats && (
                <div className={`flex flex-wrap gap-2 ${hasCount ? "mt-3" : ""}`}>
                  {stats!.map((stat, idx) => (
                    <StatChip
                      key={idx}
                      label={stat.label}
                      value={stat.value}
                      icon={stat.icon}
                      accentColor={accent}
                      colors={colors}
                    />
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {isMobile && hasStats && (
          <div className="flex flex-wrap gap-2">
            {stats!.map((stat, idx) => (
              <StatChip key={idx} label={stat.label} value={stat.value} icon={stat.icon} accentColor={accent} colors={colors} />
            ))}
          </div>
        )}

        {/* ── Search / filter tile ────────────────── */}
        {hasToolbar && (
          <motion.div variants={TILE} className={`lg:col-span-12 rounded-2xl ${isMobile ? "px-3 py-3" : "px-5 py-4"}`} style={tileStyle}>
            {isMobile ? (
              <div className="w-full">
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="w-full flex items-center justify-between p-3 rounded-lg transition-colors duration-200"
                  style={{
                    background: colors.neutral100,
                    color: colors.neutral800,
                    border: `1.5px solid ${colors.neutral300}`,
                    fontWeight: 500,
                    cursor: "pointer",
                  }}
                >
                  <span className="flex items-center gap-2">
                    <FiFilter size={18} style={{ color: colors.neutral500 }} />
                    <span>Filters</span>
                  </span>
                  <span className="transform transition-transform duration-200">
                    {showFilters ? <FiChevronUp size={18} /> : <FiChevronDown size={18} />}
                  </span>
                </button>
                {showFilters && (
                  <div className="space-y-3 pt-3">
                    {onSearchChange && (
                      <TextField
                        placeholder={searchPlaceholder ?? "Search..."}
                        value={localSearch}
                        onChange={(e) => handleSearchInput(e.target.value)}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start" className="pl-[11px]">
                              <FiSearch size={18} />
                            </InputAdornment>
                          ),
                        }}
                        fullWidth
                      />
                    )}
                    {filterContent}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3 flex-wrap">
                <span
                  className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.1em] shrink-0 mr-1"
                  style={{ color: colors.neutral400 }}
                >
                  <FiFilter size={11} /> Refine
                </span>
                {onSearchChange && (
                  <div className="w-full sm:w-72">
                    <TextField
                      placeholder={searchPlaceholder ?? "Search..."}
                      value={localSearch}
                      onChange={(e) => handleSearchInput(e.target.value)}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start" className="pl-[11px]">
                            <FiSearch size={18} />
                          </InputAdornment>
                        ),
                      }}
                      fullWidth
                    />
                  </div>
                )}
                {filterContent}
              </div>
            )}
          </motion.div>
        )}
      </motion.div>

      {/* ── Table tile ────────────────────────────── */}
      <motion.div
        className="rounded-2xl overflow-hidden relative"
        style={{ ...tileStyle, zIndex: 1 }}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.22 }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
};

export default ListingShell;
