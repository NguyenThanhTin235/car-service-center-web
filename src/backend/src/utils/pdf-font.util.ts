import PDFDocument from 'pdfkit';
import fs from 'node:fs';
import path from 'node:path';

type PdfDocument = InstanceType<typeof PDFDocument>;

export interface VietnamesePdfFontRegistration {
  setRegular: () => PdfDocument;
  setBold: () => PdfDocument;
  safeText: (text: unknown) => string;
  isUnicodeSupported: boolean;
}

/** Register the bundled Arial fonts when available and gracefully fall back to built-in fonts. */
export function registerVietnameseFonts(doc: PdfDocument): VietnamesePdfFontRegistration {
  const bundledFontRegular = path.join(__dirname, '../../assets/fonts/Arial-Regular.ttf');
  const bundledFontBold = path.join(__dirname, '../../assets/fonts/Arial-Bold.ttf');
  const windowsFontRegular = 'C:/Windows/Fonts/arial.ttf';
  const windowsFontBold = 'C:/Windows/Fonts/arialbd.ttf';

  let fontRegular = 'Helvetica';
  let fontBold = 'Helvetica-Bold';
  let isUnicodeSupported = false;

  if (fs.existsSync(bundledFontRegular) && fs.existsSync(bundledFontBold)) {
    fontRegular = bundledFontRegular;
    fontBold = bundledFontBold;
    isUnicodeSupported = true;
  } else if (fs.existsSync(windowsFontRegular) && fs.existsSync(windowsFontBold)) {
    fontRegular = windowsFontRegular;
    fontBold = windowsFontBold;
    isUnicodeSupported = true;
  }

  if (isUnicodeSupported) {
    doc.registerFont('ReportFont', fontRegular);
    doc.registerFont('ReportFont-Bold', fontBold);
  }

  const safeText = (text: unknown): string => {
    if (text === null || text === undefined) return '';
    const value = String(text);
    if (isUnicodeSupported) return value;
    return value.normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D');
  };

  return {
    setRegular: () => isUnicodeSupported ? doc.font('ReportFont') : doc.font('Helvetica'),
    setBold: () => isUnicodeSupported ? doc.font('ReportFont-Bold') : doc.font('Helvetica-Bold'),
    safeText,
    isUnicodeSupported,
  };
}
