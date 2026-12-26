import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { api } from '../../lib/api';

/**
 * Chọn địa danh Việt Nam theo cơ cấu 2 cấp hiện hành (sau sáp nhập 07/2025):
 *   Tỉnh / Thành phố  ->  Phường / Xã   (không còn cấp Quận / Huyện)
 *
 * Dữ liệu lấy từ API nội bộ `/api/locations/*` (server proxy + cache provinces.open-api.vn).
 * Giá trị lưu vào form vẫn là tên địa danh (giống dữ liệu cũ) để tương thích với DB.
 */
export function AddressLocationFields({ province = '', ward = '', onChange, disabled = false }) {
  const [provinces, setProvinces] = useState([]);
  const [wards, setWards] = useState([]);
  const [loadingProvinces, setLoadingProvinces] = useState(true);
  const [loadingWards, setLoadingWards] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data } = await api.get('/locations/provinces');
        if (!alive) return;
        setProvinces(data.items || []);
      } catch {
        if (alive) setError('Không tải được danh sách tỉnh/thành phố. Vui lòng tải lại trang.');
      } finally {
        if (alive) setLoadingProvinces(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const provinceCode = useMemo(
    () => provinces.find((p) => p.name === province)?.code ?? null,
    [provinces, province]
  );

  useEffect(() => {
    if (!provinceCode) {
      setWards([]);
      return undefined;
    }
    let alive = true;
    setLoadingWards(true);
    setError('');
    (async () => {
      try {
        const { data } = await api.get(`/locations/provinces/${provinceCode}/wards`);
        if (!alive) return;
        setWards(data.items || []);
      } catch {
        if (alive) setError('Không tải được danh sách phường/xã. Vui lòng thử lại.');
      } finally {
        if (alive) setLoadingWards(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [provinceCode]);

  // Địa chỉ cũ có thể dùng tên tỉnh/phường trước sáp nhập -> vẫn hiển thị để không mất dữ liệu
  const legacyProvince = Boolean(province) && !loadingProvinces && !provinces.some((p) => p.name === province);
  const legacyWard = Boolean(ward) && !loadingWards && !wards.some((w) => w.name === ward);

  return (
    <>
      <div>
        <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Tỉnh / Thành phố *</label>
        <select
          required
          value={province}
          disabled={disabled || loadingProvinces}
          onChange={(e) => onChange({ province: e.target.value, ward: '', district: '' })}
          className="input-field"
        >
          <option value="">{loadingProvinces ? 'Đang tải...' : '-- Chọn Tỉnh / Thành phố --'}</option>
          {legacyProvince && <option value={province}>{province} (địa danh cũ)</option>}
          {provinces.map((p) => (
            <option key={p.code} value={p.name}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Phường / Xã *</label>
        <select
          required
          value={ward}
          disabled={disabled || !provinceCode || loadingWards}
          onChange={(e) => onChange({ province, ward: e.target.value, district: '' })}
          className="input-field"
        >
          <option value="">
            {!province
              ? '-- Chọn Tỉnh / Thành phố trước --'
              : loadingWards
                ? 'Đang tải...'
                : '-- Chọn Phường / Xã --'}
          </option>
          {legacyWard && <option value={ward}>{ward} (địa danh cũ)</option>}
          {wards.map((w) => (
            <option key={w.code} value={w.name}>
              {w.name}
            </option>
          ))}
        </select>
        {loadingWards && (
          <p className="mt-1 flex items-center gap-1 text-xs text-[var(--text-muted)]">
            <Loader2 className="h-3 w-3 animate-spin" /> Đang tải phường/xã...
          </p>
        )}
      </div>

      {error && <p className="text-xs font-medium text-rose-600 sm:col-span-2">{error}</p>}
    </>
  );
}
