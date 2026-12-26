// Danh mục địa danh Việt Nam (2 cấp: Tỉnh/Thành phố -> Phường/Xã) theo đơn vị hành chính sau sáp nhập 07/2025.
// Dữ liệu lấy từ https://provinces.open-api.vn (API v2), được cache trong bộ nhớ để tránh gọi lặp lại.

const API_BASE = 'https://provinces.open-api.vn/api/v2';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 giờ
const REQUEST_TIMEOUT_MS = 10000;

let provincesCache = { items: null, at: 0 };
const wardsCache = new Map(); // provinceCode -> { items, at }

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    const error = new Error(`Không lấy được dữ liệu địa danh (HTTP ${response.status}).`);
    error.statusCode = 502;
    throw error;
  }

  return response.json();
}

function toLocationError() {
  const error = new Error('Không tải được danh sách địa danh, vui lòng thử lại sau ít phút.');
  error.statusCode = 502;
  return error;
}

export async function getProvinces() {
  if (provincesCache.items && Date.now() - provincesCache.at < CACHE_TTL_MS) {
    return provincesCache.items;
  }

  let data;
  try {
    data = await fetchJson(`${API_BASE}/p/`);
  } catch (error) {
    if (error.statusCode) throw error;
    throw toLocationError();
  }

  const items = (Array.isArray(data) ? data : [])
    .map((p) => ({ code: p.code, name: p.name, type: p.division_type }))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'));

  provincesCache = { items, at: Date.now() };
  return items;
}

export async function getWards(provinceCode) {
  const code = Number(provinceCode);
  if (!Number.isInteger(code) || code <= 0) {
    const error = new Error('Mã tỉnh/thành phố không hợp lệ.');
    error.statusCode = 400;
    throw error;
  }

  const cached = wardsCache.get(code);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.items;
  }

  let data;
  try {
    data = await fetchJson(`${API_BASE}/p/${code}?depth=2`);
  } catch (error) {
    if (error.statusCode) throw error;
    throw toLocationError();
  }

  const items = (data?.wards || [])
    .map((w) => ({ code: w.code, name: w.name, type: w.division_type }))
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'));

  wardsCache.set(code, { items, at: Date.now() });
  return items;
}
