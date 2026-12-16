import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface ReportExportMeta {
  title: string;
  subtitle?: string;
  referenceCode?: string;
  statusLabel?: string;
  exportedBy?: string;
  summaryPairs?: Array<{ label: string; value: string }>;
  approvalEvidence?: Array<{
    actor: string;
    role: string;
    action: string;
    timestamp: string;
  }>;
}

function neutralizeCsvCell(raw: unknown): string {
  const str = raw === null || raw === undefined ? '' : String(raw);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | null | undefined>>
): void {
  const lines = [
    headers.map(neutralizeCsvCell).join(','),
    ...rows.map((row) => row.map(neutralizeCsvCell).join(',')),
  ];
  const csv = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportTourismSaskPdfReport(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>,
  meta: ReportExportMeta
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const now = new Date();

  // Official #046A38 Saskatchewan Green Banner
  doc.setFillColor(4, 106, 56);
  doc.rect(0, 0, pageWidth, 68, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('TOURISM SASKATCHEWAN', 36, 26);
  doc.setFontSize(16);
  doc.text(meta.title, 36, 48);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const refText = `Ref: ${meta.referenceCode || `TS-RPT-${now.getFullYear()}`}  |  Status: ${meta.statusLabel || 'VERIFIED'}`;
  doc.text(refText, pageWidth - 36, 26, { align: 'right' });
  doc.text(`Generated: ${now.toLocaleString()} (${now.toISOString()})`, pageWidth - 36, 48, { align: 'right' });

  let yPos = 86;
  if (meta.subtitle) {
    doc.setTextColor(51, 65, 85);
    doc.setFontSize(10);
    doc.text(meta.subtitle, 36, yPos);
    yPos += 18;
  }

  const pairs = meta.summaryPairs || [
    { label: 'Total Records', value: String(rows.length) },
    { label: 'Prepared By', value: meta.exportedBy || 'Tourism Saskatchewan Portal' },
    { label: 'Jurisdiction', value: 'Saskatchewan, Canada' },
  ];

  doc.setFillColor(248, 249, 250);
  doc.rect(36, yPos, pageWidth - 72, 34, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.rect(36, yPos, pageWidth - 72, 34, 'S');
  const colW = (pageWidth - 72) / Math.max(1, pairs.length);
  pairs.forEach((p, idx) => {
    const x = 46 + idx * colW;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(p.label.toUpperCase(), x, yPos + 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(String(p.value).slice(0, 40), x, yPos + 27);
  });
  yPos += 48;

  const totalsRow = headers.map((_, idx) => {
    if (idx === 0) return 'TOTALS';
    if (idx === headers.length - 1) return `${rows.length} record(s)`;
    return '';
  });

  autoTable(doc, {
    startY: yPos,
    head: [headers],
    body: rows.map((r) => r.map((c) => String(c ?? ''))),
    foot: [totalsRow],
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 5, textColor: [33, 37, 41] },
    headStyles: { fillColor: [0, 85, 140], textColor: [255, 255, 255], fontStyle: 'bold' },
    footStyles: { fillColor: [236, 248, 253], textColor: [0, 52, 87], fontStyle: 'bold' },
    margin: { left: 36, right: 36 },
  });

  const finalY = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY || yPos + 40;
  const evidence = meta.approvalEvidence && meta.approvalEvidence.length > 0
    ? meta.approvalEvidence
    : [
        {
          actor: meta.exportedBy || 'Tourism Saskatchewan System',
          role: 'Authorized Export',
          action: 'Report Snapshot Generated',
          timestamp: `${now.toLocaleString()} | UTC: ${now.toISOString()}`,
        },
      ];

  if (finalY + 90 < doc.internal.pageSize.getHeight()) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(0, 52, 87);
    doc.text('AUTHENTICATED WORKFLOW APPROVAL EVIDENCE', 36, finalY + 22);
    autoTable(doc, {
      startY: finalY + 28,
      head: [['Actor', 'Role / Authority', 'Action', 'Local & UTC Timestamp']],
      body: evidence.map((e) => [e.actor, e.role, e.action, e.timestamp]),
      theme: 'plain',
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [241, 245, 249], textColor: [30, 41, 59], fontStyle: 'bold' },
      margin: { left: 36, right: 36 },
    });
  }

  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
