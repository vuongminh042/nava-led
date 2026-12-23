export function buildVietQrUrl({ bankId, accountNo, accountName, amount, orderCode }) {
  if (!bankId || !accountNo) return '';
  const params = new URLSearchParams({
    amount: String(Math.round(amount || 0)),
    addInfo: `THANH TOAN ${orderCode || ''}`.trim(),
    accountName: accountName || '',
  });
  return `https://img.vietqr.io/image/${encodeURIComponent(bankId)}-${encodeURIComponent(accountNo)}-compact2.png?${params.toString()}`;
}
