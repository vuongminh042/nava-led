import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CreditCard, Truck, Ticket, MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import { useSettings } from '../../contexts/SettingsContext';
import { api, getErrorMessage } from '../../lib/api';
import { formatVND } from '../../lib/format';
import { Breadcrumbs } from '../../components/ui/Common';

export function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { user } = useAuth();
  const { settings } = useSettings();
  const location = useLocation();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    province: '',
    district: '',
    ward: '',
    street: '',
    note: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [couponInput, setCouponInput] = useState(location.state?.couponCode || '');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [discount, setDiscount] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      const defAddr = user.addresses?.find((a) => a.isDefault) || user.addresses?.[0];
      setForm((prev) => ({
        ...prev,
        fullName: defAddr?.fullName || user.name || '',
        phone: defAddr?.phone || user.phone || '',
        email: user.email || '',
        province: defAddr?.province || '',
        district: defAddr?.district || '',
        ward: defAddr?.ward || '',
        street: defAddr?.street || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    if (location.state?.couponCode && subtotal > 0) {
      api
        .post('/coupons/validate', { code: location.state.couponCode, subtotal })
        .then(({ data }) => {
          setAppliedCoupon(data.coupon);
          setDiscount(data.discount);
        })
        .catch(() => {});
    }
  }, [location.state?.couponCode, subtotal]);

  const shippingFee = subtotal >= (settings.freeShippingThreshold || 1000000) ? 0 : settings.shippingFee || 30000;
  const total = Math.max(0, subtotal - discount + shippingFee);

  const applySavedAddress = (addr) => {
    setForm((prev) => ({
      ...prev,
      fullName: addr.fullName,
      phone: addr.phone,
      province: addr.province,
      district: addr.district,
      ward: addr.ward,
      street: addr.street,
    }));
  };

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const { data } = await api.post('/coupons/validate', { code: couponInput.trim(), subtotal });
      setAppliedCoupon(data.coupon);
      setDiscount(data.discount);
      toast.success(`Đã áp dụng mã ${data.coupon.code}`);
    } catch (err) {
      setAppliedCoupon(null);
      setDiscount(0);
      toast.error(getErrorMessage(err));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!items.length) {
      toast.error('Giỏ hàng của bạn đang trống.');
      return;
    }
    if (!user) {
      toast.error('Vui lòng đăng nhập để đặt hàng.');
      navigate('/login');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/orders', {
        items: items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          quantity: i.quantity,
        })),
        shippingAddress: {
          fullName: form.fullName,
          phone: form.phone,
          email: form.email,
          province: form.province,
          district: form.district,
          ward: form.ward,
          street: form.street,
        },
        note: form.note,
        paymentMethod,
        couponCode: appliedCoupon?.code || '',
      });
      await clearCart();
      toast.success('Đặt hàng thành công!');
      navigate(`/order-success/${data.order.orderCode}`, { state: { order: data.order } });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Giỏ hàng của bạn đang trống</h1>
        <Link to="/products" className="btn-primary mt-5 inline-flex rounded-xl px-5 py-2.5 text-sm font-semibold">
          Chọn sản phẩm
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
      <Breadcrumbs items={[{ label: 'Giỏ hàng', to: '/cart' }, { label: 'Thanh toán' }]} />
      <h1 className="mb-5 text-xl font-extrabold text-[var(--text-primary)] sm:mb-6 sm:text-2xl">Thanh toán đơn hàng</h1>

      <form onSubmit={handleSubmit} className="grid gap-5 lg:grid-cols-[1fr_400px] lg:gap-6">
        <div className="space-y-6">
          {/* Saved addresses */}
          {user?.addresses?.length > 0 && (
            <div className="surface rounded-2xl p-5">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                <MapPin className="h-4 w-4 text-[var(--accent)]" />
                Chọn nhanh từ sổ địa chỉ
              </h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {user.addresses.map((addr) => (
                  <button
                    key={addr._id}
                    type="button"
                    onClick={() => applySavedAddress(addr)}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-muted)]/50 p-3 text-left text-xs transition hover:border-[var(--accent)]"
                  >
                    <div className="font-bold text-[var(--text-primary)]">
                      {addr.fullName} · {addr.phone}
                    </div>
                    <div className="mt-1 text-[var(--text-muted)]">
                      {addr.street}, {addr.ward}, {addr.district}, {addr.province}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Shipping Form */}
          <div className="surface rounded-2xl p-5 sm:p-6">
            <h2 className="mb-4 text-base font-bold text-[var(--text-primary)]">Thông tin người nhận</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Họ và tên *</label>
                <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Số điện thoại *</label>
                <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Email (tùy chọn)</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Tỉnh / Thành phố *</label>
                <input required value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Quận / Huyện *</label>
                <input required value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Phường / Xã *</label>
                <input required value={form.ward} onChange={(e) => setForm({ ...form, ward: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Số nhà, tên đường *</label>
                <input required value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} className="input-field" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Ghi chú đơn hàng</label>
                <textarea rows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="input-field" placeholder="Ví dụ: Giao giờ hành chính..." />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="surface rounded-2xl p-5 sm:p-6">
            <h2 className="mb-4 text-base font-bold text-[var(--text-primary)]">Phương thức thanh toán</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('COD')}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  paymentMethod === 'COD'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50 ring-1 ring-[var(--accent)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                <Truck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">Thanh toán khi nhận hàng (COD)</div>
                  <div className="mt-0.5 text-xs text-[var(--text-muted)]">Kiểm tra đèn trước khi thanh toán tiền mặt</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('VIETQR')}
                className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                  paymentMethod === 'VIETQR'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50 ring-1 ring-[var(--accent)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                <div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">Chuyển khoản VietQR</div>
                  <div className="mt-0.5 text-xs text-[var(--text-muted)]">Quét mã QR nhanh, tự điền số tiền & mã đơn</div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <aside className="surface h-fit rounded-2xl p-5 sm:p-6">
          <h2 className="mb-4 text-base font-bold text-[var(--text-primary)]">Đơn hàng của bạn</h2>
          <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={`${item.productId}-${item.variantId}`} className="flex gap-3">
                <img src={item.image} alt="" className="h-14 w-14 shrink-0 rounded-xl bg-[var(--bg-muted)] object-cover" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-[var(--text-primary)]">{item.name}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {item.lightColor} · {item.wattage} · {item.dimensions}
                  </div>
                  <div className="mt-0.5 flex justify-between text-xs">
                    <span className="text-[var(--text-muted)]">SL: {item.quantity}</span>
                    <span className="font-semibold text-[var(--text-primary)]">{formatVND(item.unitPrice * item.quantity)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex gap-2 border-t border-[var(--border-subtle)] pt-4">
            <div className="relative flex-1">
              <Ticket className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Mã giảm giá"
                className="input-field py-2 pl-9 text-xs uppercase"
              />
            </div>
            <button type="button" onClick={applyCoupon} className="btn-secondary rounded-xl px-3.5 text-xs font-semibold">
              Áp dụng
            </button>
          </div>

          <div className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-4 text-sm">
            <div className="flex justify-between text-[var(--text-secondary)]">
              <span>Tạm tính</span>
              <span>{formatVND(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                <span>Giảm giá ({appliedCoupon?.code})</span>
                <span>-{formatVND(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[var(--text-secondary)]">
              <span>Phí vận chuyển</span>
              <span>{shippingFee === 0 ? 'Miễn phí' : formatVND(shippingFee)}</span>
            </div>
            <div className="flex justify-between border-t border-[var(--border-subtle)] pt-3 text-base font-extrabold text-[var(--text-primary)]">
              <span>Tổng thanh toán</span>
              <span className="text-[var(--accent)]">{formatVND(total)}</span>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary mt-5 w-full rounded-xl py-3 text-sm font-semibold">
            {submitting ? 'Đang tạo đơn hàng...' : 'Xác nhận đặt hàng'}
          </button>
        </aside>
      </form>
    </div>
  );
}
