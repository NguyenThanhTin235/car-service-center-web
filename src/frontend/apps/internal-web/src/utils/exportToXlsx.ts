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
