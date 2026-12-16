import React, { useState, useEffect, useMemo } from "react";
import TablePagination from '@mui/material/TablePagination';
import { createUseStyles } from "react-jss";
import { useColors } from "../../../utils/types";
import { clsx } from "clsx";
import FirstPageIcon from '@mui/icons-material/FirstPage';
import KeyboardArrowLeft from '@mui/icons-material/KeyboardArrowLeft';
import KeyboardArrowRight from '@mui/icons-material/KeyboardArrowRight';
import LastPageIcon from '@mui/icons-material/LastPage';
import { IconButton } from '@mui/material';
import DateCell from "../../atoms/TableUtils/DateCell";
import CurrencyCell from "../../atoms/TableUtils/CurrencyCell";
import NumberCell from "../../atoms/TableUtils/NumberCell";
import StringCell from "../../atoms/TableUtils/StringCell";
import DateTimeCell from "../../atoms/TableUtils/DateTimeCell";
import Checkbox from "../../atoms/Checkbox/Checkbox";
import { FiChevronDown, FiChevronUp, FiInbox } from "react-icons/fi";

export interface Pagination {
  limit: number;
  isVisible: boolean;
  currentPage: number;
  total: number;
  handleChangePage?: (event: React.MouseEvent<HTMLButtonElement> | null, newPage: number) => void;
  handleChangeRowsPerPage?: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

export type ColumnType = "number" | "string" | "date" | "datetime" | "custom" | "currency";

export interface TableColumn {
  label: string;
  key: string;
  isSortable?: boolean;
  isFilterable?: boolean;
  component?: (props: any) => React.ReactNode;
  type: ColumnType;
  props: { [key: string]: any };
  align?: "left" | "center" | "right";
  width?: string | number;
  priority?: "high" | "medium" | "low";
  hideOnMobile?: boolean;
}

export interface TableSchema {
  id: number;
  title?: string;
  pagination: Pagination;
  sort?: {
    sortBy: "asc" | "desc";
    sortOn: string;
  };
  filter?: {
    [key: string]: any;
  };
  columns: TableColumn[];
  stickyHeader?: boolean;
  hover?: boolean;
  striped?: boolean;
  mobileView?: "cards" | "scroll" | "responsive";
  maxMobileColumns?: number;
}

export interface TableSelection {
  selectedIds: Set<string | number>;
  getRowId: (row: any[], index: number) => string | number;
  onToggle: (id: string | number) => void;
  onToggleAll: (ids: (string | number)[]) => void;
}

interface TableProps {
  schema: TableSchema;
  records: any[][];
  className?: string;
  isRounded?: boolean;
  isLoading?: boolean;
  onRowClick?: (row: any[]) => void;
  onRowSwipe?: (row: any[], direction: 'left' | 'right') => void;
  selection?: TableSelection;
}

const SKELETON_WIDTHS = [55, 75, 45, 65, 80, 40, 70, 50, 60, 35];

const useStyles = createUseStyles((colors: any) => ({
  // Every table renders inside ListingShell's table tile, which already draws the
  // border + rounded corners; a second border here read as a box inside a box.
  tableContainer: {
    overflow: 'hidden',
    backgroundColor: colors.neutral0 || 'white',
    transition: 'all 0.2s ease-in-out',
  },
  tableHeader: {
    backgroundColor: colors.primary50,
    color: colors.primary700,
    padding: '1rem 1.5rem',
    borderBottom: `1.5px solid ${colors.neutral300}`,
    '& h2': {
      margin: 0,
      fontSize: '1.25rem',
      fontWeight: 600,
    },
    '@media (max-width: 768px)': {
      padding: '0.75rem 1rem',
      '& h2': {
        fontSize: '1.125rem',
      },
    },
  },
  table: {
    width: '100%',
    borderCollapse: 'separate',
    borderSpacing: 0,
    '@media (max-width: 768px)': {
      fontSize: '0.875rem',
    },
  },
  tableHead: {
    background: colors.neutral50,
    '& th': {
      padding: '0.8rem 1.25rem',
      textAlign: 'left',
      fontWeight: 700,
      fontSize: '0.6875rem',
      textTransform: 'uppercase',
      letterSpacing: '0.08em',
      color: colors.neutral500,
      borderBottom: `1px solid ${colors.neutral200}`,
      whiteSpace: 'nowrap',
      '&:first-child': {
        borderTopLeftRadius: '0.5rem',
      },
      '&:last-child': {
        borderTopRightRadius: '0.5rem',
      },
      '@media (max-width: 768px)': {
        padding: '0.5rem 0.75rem',
        fontSize: '0.625rem',
      },
    },
  },
  tableBody: {
    '& tr': {
      transition: 'background-color 0.15s ease, box-shadow 0.15s ease',
      '&:hover': {
        backgroundColor: `${colors.primary500}08`,
        boxShadow: `inset 3px 0 0 ${colors.primary500}`,
      },
      '&:last-child td': {
        borderBottom: 'none',
        '&:first-child': {
          borderBottomLeftRadius: '0.5rem',
        },
        '&:last-child': {
          borderBottomRightRadius: '0.5rem',
        },
      },
      '@media (max-width: 768px)': {
        '&:hover': {
          backgroundColor: colors.neutral100,
          cursor: 'pointer',
        },
      },
    },
    '& td': {
      padding: '0.9rem 1.25rem',
      borderBottom: `1px solid ${colors.neutral100}`,
      color: colors.neutral700,
      fontSize: '0.875rem',
      lineHeight: '1.5',
      verticalAlign: 'middle',
      '@media (max-width: 768px)': {
        padding: '0.75rem',
        fontSize: '0.8125rem',
      },
    },
  },
  // Zebra rows in a neutral tint; the old primary-green tint competed with
  // the hover highlight and status chips.
  // Rows cascade in (CSS keyframes, so it's cheap even for 50-row pages);
  // skipped entirely for users with "Reduce motion" turned on.
  '@keyframes rowIn': {
    from: { opacity: 0, transform: 'translateY(6px)' },
    to: { opacity: 1, transform: 'translateY(0)' },
  },
  rowAnimated: {
    animation: '$rowIn 0.45s cubic-bezier(0.22, 1, 0.36, 1) both',
    '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
  },
  stripedRow: {
    backgroundColor: `${colors.neutral50}99`,
  },
  emptyState: {
    padding: '3rem 1.5rem',
    textAlign: 'center',
    color: colors.neutral400,
    fontSize: '0.9375rem',
    backgroundColor: colors.neutral0 || 'white',
    '@media (max-width: 768px)': {
      padding: '2rem 1rem',
      fontSize: '0.875rem',
    },
  },
  pagination: {
    backgroundColor: colors.neutral0 || 'white',
    borderTop: `1.5px solid ${colors.neutral300}`,
    padding: '0.15rem 1.0rem',
    display: 'flex',
    justifyContent: 'flex-end',
    '@media (max-width: 768px)': {
      padding: '0.5rem',
      flexDirection: 'column',
      gap: '0.5rem',
    },
    '& .MuiTablePagination-toolbar': {
      padding: 0,
      minHeight: 'auto',
      flexWrap: 'wrap',
      '& > *': {
        margin: '0.25rem',
        '@media (max-width: 768px)': {
          margin: '0.125rem',
        },
      },
    },
    '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': {
      margin: 0,
      fontSize: '0.75rem',
      color: colors.neutral700,
      '@media (max-width: 768px)': {
        textAlign: 'center',
      },
    },
    '& .MuiTablePagination-actions': {
      marginLeft: '0.5rem',
      '@media (max-width: 768px)': {
        marginLeft: 0,
        justifyContent: 'center',
      },
    },
    '& .MuiButtonBase-root': {
      color: colors.primary700,
      '&:hover': {
        backgroundColor: colors.primary100,
      },
      '&.Mui-disabled': {
        color: colors.neutral400,
      },
      '@media (max-width: 768px)': {
        padding: '0.25rem',
        minWidth: '2rem',
      },
    },
    '& .MuiTablePagination-select': {
      border: `1.5px solid ${colors.neutral300}`,
      borderRadius: '0.375rem',
      color: colors.neutral700,
      '@media (max-width: 768px)': {
        fontSize: '0.75rem',
      },
    },
  },
  mobileScrollContainer: {
    overflowX: 'auto',
    WebkitOverflowScrolling: 'touch',
    scrollbarWidth: 'none',
    msOverflowStyle: 'none',
    '&::-webkit-scrollbar': {
      display: 'none',
    },
    '@media (min-width: 769px)': {
      overflowX: 'visible',
    },
  },
  mobileCardContainer: {
    padding: '0.75rem',
    '@media (min-width: 769px)': {
      display: 'none',
    },
  },
  mobileCard: {
    backgroundColor: colors.neutral0 || 'white',
    borderRadius: '0.875rem',
    border: `1.5px solid ${colors.neutral300}`,
    padding: '0',
    marginBottom: '0.75rem',
    cursor: 'pointer',
    '&:last-child': {
      marginBottom: 0,
    },
  },
  mobileCardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '1rem',
    borderBottom: `1px solid ${colors.neutral100}`,
    cursor: 'pointer',
    userSelect: 'none',
  },
  mobileCardTitle: {
    fontWeight: 600,
    color: colors.primary700,
    fontSize: '0.875rem',
    flex: 1,
  },
  mobileCardValue: {
    color: colors.neutral800,
    fontSize: '0.8125rem',
    flex: 1,
    textAlign: 'right',
    display: 'flex',
    justifyContent: 'flex-end',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  mobileCardDropdownArrow: {
    display: 'flex',
    alignItems: 'center',
    color: colors.primary600,
    marginLeft: '8px',
  },
  mobileCardContent: {
    padding: '0',
    overflow: 'hidden',
  },
  mobileCardRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: '0.75rem 1rem',
    borderBottom: `1px solid ${colors.neutral50}`,
    '&:last-child': {
      borderBottom: 'none',
    },
  },
  mobileCardLabel: {
    fontWeight: 500,
    color: colors.neutral600,
    fontSize: '0.75rem',
    minWidth: '80px',
    marginRight: '0.5rem',
  },
  mobileCardActions: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '0.75rem 1rem',
    borderTop: `1px solid ${colors.neutral100}`,
  },
  desktopTable: {
    '@media (max-width: 768px)': {
      display: 'none',
    },
  },
  swipeIndicator: {
    position: 'absolute',
    top: '50%',
    transform: 'translateY(-50%)',
    width: '2rem',
    height: '2rem',
    borderRadius: '50%',
    backgroundColor: colors.primary500,
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '0.75rem',
    opacity: 0,
    transition: 'opacity 0.2s ease',
    pointerEvents: 'none',
  },
  swipeIndicatorLeft: {
    left: '0.5rem',
  },
  swipeIndicatorRight: {
    right: '0.5rem',
  },
  '@keyframes shimmer': {
    from: { backgroundPosition: '200% 0' },
    to:   { backgroundPosition: '-200% 0' },
  },
  skeletonCell: {
    height: 12,
    borderRadius: 6,
    background: `linear-gradient(90deg, ${colors.neutral100 || '#f0f0f0'} 25%, ${colors.neutral50 || '#fafafa'} 50%, ${colors.neutral100 || '#f0f0f0'} 75%)`,
    backgroundSize: '200% 100%',
    animation: '$shimmer 1.4s ease-in-out infinite',
  },
  skeletonCard: {
    backgroundColor: colors.neutral0 || 'white',
    borderRadius: '0.5rem',
    border: `1.5px solid ${colors.neutral200 || '#e0e5eb'}`,
    padding: '1rem',
    marginBottom: '0.75rem',
  },
  loadingOverlay: {
    pointerEvents: 'none',
    opacity: 0.6,
  },
}));

