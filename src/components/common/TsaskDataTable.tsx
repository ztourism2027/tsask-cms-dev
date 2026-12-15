import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  Search,
  X,
} from 'lucide-react';
import {
  buildDefaultEvidenceRows,
  buildDefaultRefCode,
  exportToCsv,
  exportTourismSaskPdfReport,
  type ExportColumnDef,
  type ReportMetadataItem,
  type WorkflowEvidenceRow,
} from '../../lib/reportExport';

export interface TsaskDataTableColumn<T> {
  key: string;
  header: string;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  widthClass?: string;
  /** Plain-text extractor used for global search, sorting, CSV, PDF, and Print view */
  getTextValue: (row: T) => string;
  /** Optional custom numeric/date sort comparator value */
  getSortValue?: (row: T) => string | number;
  /** Optional rich React renderer for the on-screen DataTable cell */
  render?: (row: T) => React.ReactNode;
  /** Exclude action-only columns from CSV/PDF/Print exports */
  excludeFromExport?: boolean;
}

interface TsaskDataTableProps<T> {
  title: string;
  subtitle?: string;
  statusNotice?: {
    label: string;
    message: string;
  };
  searchLabel?: string;
  searchPlaceholder?: string;
  rows: T[];
  rowKey: (row: T) => string;
  columns: TsaskDataTableColumn<T>[];
  defaultSortKey?: string;
  defaultSortDir?: 'asc' | 'desc';
  defaultPageSize?: number | 'all';
  emptyMessage?: string;
  onRowClick?: (row: T) => void;
  selectedRowKey?: string | null;
  /** Report export configuration (Tourism Saskatchewan green PDF / CSV / Print view) */
  exportConfig: {
    filenameBase: string;
    reportSubtitle: string;
    refPrefix?: string;
    statusLabel?: string;
    generatedBy?: string;
    department?: string;
    filterSummary?: string;
    buildMetadata?: (matchingRows: T[], allRows: T[]) => ReportMetadataItem[];
    buildTotalsRow?: (matchingRows: T[], exportColumns: ExportColumnDef<T>[]) => string[];
    buildEvidenceRows?: (matchingRows: T[]) => WorkflowEvidenceRow[];
  };
  /** Optional extra toolbar controls placed cleanly beside the title */
  headerActions?: React.ReactNode;
}

const PAGE_SIZE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '5', label: '5' },
  { value: '10', label: '10' },
  { value: '15', label: '15' },
  { value: '20', label: '20' },
  { value: '50', label: '50' },
  { value: 'all', label: 'All' },
];

