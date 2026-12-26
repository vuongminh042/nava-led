export function formatVND(amount = 0) {
  return `${Number(amount || 0).toLocaleString('vi-VN')}₫`;
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export const ORDER_STATUS = {
  pending: { label: 'Chờ xác nhận', className: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' },
  confirmed: { label: 'Đã xác nhận', className: 'bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300' },
  transit: { label: 'Đang vận chuyển', className: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300' },
  shipping: { label: 'Đang giao hàng', className: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300' },
  completed: { label: 'Hoàn thành', className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' },
  cancelled: { label: 'Đã hủy', className: 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300' },
};

export const PAYMENT_STATUS = {
  pending: { label: 'Chưa thanh toán', className: 'bg-stone-100 text-stone-700 dark:bg-slate-700/50 dark:text-slate-300' },
  paid: { label: 'Đã thanh toán', className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' },
  refunded: { label: 'Đã hoàn tiền', className: 'bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300' },
};

export function getLightColorSwatch(color = '') {
  const lower = color.toLowerCase();
  if (lower.includes('3 màu') || lower.includes('doi 3')) {
    return 'linear-gradient(135deg, #F59E0B 0%, #FEF3C7 50%, #BAE6FD 100%)';
  }
  if (lower.includes('vàng') || lower.includes('3000')) return '#FBBF24';
  if (lower.includes('trung tính') || lower.includes('4000')) return '#FEF08A';
  if (lower.includes('trắng') || lower.includes('6500')) return '#E0F2FE';
  return '#FDE68A';
}

// Ghép địa chỉ giao hàng, bỏ qua phần rỗng (địa chỉ mới không còn cấp huyện)
export function formatAddress(addr = {}) {
  return [addr.street, addr.ward, addr.district, addr.province]
    .filter((part) => part && String(part).trim())
    .join(', ');
}

export function getEffectivePrice(variant) {
  if (!variant) return 0;
  if (variant.salePrice && variant.salePrice > 0 && variant.salePrice < variant.price) {
    return variant.salePrice;
  }
  return variant.price || 0;
}

export function getDiscountPercent(price, salePrice) {
  if (!price || !salePrice || salePrice >= price) return 0;
  return Math.round(((price - salePrice) / price) * 100);
}
