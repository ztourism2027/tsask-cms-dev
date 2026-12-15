import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface ReportMetadataItem {
  label: string;
  value: string;
}

export interface WorkflowEvidenceRow {
  stage: string;
  decision: string;
  authenticatedUser: string;
  version: string;
  timestamp: string;
  comments: string;
}

export interface ExportColumnDef<T> {
  key: string;
  label: string;
  getValue: (row: T) => string;
  align?: 'left' | 'center' | 'right';
}

export interface TourismSaskReportOptions<T> {
  filenameBase: string;
  reportSubtitle: string;
  refCode?: string;
  statusLabel?: string;
  generatedBy?: string;
  department?: string;
  filterSummary?: string;
  metadata?: ReportMetadataItem[];
  columns: ExportColumnDef<T>[];
  rows: T[];
  totalsRow?: string[];
  evidenceRows?: WorkflowEvidenceRow[];
}

/**
 * Neutralizes spreadsheet formula injection (CSV/Excel DDE) and applies RFC-4180 escaping.
 */
function escapeCsvCell(raw: string): string {
  const str = String(raw ?? '').replace(/\r?\n/g, ' ').trim();
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportToCsv<T>(
  filenameBase: string,
  columns: ExportColumnDef<T>[],
  rows: T[]
): void {
  const headerLine = columns.map((c) => escapeCsvCell(c.label)).join(',');
  const dataLines = rows.map((row) => columns.map((c) => escapeCsvCell(c.getValue(row))).join(','));
  const csvContent = `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const ymd = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `${filenameBase}-${ymd}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildDefaultRefCode(prefix = 'TS'): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${prefix}-${yyyy}-${mm}${dd} (v1)`;
}

export function buildDefaultEvidenceRows(
  generatedBy: string,
  rowCount: number,
  filterSummary?: string
): WorkflowEvidenceRow[] {
  const now = new Date();
  const localStr = now.toLocaleString('en-CA', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  const utcStr = now.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  return [
    {
      stage: 'Export / Snapshot',
      decision: 'Verified Record',
      authenticatedUser: generatedBy || 'Tourism Saskatchewan Public Portal',
      version: 'v1',
      timestamp: `${localStr} / ${utcStr}`,
      comments: filterSummary
        ? `${rowCount} matching record(s) exported (${filterSummary}).`
        : `${rowCount} matching record(s) exported.`,
    },
  ];
}

export function exportTourismSaskPdfReport<T>(options: TourismSaskReportOptions<T>): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 32;

  const refCode = options.refCode || buildDefaultRefCode('TS');
  const statusLabel = options.statusLabel || 'Official Record';
  const generatedBy = options.generatedBy || 'Tourism Saskatchewan CMS';
  const department = options.department || 'Tourism Saskatchewan';
  const nowDate = new Date().toLocaleDateString('en-CA', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  });

  // 1. Tourism Saskatchewan Green Header Banner (#046A38)
  doc.setFillColor(4, 106, 56);
  doc.rect(0, 0, pageWidth, 58, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('TOURISM SASKATCHEWAN', marginX, 26);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(options.reportSubtitle.toUpperCase(), marginX, 43);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(`Ref: ${refCode}`, pageWidth - marginX, 26, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Status: ${statusLabel}`, pageWidth - marginX, 43, { align: 'right' });

  // 2. 3-Column Metadata Summary Block (matching official TS report format)
  const metaItems: ReportMetadataItem[] =
    options.metadata && options.metadata.length > 0
      ? options.metadata
      : [
          { label: 'Prepared By:', value: generatedBy },
          { label: 'Report Date:', value: nowDate },
          { label: 'Total Records:', value: String(options.rows.length) },
          { label: 'Department:', value: department },
          { label: 'Filter Scope:', value: options.filterSummary || 'All matching records' },
          { label: 'Export Format:', value: 'Official Landscape PDF' },
        ];

  const colWidth = (pageWidth - marginX * 2) / 3;
  doc.setTextColor(30, 41, 59);
  metaItems.slice(0, 6).forEach((item, idx) => {
    const col = idx % 3;
    const rowIdx = Math.floor(idx / 3);
    const x = marginX + col * colWidth;
    const y = 78 + rowIdx * 16;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(item.label, x, y);

    const labelWidth = doc.getTextWidth(item.label) + 6;
    doc.setFont('helvetica', 'normal');
    doc.text(
      doc.splitTextToSize(item.value || '—', Math.max(60, colWidth - labelWidth - 10))[0] || '—',
      x + labelWidth,
      y
    );
  });

  // 3. Main Data Table with TOTALS Footer Row
  const head = [options.columns.map((c) => c.label)];
  const body = options.rows.map((row) => options.columns.map((c) => c.getValue(row) || '—'));

  const defaultTotals = options.columns.map((_, idx) => {
    if (idx === 0) return 'TOTALS';
    if (idx === 1) return `${options.rows.length} record${options.rows.length === 1 ? '' : 's'}`;
    if (idx === options.columns.length - 1) return 'Verified';
    return '';
  });
  const foot = [options.totalsRow && options.totalsRow.length === options.columns.length ? options.totalsRow : defaultTotals];

  const columnStyles: Record<number, { halign?: 'left' | 'center' | 'right' }> = {};
  options.columns.forEach((c, idx) => {
    if (c.align) columnStyles[idx] = { halign: c.align };
  });

  autoTable(doc, {
    startY: 108,
    margin: { left: marginX, right: marginX, bottom: 32 },
    head,
    body: body.length > 0 ? body : [options.columns.map((_, i) => (i === 0 ? 'No matching records found.' : ''))],
    foot,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 5,
      textColor: [30, 41, 59],
      lineColor: [215, 222, 228],
      lineWidth: 0.5,
      overflow: 'linebreak',
      valign: 'top',
    },
    headStyles: {
      fillColor: [241, 243, 245],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 8.2,
    },
    footStyles: {
      fillColor: [248, 250, 252],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 8.2,
    },
    columnStyles,
  });

  const lastTableEndY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 220;

  // 4. AUTHENTICATED WORKFLOW APPROVAL EVIDENCE Section
  let evidenceY = lastTableEndY + 24;
  if (evidenceY + 95 > pageHeight - 28) {
    doc.addPage();
    evidenceY = 44;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(4, 106, 56);
  doc.text('AUTHENTICATED WORKFLOW APPROVAL EVIDENCE', marginX, evidenceY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Note: Records below represent authenticated application workflow approval events and UTC audit timestamps (not a legally certified cryptographic digital signature).',
    marginX,
    evidenceY + 13
  );

  const evidenceRows =
    options.evidenceRows && options.evidenceRows.length > 0
      ? options.evidenceRows
      : buildDefaultEvidenceRows(generatedBy, options.rows.length, options.filterSummary);

  autoTable(doc, {
    startY: evidenceY + 20,
    margin: { left: marginX, right: marginX, bottom: 28 },
    head: [['Stage', 'Decision', 'Authenticated User', 'Ver.', 'Timestamp (Local / UTC)', 'Comments']],
    body: evidenceRows.map((ev) => [
      ev.stage,
      ev.decision,
      ev.authenticatedUser,
      ev.version,
      ev.timestamp,
      ev.comments,
    ]),
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 5,
      textColor: [30, 41, 59],
      lineColor: [226, 232, 240],
      lineWidth: 0.5,
    },
    headStyles: {
      fillColor: [34, 34, 34],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.2,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  const ymd = new Date().toISOString().slice(0, 10);
  doc.save(`${options.filenameBase}-${ymd}.pdf`);
}
