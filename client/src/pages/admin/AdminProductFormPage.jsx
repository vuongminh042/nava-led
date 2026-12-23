import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { api, getErrorMessage } from '../../lib/api';
import { ImageUploader } from '../../components/product/ImageUploader';
import { Spinner } from '../../components/ui/Common';
import { useRealtime } from '../../hooks/useRealtime';

const EMPTY_VARIANT = {
  sku: '',
  lightColor: 'Vàng 3000K',
  wattage: '9W',
  dimensions: 'Ø120 × 35 mm',
  price: 150000,
  salePrice: '',
  stock: 20,
};

export function AdminProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    shortDescription: '',
    description: '',
    category: '',
    brand: '',
    images: [],
    variants: [{ ...EMPTY_VARIANT }],
    isFeatured: false,
    isActive: true,
  });

  useEffect(() => {
    const loadOptions = () => {
      Promise.all([
        api.get('/categories?includeInactive=true'),
        api.get('/brands?includeInactive=true'),
      ]).then(([c, b]) => {
        setCategories(c.data.items || []);
        setBrands(b.data.items || []);
        if (!isEdit && c.data.items?.[0]) {
          setForm((prev) => (prev.category ? prev : { ...prev, category: c.data.items[0]._id }));
        }
      });
    };
    loadOptions();

    if (isEdit) {
      api
        .get(`/products/id/${id}`)
        .then(({ data }) => {
          const p = data.product;
          setForm({
            name: p.name,
            shortDescription: p.shortDescription || '',
            description: p.description || '',
            category: p.category?._id || p.category || '',
            brand: p.brand?._id || p.brand || '',
            images: p.images || [],
            variants: (p.variants || []).map((v) => ({
              _id: v._id,
              sku: v.sku,
              lightColor: v.lightColor,
              wattage: v.wattage,
              dimensions: v.dimensions,
              price: v.price,
              salePrice: v.salePrice ?? '',
              stock: v.stock,
              image: v.image || { url: '', publicId: '' },
            })),
            isFeatured: Boolean(p.isFeatured),
            isActive: Boolean(p.isActive),
          });
        })
        .finally(() => setLoading(false));
    }
  }, [id, isEdit]);

  // Realtime: refresh category/brand options when they change
  useRealtime(['categories', 'brands'], () => {
    Promise.all([
      api.get('/categories?includeInactive=true'),
      api.get('/brands?includeInactive=true'),
    ]).then(([c, b]) => {
      setCategories(c.data.items || []);
      setBrands(b.data.items || []);
    });
  });

  const updateVariant = (idx, key, val) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((v, i) => (i === idx ? { ...v, [key]: val } : v)),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        brand: form.brand || null,
        variants: form.variants.map((v) => ({
          ...v,
          price: Number(v.price),
          salePrice: v.salePrice === '' || v.salePrice === null ? null : Number(v.salePrice),
          stock: Number(v.stock),
        })),
      };
      if (isEdit) {
        await api.put(`/products/${id}`, payload);
        toast.success('Đã cập nhật sản phẩm');
      } else {
        await api.post('/products', payload);
        toast.success('Đã thêm sản phẩm mới');
      }
      navigate('/admin/products');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link to="/admin/products" className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--accent)]">
        <ArrowLeft className="h-4 w-4" /> Quay lại danh sách sản phẩm
      </Link>

      <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
        {isEdit ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm đèn LED mới'}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="surface rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[var(--text-primary)]">Thông tin cơ bản</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Tên sản phẩm *</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" placeholder="vd: Đèn LED Âm Trần Aura Viền Trắng" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Danh mục *</label>
              <select required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field">
                <option value="">-- Chọn danh mục --</option>
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Thương hiệu</label>
              <select value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="input-field">
                <option value="">Không chọn</option>
                {brands.map((b) => <option key={b._id} value={b._id}>{b.name}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Mô tả ngắn</label>
              <input value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} className="input-field" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Mô tả chi tiết</label>
              <textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />
            </div>
            <div className="flex flex-wrap gap-6 sm:col-span-2">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} className="accent-amber-600" />
                Sản phẩm nổi bật
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-amber-600" />
                Hiển thị trên cửa hàng
              </label>
            </div>
          </div>
        </div>

        {/* Cloudinary Images - Main product image (single only) */}
        <div className="surface rounded-2xl p-6 space-y-3">
          <h2 className="text-base font-bold text-[var(--text-primary)]">Hình ảnh đại diện sản phẩm</h2>
          <p className="text-xs text-[var(--text-muted)]">Chỉ upload 1 ảnh chính làm ảnh đại diện cho sản phẩm</p>
          <ImageUploader
            images={form.images[0] || { url: '', publicId: '' }}
            onChange={(img) =>
              setForm({
                ...form,
                images: img && img.url ? [{ url: img.url, publicId: img.publicId || '', alt: img.alt || '' }] : [],
              })
            }
            folder="products"
            multiple={false}
          />
        </div>

        {/* Product variants */}
        <div className="surface rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">Biến thể sản phẩm</h2>
              <p className="text-xs text-[var(--text-muted)]">Mỗi biến thể gồm: Mã SKU, Màu ánh sáng, Công suất, Kích thước, Giá & tồn kho, ảnh riêng</p>
            </div>
            <button
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, variants: [...prev.variants, { ...EMPTY_VARIANT }] }))}
              className="btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <Plus className="h-4 w-4" /> Thêm biến thể
            </button>
          </div>

          <div className="space-y-4">
            {form.variants.map((v, idx) => (
              <div key={idx} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/40 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-[var(--text-muted)]">Biến thể #{idx + 1}</span>
                  {form.variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, variants: prev.variants.filter((_, i) => i !== idx) }))}
                      className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Xóa
                    </button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">SKU *</label>
                    <input required value={v.sku} onChange={(e) => updateVariant(idx, 'sku', e.target.value)} className="input-field py-1.5 text-xs" placeholder="LED-01" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">Màu ánh sáng *</label>
                    <input required value={v.lightColor} onChange={(e) => updateVariant(idx, 'lightColor', e.target.value)} className="input-field py-1.5 text-xs" placeholder="Vàng 3000K / Đổi 3 màu" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">Công suất *</label>
                    <input required value={v.wattage} onChange={(e) => updateVariant(idx, 'wattage', e.target.value)} className="input-field py-1.5 text-xs" placeholder="7W / 9W / 12W" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">Kích thước *</label>
                    <input required value={v.dimensions} onChange={(e) => updateVariant(idx, 'dimensions', e.target.value)} className="input-field py-1.5 text-xs" placeholder="Ø110 × 35 mm" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">Giá gốc (₫) *</label>
                    <input required type="number" min="0" value={v.price} onChange={(e) => updateVariant(idx, 'price', e.target.value)} className="input-field py-1.5 text-xs" />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">Giá khuyến mãi (₫)</label>
                    <input type="number" min="0" value={v.salePrice} onChange={(e) => updateVariant(idx, 'salePrice', e.target.value)} className="input-field py-1.5 text-xs" placeholder="Để trống nếu không giảm" />
                  </div>
                  <div>
                    <label className="mb-1 flex items-center justify-between text-[11px] font-medium text-[var(--text-secondary)]">
                      Tồn kho *
                      {isEdit && v._id && (
                        <Link to="/admin/inventory" className="text-[var(--accent)] hover:underline">Quản lý tồn kho</Link>
                      )}
                    </label>
                    <input
                      required
                      type="number"
                      min="0"
                      value={v.stock}
                      disabled={isEdit && Boolean(v._id)}
                      onChange={(e) => updateVariant(idx, 'stock', e.target.value)}
                      className="input-field py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-60"
                    />
                    {isEdit && v._id && (
                      <p className="mt-1 text-[10px] text-[var(--text-muted)]">Thay đổi tồn kho được ghi lịch sử tại mục Tồn kho.</p>
                    )}
                  </div>
                </div>

                {/* Variant image upload - single image per variant */}
                <div className="mt-3 border-t border-[var(--border-subtle)] pt-3">
                  <label className="mb-1.5 block text-[11px] font-medium text-[var(--text-secondary)]">Hình ảnh biến thể</label>
                  <ImageUploader
                    images={v.image || { url: '', publicId: '' }}
                    onChange={(image) => updateVariant(idx, 'image', image)}
                    folder="products/variants"
                    multiple={false}
                    label="Tải ảnh biến thể lên"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Link to="/admin/products" className="btn-secondary rounded-xl px-5 py-2.5 text-sm font-medium">
            Hủy
          </Link>
          <button type="submit" disabled={saving} className="btn-primary rounded-xl px-6 py-2.5 text-sm font-semibold">
            {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Tạo sản phẩm'}
          </button>
        </div>
      </form>
    </div>
  );
}