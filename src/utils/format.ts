export const formatNumber = (value: number, decimals: number = 0): string => {
  if (value === undefined || value === null || isNaN(value)) return '0';
  return value.toLocaleString('vi-VN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
};

export const formatDate = (dateStr: string): string => {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return dateStr;
  }
};

export const formatAmount = (amount: number, unit: string | null): string => {
  if (amount === undefined || amount === null) return '0';
  const rounded = amount > 10 ? Math.round(amount) : parseFloat(amount.toFixed(1));
  const unitStr = unit ? ` ${unit}` : '';
  return `${formatNumber(rounded)}${unitStr}`;
};

export const formatDayName = (startDateStr: string, dayNum: number): string => {
  if (!startDateStr) return `Ngày ${dayNum}`;
  try {
    const date = new Date(startDateStr);
    date.setDate(date.getDate() + (dayNum - 1));
    const dayNames = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${dayNames[date.getDay()]}, ${day}/${month}/${year}`;
  } catch {
    return `Ngày ${dayNum}`;
  }
};
