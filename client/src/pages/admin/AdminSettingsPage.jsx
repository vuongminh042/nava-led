import { useEffect, useState } from 'react';
import { Plus, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { useSettings } from '../../contexts/SettingsContext';
import { useRealtime } from '../../hooks/useRealtime';
import { ImageUploader } from '../../components/product/ImageUploader';

export function AdminSettingsPage() {
  const { settings, cloudinaryReady, reloadSettings } = useSettings();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  // Realtime: cài đặt cửa hàng/banner thay đổi (tab hoặc admin khác) -> đồng bộ lại form
  useRealtime(['settings'], reloadSettings);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/settings', {
        storeName: form.storeName,
        logo: form.logo || { url: '', publicId: '' },
        tagline: form.tagline,
        hotline: form.hotline,
        email: form.email,
        address: form.address,
        openingHours: form.openingHours,
        shippingFee: Number(form.shippingFee || 0),
        freeShippingThreshold: Number(form.freeShippingThreshold || 0),
        bankInfo: form.bankInfo,
        banners: form.banners || [],
      });
      await reloadSettings();
      toast.success('Đã lưu cài đặt cửa hàng');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const updateBanner = (idx, key, val) => {
    setForm((prev) => ({
      ...prev,
      banners: (prev.banners || []).map((b, i) => (i === idx ? { ...b, [key]: val } : b)),
    }));
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">Cài đặt cửa hàng & Banner</h1>
          <p className="text-sm text-[var(--text-muted)]">Cấu hình thông tin liên hệ, phí vận chuyển, VietQR và banner trang chủ</p>
        </div>

        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${cloudinaryReady ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400' : 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'}`}>
          {cloudinaryReady ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
          {cloudinaryReady ? '' : ''}
        </span>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* General */}
        <div className="surface rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold">Thông tin showroom</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Tên cửa hàng</label>
              <input value={form.storeName || ''} onChange={(e) => setForm({ ...form, storeName: e.target.value })} className="input-field" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-2 block text-xs font-medium text-[var(--text-secondary)]">Logo website</label>
              <ImageUploader
                images={form.logo || { url: '', publicId: '' }}
                onChange={(logo) => setForm({ ...form, logo })}
                folder="branding"
                multiple={false}
                previewFit="contain"
                label="Tải ảnh logo website lên"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Hotline</label>
              <input value={form.hotline || ''} onChange={(e) => setForm({ ...form, hotline: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Email</label>
              <input value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Giờ mở cửa</label>
              <input value={form.openingHours || ''} onChange={(e) => setForm({ ...form, openingHours: e.target.value })} className="input-field" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Địa chỉ</label>
              <input value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Slogan / Tagline</label>
              <input value={form.tagline || ''} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className="input-field" />
            </div>
          </div>
        </div>

        {/* Shipping & VietQR */}
        <div className="surface rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold">Vận chuyển & Tài khoản VietQR</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Phí vận chuyển mặc định (₫)</label>
              <input type="number" min="0" value={form.shippingFee ?? 30000} onChange={(e) => setForm({ ...form, shippingFee: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Ngưỡng miễn phí ship (₫)</label>
              <input type="number" min="0" value={form.freeShippingThreshold ?? 1000000} onChange={(e) => setForm({ ...form, freeShippingThreshold: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Mã ngân hàng (VietQR)</label>
              <input value={form.bankInfo?.bankId || ''} onChange={(e) => setForm({ ...form, bankInfo: { ...form.bankInfo, bankId: e.target.value } })} className="input-field" placeholder="VCB, MB, TCB..." />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Tên ngân hàng</label>
              <input value={form.bankInfo?.bankName || ''} onChange={(e) => setForm({ ...form, bankInfo: { ...form.bankInfo, bankName: e.target.value } })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Số tài khoản</label>
              <input value={form.bankInfo?.accountNo || ''} onChange={(e) => setForm({ ...form, bankInfo: { ...form.bankInfo, accountNo: e.target.value } })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Chủ tài khoản</label>
              <input value={form.bankInfo?.accountName || ''} onChange={(e) => setForm({ ...form, bankInfo: { ...form.bankInfo, accountName: e.target.value } })} className="input-field" />
            </div>
          </div>
        </div>

        {/* Banners */}
        <div className="surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Banner trang chủ</h2>
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  banners: [
                    ...(prev.banners || []),
                    {
                      title: 'Thắp sáng không gian sống theo cách riêng',
                      subtitle: 'Khám phá đèn LED hiện đại, đa dạng mẫu mã cùng giải pháp chiếu sáng phù hợp cho mọi không gian.',
                      badge: '',
                      ctaText: 'Xem ngay',
                      ctaLink: '/products',
                      image: { url: '', publicId: '' },
                      isActive: true,
                      sortOrder: (prev.banners?.length || 0) + 1,
                    },
                  ],
                }))
              }
              className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <Plus className="h-4 w-4" /> Thêm banner
            </button>
          </div>

          <div className="space-y-4">
            {(form.banners || []).map((b, idx) => (
              <div key={idx} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/40 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--text-muted)]">Banner #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, banners: prev.banners.filter((_, i) => i !== idx) }))}
                    className="inline-flex items-center gap-1 text-xs text-rose-600 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Xóa
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input value={b.title} onChange={(e) => updateBanner(idx, 'title', e.target.value)} placeholder="Tiêu đề" className="input-field py-1.5 text-xs" />
                  <input value={b.badge} onChange={(e) => updateBanner(idx, 'badge', e.target.value)} placeholder="Nhãn nhỏ (vd: Mới 2026)" className="input-field py-1.5 text-xs" />
                  <input value={b.subtitle} onChange={(e) => updateBanner(idx, 'subtitle', e.target.value)} placeholder="Mô tả ngắn" className="input-field py-1.5 text-xs sm:col-span-2" />
                  <input value={b.ctaText} onChange={(e) => updateBanner(idx, 'ctaText', e.target.value)} placeholder="Chữ trên nút" className="input-field py-1.5 text-xs" />
                  <input value={b.ctaLink} onChange={(e) => updateBanner(idx, 'ctaLink', e.target.value)} placeholder="Đường dẫn (vd: /products)" className="input-field py-1.5 text-xs" />
                </div>
                <ImageUploader
                  images={b.image || { url: '', publicId: '' }}
                  onChange={(image) => updateBanner(idx, 'image', image)}
                  folder="banners"
                  multiple={false}
                  label="Tải hình ảnh banner"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary rounded-xl px-6 py-3 text-sm font-semibold">
            {saving ? 'Đang lưu...' : 'Lưu tất cả cài đặt'}
          </button>
        </div>
      </form>
    </div>
  );
}
