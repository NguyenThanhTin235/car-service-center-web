/**
 * Phân tích chuỗi tiền tệ VNĐ người dùng nhập (hỗ trợ cả '1600000', '1.600.000', '1.600.000đ', '-50.000').
 * Trả về `null` nếu ô trống, `NaN` nếu không hợp lệ, hoặc giá trị số đã parse.
 */
export function parseVndMoneyInput(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/vnđ|vnd|đ|₫/gi, '')
    .replace(/\s+/g, '');

  if (cleaned === '') return null;

  if (/^-?\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    return Number(cleaned.replace(/\./g, ''));
  }

  if (/^-?\d{1,3}(,\d{3})+$/.test(cleaned)) {
    return Number(cleaned.replace(/,/g, ''));
  }

  const normalized = cleaned.replace(/,/g, '.');
  const num = Number(normalized);
  return Number.isFinite(num) ? num : Number.NaN;
}

/**
 * Phân tích chuỗi phần trăm người dùng nhập (hỗ trợ '-5', '-5%', '105%', '12,5').
 * Trả về `null` nếu ô trống, `NaN` nếu không hợp lệ, hoặc giá trị số đã parse.
 */
export function parsePercentInput(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/%/g, '')
    .replace(/\s+/g, '')
    .replace(/,/g, '.');

  if (cleaned === '') return null;

  const num = Number(cleaned);
  return Number.isFinite(num) ? num : Number.NaN;
}
