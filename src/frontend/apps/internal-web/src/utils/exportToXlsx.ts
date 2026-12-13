export interface ExportReportExcelOptions {
  sheetName: string;
  fileName: string;
  reportHeader: (string | number)[][];
  rows: Record<string, string | number | null | undefined>[];
  colWidths: number[];
  mergeHeaderToColIndex: number; // 0-based inclusive end column index for rows 1 & 2
  numericColIndices?: number[]; // 0-based column indices to apply #,##0 format on data rows
}

/**
 * Exports structured report data to an .xlsx file in the browser using ExcelJS.
 */
export async function exportReportToExcel(options: ExportReportExcelOptions): Promise<void> {
  const {
    sheetName,
    fileName,
    reportHeader,
    rows,
    colWidths,
    mergeHeaderToColIndex,
    numericColIndices = [],
  } = options;

  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(sheetName);

  // 1. Add report header rows (rows 1..N)
  for (const headerRow of reportHeader) {
    worksheet.addRow(headerRow);
  }

  // Merge title rows (row 1 & row 2, 1-based in ExcelJS)
  const endCol1Based = mergeHeaderToColIndex + 1;
  if (endCol1Based > 1) {
    worksheet.mergeCells(1, 1, 1, endCol1Based);
    worksheet.mergeCells(2, 1, 2, endCol1Based);
  }

  // 2. Add table column headers & data rows starting at row 7 (matching original origin: 'A7')
  while (worksheet.rowCount < 6) {
    worksheet.addRow([]);
  }

  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
  if (columns.length > 0) {
    const headerRow = worksheet.addRow(columns);
    headerRow.font = { bold: true };

    for (const item of rows) {
      const addedRow = worksheet.addRow(columns.map((col) => item[col] ?? ''));
      for (const colIdx0 of numericColIndices) {
        const cell = addedRow.getCell(colIdx0 + 1);
        if (typeof cell.value === 'number') {
          cell.numFmt = '#,##0';
        }
      }
    }
  }

  // 3. Apply column widths
  worksheet.columns = colWidths.map((wch) => ({ width: wch }));

  // 4. Write buffer and trigger browser download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  } finally {
    URL.revokeObjectURL(url);
  }
}


export interface ExportWorkbookColumn {
  key: string;
  label: string;
  format?: 'text' | 'currency' | 'number' | 'percent';
}

export interface ExportWorkbookSheet {
  name: string;
  title: string;
  columns: ExportWorkbookColumn[];
  rows: Array<Record<string, string | number | null>>;
}

export interface ExportWorkbookExcelOptions {
  fileName: string;
  workshopName: string;
  period: { startDate: string; endDate: string; timezone: string };
  sheets: ExportWorkbookSheet[];
  disclaimer?: string;
}

/** Create a styled multi-sheet manager workbook without changing the legacy one-sheet exporter. */
export async function exportWorkbookToExcel(options: ExportWorkbookExcelOptions): Promise<void> {
  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = options.workshopName;
  workbook.created = new Date();

  for (const source of options.sheets) {
    const sheetName = source.name.slice(0, 31) || 'BaoCao';
    const worksheet = workbook.addWorksheet(sheetName);
    const columnCount = Math.max(source.columns.length, 1);
    const lastColumn = Math.max(columnCount, 1);
    worksheet.mergeCells(1, 1, 1, lastColumn);
    worksheet.mergeCells(2, 1, 2, lastColumn);
    worksheet.mergeCells(3, 1, 3, lastColumn);
    worksheet.getCell(1, 1).value = source.title;
    worksheet.getCell(2, 1).value = options.workshopName;
    worksheet.getCell(3, 1).value = `Kỳ báo cáo: ${options.period.startDate} đến ${options.period.endDate} (${options.period.timezone})`;
    worksheet.getRow(1).font = { bold: true, size: 15, color: { argb: 'FF0F172A' } };
    worksheet.getRow(2).font = { bold: true, size: 10, color: { argb: 'FF1D4ED8' } };
    worksheet.getRow(3).font = { size: 9, color: { argb: 'FF475569' } };
    worksheet.addRow([]);

    const columns = source.columns.length ? source.columns : [{ key: 'message', label: 'Thông tin', format: 'text' as const }];
    const headerRow = worksheet.addRow(columns.map((column) => column.label));
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1D4ED8' } };
    headerRow.alignment = { vertical: 'middle', wrapText: true };
    headerRow.height = 26;
    worksheet.views = [{ state: 'frozen', ySplit: 5 }];
    worksheet.autoFilter = { from: { row: 5, column: 1 }, to: { row: 5, column: columns.length } };

    for (const row of source.rows) {
      const added = worksheet.addRow(columns.map((column) => row[column.key] ?? null));
      added.alignment = { vertical: 'middle' };
      columns.forEach((column, index) => {
        const cell = added.getCell(index + 1);
        if (typeof cell.value !== 'number') return;
        if (column.format === 'currency') cell.numFmt = '#,##0 "₫"';
        else if (column.format === 'percent') cell.numFmt = '0.0"%"';
        else if (column.format === 'number') cell.numFmt = Number.isInteger(cell.value) ? '#,##0' : '#,##0.##';
      });
    }

    const disclaimerRow = worksheet.addRow([]);
    disclaimerRow.getCell(1).value = options.disclaimer ?? 'Báo cáo quản trị nội bộ — Không có giá trị pháp lý thay thế hóa đơn/chứng từ kế toán.';
    worksheet.mergeCells(disclaimerRow.number, 1, disclaimerRow.number, lastColumn);
    disclaimerRow.font = { italic: true, size: 9, color: { argb: 'FF64748B' } };
    disclaimerRow.alignment = { wrapText: true };

    worksheet.columns = columns.map((column) => {
      const sampleValues = [column.label, ...source.rows.slice(0, 100).map((row) => row[column.key])];
      const maxLength = sampleValues.reduce<number>((max, value) => Math.max(max, String(value ?? '').length), 12);
      return { width: Math.min(42, Math.max(12, maxLength + 2)) };
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = options.fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
}