export default function TsaskDataTable<T>({
  title,
  subtitle,
  statusNotice,
  searchLabel = 'SEARCH ALL FIELDS',
  searchPlaceholder = 'Search by name, region, category, status, date...',
  rows,
  rowKey,
  columns,
  defaultSortKey,
  defaultSortDir = 'asc',
  defaultPageSize = 10,
  emptyMessage = 'No matching records found.',
  onRowClick,
  selectedRowKey,
  exportConfig,
  headerActions,
}: TsaskDataTableProps<T>) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState<string>(defaultSortKey || columns.find((c) => c.sortable !== false)?.key || '');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>(defaultSortDir);
  const [pageSize, setPageSize] = useState<string>(defaultPageSize === 'all' ? 'all' : String(defaultPageSize));
  const [page, setPage] = useState(1);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    if (exportMenuOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [exportMenuOpen]);

  // Filter across every searchable column
  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      columns.some((col) => {
        if (col.excludeFromExport && !col.sortable) return false;
        return col.getTextValue(row).toLowerCase().includes(q);
      })
    );
  }, [rows, columns, searchTerm]);

  // Sort all matching rows
  const sortedRows = useMemo(() => {
    if (!sortKey) return filteredRows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return filteredRows;
    const copy = [...filteredRows];
    copy.sort((a, b) => {
      const av = col.getSortValue ? col.getSortValue(a) : col.getTextValue(a);
      const bv = col.getSortValue ? col.getSortValue(b) : col.getTextValue(b);
      let cmp = 0;
      if (typeof av === 'number' && typeof bv === 'number') {
        cmp = av - bv;
      } else {
        cmp = String(av || '').localeCompare(String(bv || ''), undefined, { numeric: true, sensitivity: 'base' });
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [filteredRows, columns, sortKey, sortDir]);

  // Reset page when search or page size changes
  useEffect(() => {
    setPage(1);
  }, [searchTerm, pageSize, rows.length]);

  const numericPageSize = pageSize === 'all' ? Math.max(1, sortedRows.length) : Math.max(1, Number(pageSize) || 10);
  const totalPages = pageSize === 'all' ? 1 : Math.max(1, Math.ceil(sortedRows.length / numericPageSize));
  const safePage = Math.min(page, totalPages);

  const visibleRows = useMemo(() => {
    if (pageSize === 'all') return sortedRows;
    const start = (safePage - 1) * numericPageSize;
    return sortedRows.slice(start, start + numericPageSize);
  }, [sortedRows, pageSize, safePage, numericPageSize]);

  const startIdx = sortedRows.length === 0 ? 0 : (safePage - 1) * numericPageSize + 1;
  const endIdx = pageSize === 'all' ? sortedRows.length : Math.min(sortedRows.length, safePage * numericPageSize);

  const exportColumns = useMemo<ExportColumnDef<T>[]>(
    () =>
      columns
        .filter((c) => !c.excludeFromExport)
        .map((c) => ({
          key: c.key,
          label: c.header,
          getValue: c.getTextValue,
          align: c.align,
        })),
    [columns]
  );

  const activeFilterSummary = useMemo(() => {
    const parts: string[] = [];
    if (exportConfig.filterSummary) parts.push(exportConfig.filterSummary);
    if (searchTerm.trim()) parts.push(`Search: "${searchTerm.trim()}"`);
    return parts.join(' | ') || 'All matching records';
  }, [exportConfig.filterSummary, searchTerm]);

  const handleSort = (col: TsaskDataTableColumn<T>) => {
    if (col.sortable === false) return;
    if (sortKey === col.key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(col.key);
      setSortDir('asc');
    }
  };

  const handleCsvExport = () => {
    setExportMenuOpen(false);
    exportToCsv(exportConfig.filenameBase, exportColumns, sortedRows);
  };

  const handlePdfExport = () => {
    setExportMenuOpen(false);
    const metadata = exportConfig.buildMetadata
      ? exportConfig.buildMetadata(sortedRows, rows)
      : undefined;
    const totalsRow = exportConfig.buildTotalsRow
      ? exportConfig.buildTotalsRow(sortedRows, exportColumns)
      : undefined;
    const evidenceRows = exportConfig.buildEvidenceRows
      ? exportConfig.buildEvidenceRows(sortedRows)
      : undefined;

    exportTourismSaskPdfReport({
      filenameBase: exportConfig.filenameBase,
      reportSubtitle: exportConfig.reportSubtitle,
      refCode: buildDefaultRefCode(exportConfig.refPrefix || 'TS'),
      statusLabel: exportConfig.statusLabel || 'Official Export',
      generatedBy: exportConfig.generatedBy || 'Tourism Saskatchewan CMS',
      department: exportConfig.department || 'Tourism Saskatchewan',
      filterSummary: activeFilterSummary,
      metadata,
      columns: exportColumns,
      rows: sortedRows,
      totalsRow,
      evidenceRows,
    });
  };

  const handleOpenPrintView = () => {
    setExportMenuOpen(false);
    setPrintPreviewOpen(true);
  };

  // Pagination page numbers window
  const pageNumbers = useMemo(() => {
    const nums: Array<number | 'ellipsis'> = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) nums.push(i);
    } else {
      nums.push(1);
      if (safePage > 3) nums.push('ellipsis');
      const start = Math.max(2, safePage - 1);
      const end = Math.min(totalPages - 1, safePage + 1);
      for (let i = start; i <= end; i++) nums.push(i);
      if (safePage < totalPages - 2) nums.push('ellipsis');
      nums.push(totalPages);
    }
    return nums;
  }, [totalPages, safePage]);

  const printRefCode = useMemo(() => buildDefaultRefCode(exportConfig.refPrefix || 'TS'), [exportConfig.refPrefix, printPreviewOpen]);
  const printMetadata = useMemo(
    () =>
      exportConfig.buildMetadata
        ? exportConfig.buildMetadata(sortedRows, rows)
        : [
            { label: 'Prepared By:', value: exportConfig.generatedBy || 'Tourism Saskatchewan CMS' },
            {
              label: 'Report Date:',
              value: new Date().toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: '2-digit' }),
            },
            { label: 'Total Records:', value: String(sortedRows.length) },
            { label: 'Department:', value: exportConfig.department || 'Tourism Saskatchewan' },
            { label: 'Filter Scope:', value: activeFilterSummary },
            { label: 'Export Scope:', value: 'All matching rows' },
          ],
    [exportConfig, sortedRows, rows, activeFilterSummary]
  );
  const printTotalsRow = useMemo(
    () =>
      exportConfig.buildTotalsRow
        ? exportConfig.buildTotalsRow(sortedRows, exportColumns)
        : exportColumns.map((_, idx) =>
            idx === 0 ? 'TOTALS' : idx === 1 ? `${sortedRows.length} records` : idx === exportColumns.length - 1 ? 'Verified' : ''
          ),
    [exportConfig, sortedRows, exportColumns]
  );
  const printEvidenceRows = useMemo(
    () =>
      exportConfig.buildEvidenceRows
        ? exportConfig.buildEvidenceRows(sortedRows)
        : buildDefaultEvidenceRows(
            exportConfig.generatedBy || 'Tourism Saskatchewan CMS',
            sortedRows.length,
            activeFilterSummary
          ),
    [exportConfig, sortedRows, activeFilterSummary]
  );

  return (
    <>
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-visible">
        {/* Top Header */}
        <div className="px-5 pt-5 pb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {headerActions && <div className="flex items-center gap-2 flex-wrap">{headerActions}</div>}
        </div>

        {/* Optional Status Notice Banner (matches reference screenshot) */}
        {statusNotice && (
          <div className="mx-5 mb-4 px-4 py-2.5 rounded-lg bg-[#FDF8EC] border border-[#E8D5A3] text-xs text-slate-700 flex flex-wrap items-center gap-2">
            <span className="font-bold text-[#8A5A00]">{statusNotice.label}</span>
            <span>{statusNotice.message}</span>
          </div>
        )}

        {/* DataTable Search + Rows Per Page + Export Controls Bar */}
        <div className="mx-5 mb-0 bg-[#F8FAFC] border border-slate-200 border-b-0 rounded-t-xl px-4 py-3.5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            {/* Search All Fields */}
            <div className="flex-1 min-w-[240px]">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                {searchLabel}
              </label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#046A38] focus:ring-2 focus:ring-[#046A38]/15"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  disabled={!searchTerm}
                  className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-45 whitespace-nowrap"
                >
                  Clear search
                </button>
              </div>
            </div>

            {/* Results Count + Rows Per Page + Export Dropdown */}
            <div className="flex items-end gap-3 flex-wrap">
              <span className="text-xs font-medium text-slate-500 pb-2.5 whitespace-nowrap">
                {sortedRows.length} of {rows.length} results
              </span>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  ROWS PER PAGE
                </label>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(e.target.value)}
                  aria-label="Rows per page"
                  className="h-[38px] px-3 text-sm font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#046A38]"
                >
                  {PAGE_SIZE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Export Dropdown Trigger */}
              <div className="relative" ref={exportMenuRef}>
                <button
                  type="button"
                  onClick={() => setExportMenuOpen((prev) => !prev)}
                  aria-haspopup="menu"
                  aria-expanded={exportMenuOpen}
                  title="Export CSV, PDF Report, or Print View"
                  className="h-[38px] px-2.5 inline-flex items-center gap-1 bg-white border border-[#046A38]/40 text-[#046A38] hover:bg-[#046A38]/5 rounded-lg font-semibold text-xs shadow-xs"
                >
                  <Download className="w-4 h-4" />
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>

                {exportMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-1.5 w-60 bg-white border border-slate-200 rounded-xl shadow-xl z-40 py-1.5 text-left"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleCsvExport}
                      className="w-full px-4 py-2.5 text-sm text-slate-800 hover:bg-slate-50 flex items-center gap-2.5 font-medium"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-[#046A38]" />
                      CSV export
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handlePdfExport}
                      className="w-full px-4 py-2.5 text-sm text-slate-800 hover:bg-slate-50 flex items-center gap-2.5 font-medium"
                    >
                      <FileText className="w-4 h-4 text-[#046A38]" />
                      PDF report
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleOpenPrintView}
                      className="w-full px-4 py-2.5 text-sm text-slate-800 hover:bg-slate-50 flex items-center gap-2.5 font-medium"
                    >
                      <Printer className="w-4 h-4 text-[#046A38]" />
                      Print view
                    </button>
                    <div className="mt-1 pt-2 px-4 pb-1.5 border-t border-slate-100 text-[11px] text-slate-500">
                      Exports all matching rows, not only this page.
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Main Responsive Bordered Table */}
        <div className="mx-5 border border-slate-200 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-slate-200">
                {columns.map((col) => {
                  const isSorted = sortKey === col.key;
                  const canSort = col.sortable !== false;
                  return (
                    <th
                      key={col.key}
                      className={`px-4 py-3 text-[11px] font-bold uppercase tracking-wider border-r last:border-r-0 border-slate-200/80 select-none ${
                        isSorted ? 'text-[#046A38]' : 'text-slate-600'
                      } ${col.widthClass || ''}`}
                    >
                      {canSort ? (
                        <button
                          type="button"
                          onClick={() => handleSort(col)}
                          className="w-full flex items-center justify-between gap-2 text-left hover:text-[#046A38]"
                        >
                          <span>{col.header}</span>
                          {isSorted ? (
                            sortDir === 'asc' ? (
                              <ArrowUp className="w-3.5 h-3.5 shrink-0 text-[#046A38]" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5 shrink-0 text-[#046A38]" />
                            )
                          ) : (
                            <ArrowUpDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                          )}
                        </button>
                      ) : (
                        <span>{col.header}</span>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-slate-500">
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => {
                  const key = rowKey(row);
                  const isSelected = selectedRowKey != null && selectedRowKey === key;
                  return (
                    <tr
                      key={key}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={`transition-colors ${
                        onRowClick ? 'cursor-pointer' : ''
                      } ${isSelected ? 'bg-[#046A38]/8' : 'hover:bg-slate-50/90'}`}
                    >
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          className={`px-4 py-3 text-sm text-slate-800 border-r last:border-r-0 border-slate-100 align-top ${
                            col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                          }`}
                        >
                          {col.render ? col.render(row) : col.getTextValue(row) || '—'}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Bottom Pagination Footer Bar */}
        <div className="mx-5 mb-5 px-4 py-3 bg-[#F8FAFC] border border-t-0 border-slate-200 rounded-b-xl flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            Showing <span className="font-semibold text-slate-800">{startIdx}</span>–
            <span className="font-semibold text-slate-800">{endIdx}</span> of{' '}
            <span className="font-semibold text-slate-800">{sortedRows.length}</span> records
            {pageSize === 'all' && sortedRows.length > 0 && (
              <span className="ml-1.5 text-[#046A38] font-semibold">(Viewing All)</span>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1 || pageSize === 'all'}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-45"
            >
              Previous
            </button>

            {pageNumbers.map((num, idx) =>
              num === 'ellipsis' ? (
                <span key={`el-${idx}`} className="px-1.5 text-xs text-slate-400">
                  ...
                </span>
              ) : (
                <button
                  key={num}
                  type="button"
                  onClick={() => setPage(num)}
                  className={`min-w-[32px] h-8 px-2 text-xs font-bold rounded-lg border transition-colors ${
                    num === safePage
                      ? 'bg-[#046A38] text-white border-[#046A38] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {num}
                </button>
              )
            )}

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages || pageSize === 'all'}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-45"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Inline Tourism Saskatchewan Official Print Report Preview Modal */}
      {printPreviewOpen && (
        <div
          className="fixed inset-0 z-[100] bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto tsask-print-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Tourism Saskatchewan Official Report Print View"
        >
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden tsask-print-shell">
            {/* Non-printable action bar */}
            <div className="px-5 py-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-3 no-print">
              <div>
                <p className="text-sm font-bold text-slate-900">Tourism Saskatchewan Official Report — Print Preview</p>
                <p className="text-xs text-slate-500">
                  Formatted in Tourism Saskatchewan landscape layout ({sortedRows.length} matching records).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePdfExport}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-[#046A38]" /> Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-[#046A38] text-white hover:bg-[#03542C] inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" /> Print Report
                </button>
                <button
                  type="button"
                  onClick={() => setPrintPreviewOpen(false)}
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-200"
                  aria-label="Close print preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Printable Report Body (exact Tourism Saskatchewan theme) */}
            <div className="overflow-y-auto p-6 bg-white tsask-print-document">
              {/* Green Header Bar */}
              <div className="bg-[#046A38] text-white px-6 py-4 flex items-center justify-between gap-4 rounded-t-sm">
                <div>
                  <h1 className="text-xl font-extrabold tracking-wide">TOURISM SASKATCHEWAN</h1>
                  <p className="text-xs uppercase tracking-wider text-white/90 mt-0.5">
                    {exportConfig.reportSubtitle}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold">Ref: {printRefCode}</p>
                  <p className="text-xs text-white/90">Status: {exportConfig.statusLabel || 'Official Record'}</p>
                </div>
              </div>

              {/* 3-Column Metadata Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-2 px-1 py-4 text-xs text-slate-800 border-b border-slate-200">
                {printMetadata.slice(0, 6).map((item, idx) => (
                  <div key={idx} className="flex items-baseline gap-1.5">
                    <span className="font-bold text-slate-900 whitespace-nowrap">{item.label}</span>
                    <span className="text-slate-700 truncate">{item.value || '—'}</span>
                  </div>
                ))}
              </div>

              {/* Bordered Records Table with TOTALS Footer */}
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-[#F1F3F5]">
                      {exportColumns.map((c) => (
                        <th
                          key={c.key}
                          className="px-2.5 py-2 font-bold text-slate-900 border border-slate-300"
                        >
                          {c.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sortedRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={exportColumns.length}
                          className="px-3 py-6 text-center text-slate-500 border border-slate-300"
                        >
                          No matching records.
                        </td>
                      </tr>
                    ) : (
                      sortedRows.map((r) => (
                        <tr key={rowKey(r)} className="odd:bg-white even:bg-slate-50/40">
                          {exportColumns.map((c) => (
                            <td
                              key={c.key}
                              className="px-2.5 py-2 text-slate-800 border border-slate-300 align-top"
                            >
                              {c.getValue(r) || '—'}
                            </td>
                          ))}
                        </tr>
                      ))
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#F8FAFC] font-bold text-slate-900">
                      {printTotalsRow.map((val, idx) => (
                        <td key={idx} className="px-2.5 py-2 border border-slate-300">
                          {val}
                        </td>
                      ))}
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* AUTHENTICATED WORKFLOW APPROVAL EVIDENCE */}
              <div className="mt-7">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#046A38]">
                  AUTHENTICATED WORKFLOW APPROVAL EVIDENCE
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5 mb-2">
                  Note: Records below represent authenticated application workflow approval events and UTC audit
                  timestamps (not a legally certified cryptographic digital signature).
                </p>
                <table className="w-full text-left border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-[#222222] text-white">
                      <th className="px-2.5 py-2 font-semibold border border-slate-700">Stage</th>
                      <th className="px-2.5 py-2 font-semibold border border-slate-700">Decision</th>
                      <th className="px-2.5 py-2 font-semibold border border-slate-700">Authenticated User</th>
                      <th className="px-2.5 py-2 font-semibold border border-slate-700">Ver.</th>
                      <th className="px-2.5 py-2 font-semibold border border-slate-700">Timestamp (Local / UTC)</th>
                      <th className="px-2.5 py-2 font-semibold border border-slate-700">Comments</th>
                    </tr>
                  </thead>
                  <tbody>
                    {printEvidenceRows.map((ev, idx) => (
                      <tr key={idx} className="bg-slate-50/60">
                        <td className="px-2.5 py-2 border border-slate-300">{ev.stage}</td>
                        <td className="px-2.5 py-2 border border-slate-300">{ev.decision}</td>
                        <td className="px-2.5 py-2 border border-slate-300">{ev.authenticatedUser}</td>
                        <td className="px-2.5 py-2 border border-slate-300">{ev.version}</td>
                        <td className="px-2.5 py-2 border border-slate-300">{ev.timestamp}</td>
                        <td className="px-2.5 py-2 border border-slate-300">{ev.comments}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
