import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Trash2, Minus, Plus, ArrowRight, Ticket } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCart } from '../../contexts/CartContext';
import { useSettings } from '../../contexts/SettingsContext';
import { api, getErrorMessage } from '../../lib/api';
import { formatVND } from '../../lib/format';
import { Breadcrumbs, EmptyState } from '../../components/ui/Common';

export function CartPage() {
  const { items, subtotal, updateQuantity, removeItem } = useCart();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState(() => {
    try {
      return localStorage.getItem('selected-coupon') || '';
    } catch {
      return '';
    }
  });
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [discount, setDiscount] = useState(0);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const shippingFee = subtotal >= (settings.freeShippingThreshold || 1000000) ? 0 : settings.shippingFee || 30000;
  const total = Math.max(0, subtotal - discount + shippingFee);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCheckingCoupon(true);
    try {
      const { data } = await api.post('/coupons/validate', {
        code: couponInput.trim(),
        subtotal,
      });
      setAppliedCoupon(data.coupon);
      setDiscount(data.discount);
      toast.success(`Áp dụng mã ${data.coupon.code} thành công!`);
      try {
        localStorage.removeItem('selected-coupon');
      } catch {
        // ignore
      }
    } catch (err) {
      setAppliedCoupon(null);
      setDiscount(0);
      toast.error(getErrorMessage(err));
    } finally {
      setCheckingCoupon(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <Breadcrumbs items={[{ label: 'Giỏ hàng' }]} />
        <EmptyState
          icon={ShoppingCart}
          title="Giỏ hàng của bạn đang trống"
          description="Khám phá các mẫu đèn LED âm trần, rọi ray, thả trang trí để thêm vào giỏ hàng."
          action={
            <Link to="/products" className="btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold">
              Mua sắm ngay <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: 'Giỏ hàng' }]} />
      <h1 className="mb-6 text-2xl font-extrabold text-[var(--text-primary)]">
        Giỏ hàng ({items.reduce((s, i) => s + i.quantity, 0)} sản phẩm)
      </h1>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        {/* Items */}
        <div className="surface divide-y divide-[var(--border-subtle)] rounded-2xl">
          {items.map((item) => (
            <div key={`${item.productId}-${item.variantId}`} className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
              <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center sm:gap-4">
                <Link to={`/products/${item.slug}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[var(--bg-muted)] sm:h-24 sm:w-24">
                  <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                </Link>

                <div className="min-w-0 flex-1">
                  <Link to={`/products/${item.slug}`} className="line-clamp-2 text-sm font-bold text-[var(--text-primary)] hover:text-[var(--accent)]">
                    {item.name}
                  </Link>
                  <div className="mt-1 flex flex-wrap gap-1 text-[11px] text-[var(--text-muted)] sm:gap-1.5 sm:text-xs">
                    <span className="rounded bg-[var(--bg-muted)] px-1.5 py-0.5">{item.lightColor}</span>
                    <span className="rounded bg-[var(--bg-muted)] px-1.5 py-0.5">{item.wattage}</span>
                    <span className="rounded bg-[var(--bg-muted)] px-1.5 py-0.5">{item.dimensions}</span>
                  </div>
                  <div className="mt-1.5 text-sm font-bold text-[var(--accent)]">{formatVND(item.unitPrice)}</div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                <div className="flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.productId, item.variantId, item.quantity - 1)}
                    className="flex h-8 w-8 items-center justify-center hover:text-[var(--accent)]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-xs font-semibold">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.productId, item.variantId, item.quantity + 1)}
                    className="flex h-8 w-8 items-center justify-center hover:text-[var(--accent)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    {formatVND(item.unitPrice * item.quantity)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(item.productId, item.variantId)}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                    title="Xóa"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <aside className="surface h-fit rounded-2xl p-5">
          <h2 className="text-base font-bold text-[var(--text-primary)]">Tóm tắt đơn hàng</h2>

          <form onSubmit={handleApplyCoupon} className="mt-4 flex gap-2">
            <div className="relative flex-1">
              <Ticket className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Mã giảm giá"
                className="input-field py-2 pl-9 uppercase"
              />
            </div>
            <button type="submit" disabled={checkingCoupon} className="btn-secondary shrink-0 rounded-xl px-4 text-xs font-semibold">
              Áp dụng
            </button>
          </form>

          {appliedCoupon && (
            <div className="mt-2 flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
              <span>Đã áp dụng <strong>{appliedCoupon.code}</strong></span>
              <button
                type="button"
                onClick={() => {
                  setAppliedCoupon(null);
                  setDiscount(0);
                  setCouponInput('');
                }}
                className="font-semibold hover:underline"
              >
                Gỡ
              </button>
            </div>
          )}

          <div className="mt-5 space-y-2.5 border-t border-[var(--border-subtle)] pt-4 text-sm">
            <div className="flex justify-between text-[var(--text-secondary)]">
              <span>Tạm tính</span>
              <span>{formatVND(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                <span>Giảm giá</span>
                <span>-{formatVND(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[var(--text-secondary)]">
              <span>Phí vận chuyển</span>
              <span>{shippingFee === 0 ? 'Miễn phí' : formatVND(shippingFee)}</span>
            </div>
            {shippingFee > 0 && (
              <p className="text-[11px] text-[var(--text-muted)]">
                Mua thêm {formatVND((settings.freeShippingThreshold || 1000000) - subtotal)} để được miễn phí vận chuyển.
              </p>
            )}
            <div className="flex justify-between border-t border-[var(--border-subtle)] pt-3 text-base font-extrabold text-[var(--text-primary)]">
              <span>Tổng cộng</span>
              <span className="text-[var(--accent)]">{formatVND(total)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              navigate('/checkout', {
                state: appliedCoupon ? { couponCode: appliedCoupon.code } : undefined,
              })
            }
            className="btn-primary mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold"
          >
            Tiến hành thanh toán <ArrowRight className="h-4 w-4" />
          </button>
        </aside>
      </div>
    </div>
  );
}