const EmptyState: React.FC<{ colors: any }> = ({ colors }) => (
  <div style={{ padding: "3rem 1.5rem", textAlign: "center" }}>
    <div
      style={{
        width: 52,
        height: 52,
        borderRadius: 16,
        background: `${colors.primary500}10`,
        border: `1px dashed ${colors.primary300}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        margin: "0 auto 1rem",
        color: colors.primary400,
      }}
    >
      <FiInbox size={22} />
    </div>
    <div style={{ fontSize: "0.9375rem", fontWeight: 600, color: colors.neutral600, marginBottom: 4 }}>
      No records found
    </div>
    <div style={{ fontSize: "0.8125rem", color: colors.neutral400 }}>
      Nothing here yet. Add your first item, or clear the search and filters above.
    </div>
  </div>
);

function TablePaginationActions(props: any) {
  const { count, page, rowsPerPage, onPageChange } = props;
  const colors = useColors();

  const handleFirstPageButtonClick = (event: any) => {
    onPageChange(event, 0);
  };

  const handleBackButtonClick = (event: any) => {
    onPageChange(event, page - 1);
  };

  const handleNextButtonClick = (event: any) => {
    onPageChange(event, page + 1);
  };

  const handleLastPageButtonClick = (event: any) => {
    onPageChange(event, Math.max(0, Math.ceil(count / rowsPerPage) - 1));
  };

  return (
    <div className="flex items-center justify-end">
      <IconButton
        onClick={handleFirstPageButtonClick}
        disabled={page === 0}
        style={{ color: colors.primary700 }}
      >
        <FirstPageIcon />
      </IconButton>
      <IconButton
        onClick={handleBackButtonClick}
        disabled={page === 0}
        style={{ color: colors.primary700 }}
      >
        <KeyboardArrowLeft />
      </IconButton>
      <IconButton
        onClick={handleNextButtonClick}
        disabled={page >= Math.ceil(count / rowsPerPage) - 1}
        style={{ color: colors.primary700 }}
      >
        <KeyboardArrowRight />
      </IconButton>
      <IconButton
        onClick={handleLastPageButtonClick}
        disabled={page >= Math.ceil(count / rowsPerPage) - 1}
        style={{ color: colors.primary700 }}
      >
        <LastPageIcon />
      </IconButton>
    </div>
  );
}

const TableV1: React.FC<TableProps> = ({
  schema,
  records,
  className,
  isLoading = false,
  onRowClick,
  selection,
}) => {
  const colors = useColors();
  // `{ theme: colors }` must stay referentially stable across renders that
  // don't actually change the theme — react-jss keys its dynamic-rule cache
  // off this object's identity, so a fresh literal here made TableV1 (used by
  // every listing page) regenerate its entire stylesheet — a real forced
  // style recalc, not just a wasted render — on every parent re-render (e.g.
  // every checkbox click when a `records`/`schema` prop is recreated).
  const stylesTheme = useMemo(() => ({ theme: colors }), [colors]);
  const classes = useStyles(stylesTheme);
  const [isMobile, setIsMobile] = useState(false);
  const [expandedCards, setExpandedCards] = useState<Set<number>>(new Set());

  const { total, isVisible, currentPage, limit, handleChangePage = () => { }, handleChangeRowsPerPage = () => { } } = schema.pagination;

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const toggleCardExpansion = (rowIndex: number) => {
    setExpandedCards(prev => {
      const newSet = new Set(prev);
      if (newSet.has(rowIndex)) {
        newSet.delete(rowIndex);
      } else {
        newSet.add(rowIndex);
      }
      return newSet;
    });
  };

  const getMobileColumns = () => {
    const maxColumns = schema.maxMobileColumns || 3;
    return schema.columns
      .filter(col => !col.hideOnMobile)
      .sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        const aPriority = priorityOrder[a.priority || 'medium'];
        const bPriority = priorityOrder[b.priority || 'medium'];
        return bPriority - aPriority;
      })
      .slice(0, maxColumns);
  };

  const centerColumns: number[] = [];
  schema.columns.forEach((col, index) => {
    if (["status", "action"].includes(col.key)) centerColumns.push(index);
  });

  const getCellView = (data: any, columnProps: TableColumn) => {
    const { type, component, props } = columnProps;

    if (type === "custom" && component) {
      return component({ value: data, ...props });
    }

    switch (type) {
      case "number": return <NumberCell data={data} props={props} />;
      case "date": return <DateCell data={data} props={props} />;
      case "datetime": return <DateTimeCell data={data} props={props} />;
      case "currency": return <CurrencyCell data={data} props={props} />;
      default: return React.isValidElement(data) ? data : <StringCell data={data} props={props} />;
    }
  };

  const mobileView = schema.mobileView || 'cards';
  const mobileColumns = getMobileColumns();

  const renderMobileCard = (row: any[], rowIndex: number) => {
    const primaryColumn = schema.columns.find(col => col.priority === 'high') || schema.columns[0];
    const primaryValue = getCellView(row[schema.columns.indexOf(primaryColumn)], primaryColumn);
    const isExpanded = expandedCards.has(rowIndex);
    const rowId = selection?.getRowId(row, rowIndex);
    const isSelected = rowId !== undefined && selection?.selectedIds.has(rowId);

    return (
      <div
        key={`${currentPage}-${rowIndex}`}
        className={clsx(classes.mobileCard, classes.rowAnimated)}
        style={{
          position: 'relative',
          animationDelay: `${Math.min(rowIndex, 10) * 45 + 80}ms`,
          ...(isSelected ? { backgroundColor: `${colors.primary500}0c` } : null),
        }}
      >
        <div
          className={classes.mobileCardHeader}
          onClick={() => toggleCardExpansion(rowIndex)}
          style={{ cursor: 'pointer', userSelect: 'none' }}
        >
          {selection && (
            <div onClick={(e) => e.stopPropagation()} style={{ marginRight: 4 }}>
              <Checkbox size="small" checked={!!isSelected} onChange={() => selection.onToggle(rowId!)} />
            </div>
          )}
          <div className={classes.mobileCardTitle}>
            {primaryColumn.label}
          </div>
          <div className={classes.mobileCardValue}>
            {primaryValue}
          </div>
          <div className={classes.mobileCardDropdownArrow}>
            <span
              style={{
                display: 'inline-block'
              }}
            >
              {isExpanded ? <FiChevronUp /> : <FiChevronDown />}
            </span>
          </div>
        </div>

        <div
          className={classes.mobileCardContent}
          style={{
            maxHeight: isExpanded ? '500px' : '0',
            opacity: isExpanded ? 1 : 0,
            padding: isExpanded ? '0 0 1rem 0' : '0',
            transition: 'all 0.3s ease'
          }}
        >
          {schema.columns.filter(col => col.key !== primaryColumn.key).map((col) => {
            const originalIndex = schema.columns.indexOf(col);
            return (
              <div key={col.key} className={classes.mobileCardRow}>
                <div className={classes.mobileCardLabel}>
                  {col.label}
                </div>
                <div className={classes.mobileCardValue}>
                  {getCellView(row[originalIndex], col)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className={clsx(classes.tableContainer, className, isLoading && classes.loadingOverlay)}>
      {schema.title && (
        <div className={classes.tableHeader}>
          <h2>{schema.title}</h2>
        </div>
      )}
      {isMobile && mobileView === 'cards' && (
        <div className={classes.mobileCardContainer}>
          {isLoading ? (
            Array.from({ length: schema.pagination.limit }, (_, i) => (
              <div key={`skeleton-card-${i}`} className={classes.skeletonCard}>
                {schema.columns.slice(0, 3).map((col, j) => (
                  <div key={col.key} style={{ marginBottom: j < 2 ? 12 : 0 }}>
                    <div className={classes.skeletonCell} style={{ width: '40%', marginBottom: 6, height: 10 }} />
                    <div className={classes.skeletonCell} style={{ width: `${SKELETON_WIDTHS[(i + j) % SKELETON_WIDTHS.length]}%` }} />
                  </div>
                ))}
              </div>
            ))
          ) : records.length === 0 ? (
            <EmptyState colors={colors} />
          ) : (
            records.map((row, rowIndex) => renderMobileCard(row, rowIndex))
          )}
        </div>
      )}
      {(!isMobile || mobileView === 'scroll' || mobileView === 'responsive') && (
        <div className={clsx(
          mobileView === 'scroll' && classes.mobileScrollContainer,
          mobileView === 'responsive' && isMobile && classes.mobileScrollContainer
        )}>
          <table className={clsx(classes.table, (!isMobile || mobileView !== 'cards') && classes.desktopTable)}>
            <thead className={classes.tableHead}>
              <tr>
                {selection && (
                  <th style={{ width: 44 }}>
                    <Checkbox
                      size="small"
                      checked={records.length > 0 && records.every((row, i) => selection.selectedIds.has(selection.getRowId(row, i)))}
                      indeterminate={records.some((row, i) => selection.selectedIds.has(selection.getRowId(row, i))) && !records.every((row, i) => selection.selectedIds.has(selection.getRowId(row, i)))}
                      onChange={() => selection.onToggleAll(records.map((row, i) => selection.getRowId(row, i)))}
                    />
                  </th>
                )}
                {(isMobile && mobileView !== 'cards' ? mobileColumns : schema.columns).map((col) => (
                  <th
                    key={col.key}
                    style={{
                      textAlign: col.align || 'left',
                      width: col.width || 'auto',
                    }}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className={classes.tableBody}>
              {isLoading ? (
                Array.from({ length: schema.pagination.limit }, (_, i) => (
                  <tr key={`skeleton-${i}`}>
                    {selection && <td><div className={classes.skeletonCell} style={{ width: 18, height: 18 }} /></td>}
                    {(isMobile && mobileView !== 'cards' ? mobileColumns : schema.columns).map((col, j) => (
                      <td key={col.key}>
                        <div
                          className={classes.skeletonCell}
                          style={{ width: `${SKELETON_WIDTHS[(i + j) % SKELETON_WIDTHS.length]}%` }}
                        />
                      </td>
                    ))}
                  </tr>
                ))
              ) : records.length === 0 ? (
                <tr>
                  <td
                    colSpan={(isMobile && mobileView !== 'cards' ? mobileColumns : schema.columns).length + (selection ? 1 : 0)}
                    className={classes.emptyState}
                  >
                    <EmptyState colors={colors} />
                  </td>
                </tr>
              ) : (
                records.map((row, rowIndex) => {
                  const rowId = selection?.getRowId(row, rowIndex);
                  const isSelected = rowId !== undefined && selection?.selectedIds.has(rowId);
                  return (
                    <tr
                      // page in the key so a page change replays the cascade
                      key={`${currentPage}-${rowIndex}`}
                      className={clsx(
                        classes.rowAnimated,
                        schema.striped && rowIndex % 2 === 0 && classes.stripedRow
                      )}
                      style={{
                        animationDelay: `${Math.min(rowIndex, 12) * 35 + 80}ms`,
                        ...(isSelected ? { backgroundColor: `${colors.primary500}0c` } : null),
                      }}
                      onClick={() => onRowClick?.(row)}
                    >
                      {selection && (
                        <td onClick={(e) => e.stopPropagation()}>
                          <Checkbox size="small" checked={!!isSelected} onChange={() => selection.onToggle(rowId!)} />
                        </td>
                      )}
                      {(isMobile && mobileView !== 'cards' ? mobileColumns : schema.columns).map((col) => {
                        const originalIndex = schema.columns.indexOf(col);
                        return (
                          <td
                            key={col.key}
                            style={{
                              textAlign: col.align || 'left',
                              ...(col.priority === 'high' && col.type !== 'custom'
                                ? { fontWeight: 600, color: colors.neutral900 }
                                : null),
                              ...(col.key === 'id' || col.label === 'Sr No.'
                                ? { color: colors.neutral400, width: 72, fontVariantNumeric: 'tabular-nums' }
                                : null),
                            }}
                          >
                            {getCellView(row[originalIndex], col)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {isVisible && (
        <div className={classes.pagination}>
          <TablePagination
            component="div"
            count={total}
            page={currentPage}
            onPageChange={handleChangePage}
            rowsPerPage={limit}
            onRowsPerPageChange={handleChangeRowsPerPage}
            rowsPerPageOptions={isMobile ? [5, 10, 25] : [5, 10, 25, 50]}
            labelRowsPerPage={isMobile ? "Rows:" : "Rows per page:"}
            ActionsComponent={TablePaginationActions}
            SelectProps={{
              MenuProps: {
                PaperProps: {
                  sx: {
                    backgroundColor: colors.neutral0,
                    color: colors.neutral800,
                    '& .MuiMenuItem-root': {
                      fontSize: '0.875rem',
                      '&:hover': {
                        backgroundColor: colors.neutral100,
                      },
                      '&.Mui-selected': {
                        backgroundColor: colors.primary50,
                        color: colors.primary700,
                        '&:hover': {
                          backgroundColor: colors.primary100,
                        },
                      },
                    },
                  },
                },
              },
            }}
            className="flex items-center justify-end"
          />
        </div>
      )}
    </div>
  );
};

export default React.memo(TableV1);