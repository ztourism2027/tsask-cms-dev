import { useMemo, useState, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  Search,
  X,
} from 'lucide-react';
import {
  exportToCsv,
  exportTourismSaskPdfReport,
  type ReportExportMeta,
} from '../../lib/reportExport';

export interface TsaskColumn<T> {
  key: string;
  header: string;
  accessor: (row: T) => string | number;
  render?: (row: T) => ReactNode;
  sortable?: boolean;
  align?: 'left' | 'right';
}

interface TsaskDataTableProps<T> {
  data: T[];
  columns: TsaskColumn<T>[];
  rowKey: (row: T) => string;
  searchPlaceholder?: string;
  exportFilename?: string;
  reportMeta?: ReportExportMeta;
  emptyMessage?: string;
  initialPageSize?: number;
}

const PAGE_SIZES = [5, 10, 15, 20, 50, -1] as const;

export function TsaskDataTable<T>({
  data,
  columns,
  rowKey,
  searchPlaceholder = 'Search table records...',
  exportFilename = 'tourism-saskatchewan-report',
  reportMeta,
  emptyMessage = 'No matching records found.',
  initialPageSize = 10,
}: TsaskDataTableProps<T>) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [pageSize, setPageSize] = useState<number>(initialPageSize);
  const [page, setPage] = useState(1);
  const [exportOpen, setExportOpen] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data;
    return data.filter((row) =>
      columns.some((col) => String(col.accessor(row) ?? '').toLowerCase().includes(q))
    );
  }, [data, columns, query]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return filtered;
    return [...filtered].sort((a, b) => {
      const av = col.accessor(a);
      const bv = col.accessor(b);
      let cmp = 0;
      if (typeof av === 'number' && typeof bv === 'number') {
        cmp = av - bv;
      } else {
        cmp = String(av ?? '').localeCompare(String(bv ?? ''), undefined, { numeric: true });
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filtered, columns, sortKey, sortDir]);

  const effectiveSize = pageSize === -1 ? Math.max(1, sorted.length) : pageSize;
  const totalPages = Math.max(1, Math.ceil(sorted.length / effectiveSize));
  const safePage = Math.min(page, totalPages);
  const visible = sorted.slice((safePage - 1) * effectiveSize, safePage * effectiveSize);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  const handleCsv = () => {
    const headers = columns.map((c) => c.header);
    const rows = sorted.map((r) => columns.map((c) => c.accessor(r)));
    exportToCsv(exportFilename, headers, rows);
    setExportOpen(false);
  };

  const handlePdf = () => {
    const headers = columns.map((c) => c.header);
    const rows = sorted.map((r) => columns.map((c) => c.accessor(r)));
    exportTourismSaskPdfReport(exportFilename, headers, rows, reportMeta || { title: exportFilename });
    setExportOpen(false);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-[#273E54] dark:bg-[#132232]">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-[#273E54]">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-[#00558C] focus:outline-none dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <span>Rows:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
            >
              {PAGE_SIZES.map((sz) => (
                <option key={sz} value={sz}>
                  {sz === -1 ? 'All' : sz}
                </option>
              ))}
            </select>
          </label>

          <div className="relative">
            <button
              type="button"
              onClick={() => setExportOpen((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#046A38] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#03552d]"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>
            {exportOpen && (
              <div className="absolute right-0 z-30 mt-1.5 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-[#273E54] dark:bg-[#1A2D40]">
                <button
                  type="button"
                  onClick={handleCsv}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-[#132232]"
                >
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={handlePdf}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-[#132232]"
                >
                  <FileText className="h-4 w-4 text-[#00558C] dark:text-[#41B6E6]" />
                  Export PDF Report
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportOpen(false);
                    setPrintModalOpen(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-[#132232]"
                >
                  <Printer className="h-4 w-4 text-slate-600 dark:text-slate-300" />
                  Print View
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-slate-200 bg-[#F8F9FA] text-xs font-bold uppercase tracking-wider text-slate-600 dark:border-[#273E54] dark:bg-[#0D1824] dark:text-slate-300">
            <tr>
              {columns.map((col) => {
                const canSort = col.sortable !== false;
                const active = sortKey === col.key;
                return (
                  <th key={col.key} className={`px-4 py-3 ${col.align === 'right' ? 'text-right' : ''}`}>
                    {canSort ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className="inline-flex items-center gap-1 font-bold hover:text-[#00558C] dark:hover:text-[#41B6E6]"
                      >
                        <span>{col.header}</span>
                        {active ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-[#273E54]">
            {visible.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              visible.map((row) => (
                <tr key={rowKey(row)} className="hover:bg-[#ECF8FD]/50 dark:hover:bg-[#1A2D40]/60">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 text-slate-700 dark:text-slate-200 ${
                        col.align === 'right' ? 'text-right' : ''
                      }`}
                    >
                      {col.render ? col.render(row) : String(col.accessor(row) ?? '')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer Pagination */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-xs text-slate-600 dark:border-[#273E54] dark:text-slate-300">
        <span>
          Showing <strong>{visible.length}</strong> of <strong>{sorted.length}</strong> records
        </span>
        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(safePage - 1)}
              className="rounded border border-slate-300 px-2.5 py-1 font-semibold disabled:opacity-40 dark:border-[#273E54]"
            >
              Prev
            </button>
            <span className="px-2 font-semibold">
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage(safePage + 1)}
              className="rounded border border-slate-300 px-2.5 py-1 font-semibold disabled:opacity-40 dark:border-[#273E54]"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Print Modal */}
      {printModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="ts-print-sheet max-h-[90vh] w-full max-w-5xl overflow-auto rounded-xl bg-white p-6 text-slate-900 shadow-2xl">
            <div className="no-print mb-4 flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-bold text-[#003457]">Print Report Preview</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#046A38] px-4 py-1.5 text-xs font-bold text-white"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => setPrintModalOpen(false)}
                  className="rounded-lg border p-1.5 text-slate-600 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="mb-4 rounded-lg bg-[#046A38] p-4 text-white">
              <p className="text-[11px] font-bold uppercase tracking-widest">Tourism Saskatchewan</p>
              <h2 className="text-lg font-extrabold">{reportMeta?.title || exportFilename}</h2>
              {reportMeta?.subtitle && <p className="text-xs text-emerald-100">{reportMeta.subtitle}</p>}
            </div>
            <table className="w-full border-collapse border border-slate-300 text-xs">
              <thead className="bg-slate-100">
                <tr>
                  {columns.map((c) => (
                    <th key={c.key} className="border border-slate-300 px-2.5 py-2 text-left font-bold">
                      {c.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((row) => (
                  <tr key={rowKey(row)}>
                    {columns.map((c) => (
                      <td key={c.key} className="border border-slate-300 px-2.5 py-1.5">
                        {String(c.accessor(row) ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
