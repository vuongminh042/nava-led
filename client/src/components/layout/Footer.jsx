import { Link } from 'react-router-dom';
import { Lightbulb, Phone, Mail, MapPin, Clock } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';

export function Footer() {
  const { settings } = useSettings();

  return (
    <footer className="mt-12 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:mt-16 no-print">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid grid-cols-2 gap-8 lg:grid-cols-4 lg:gap-10">
          <div className="col-span-2 lg:col-span-1">
            <Link to="/" className="flex items-center gap-2.5">
              {settings.logo?.url ? (
                <img src={settings.logo.url} alt={settings.storeName || 'Logo'} className="h-9 max-w-36 object-contain" />
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-white dark:text-slate-950">
                  <Lightbulb className="h-5 w-5" />
                </span>
              )}
              <span className="text-lg font-extrabold text-[var(--text-primary)]">{settings.storeName}</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">{settings.tagline}</p>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">Danh mục nổi bật</h4>
            <ul className="space-y-2 text-sm text-[var(--text-muted)]">
              <li><Link to="/products?category=den-am-tran" className="hover:text-[var(--accent)]">Đèn âm trần</Link></li>
              <li><Link to="/products?category=den-roi-ray" className="hover:text-[var(--accent)]">Đèn rọi ray</Link></li>
              <li><Link to="/products?category=den-tha-trang-tri" className="hover:text-[var(--accent)]">Đèn thả trang trí</Link></li>
              <li><Link to="/products?category=den-panel-tuyp" className="hover:text-[var(--accent)]">Đèn Panel & Tuýp LED</Link></li>
              <li><Link to="/products?category=den-ngoai-troi" className="hover:text-[var(--accent)]">Đèn ngoài trời</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">Hỗ trợ khách hàng</h4>
            <ul className="space-y-2 text-sm text-[var(--text-muted)]">
              <li><Link to="/track-order" className="hover:text-[var(--accent)]">Tra cứu đơn hàng</Link></li>
              <li><Link to="/cart" className="hover:text-[var(--accent)]">Giỏ hàng của tôi</Link></li>
              <li><Link to="/account/orders" className="hover:text-[var(--accent)]">Lịch sử mua hàng</Link></li>
              <li><Link to="/account/wishlist" className="hover:text-[var(--accent)]">Sản phẩm yêu thích</Link></li>
              <li><Link to="/dieu-khoan-su-dung" className="hover:text-[var(--accent)]">Điều khoản sử dụng</Link></li>
              <li><Link to="/chinh-sach-bao-mat" className="hover:text-[var(--accent)]">Chính sách bảo mật</Link></li>
            </ul>
          </div>

          <div className="col-span-2 lg:col-span-1">
            <h4 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">Liên hệ showroom</h4>
            <ul className="space-y-2.5 text-sm text-[var(--text-muted)]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span>{settings.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span>{settings.hotline}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span>{settings.email}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span>{settings.openingHours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row">
          <span>© {new Date().getFullYear()} {settings.storeName}. Bảo lưu mọi quyền.</span>
        </div>
      </div>
    </footer>
  );
}
