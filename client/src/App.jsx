import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { WishlistProvider } from './contexts/WishlistContext';
import { SettingsProvider } from './contexts/SettingsContext';
import { ChatProvider } from './contexts/ChatContext';

import { StoreLayout } from './components/layout/StoreLayout';
import { AccountLayout } from './components/layout/AccountLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { AdminRoute, ProtectedRoute } from './components/layout/RouteGuards';
import { ChatWidget } from './components/chat/ChatWidget';

// 17 Customer Pages
import { HomePage } from './pages/store/HomePage';
import { CategoriesPage } from './pages/store/CategoriesPage';
import { ProductsPage } from './pages/store/ProductsPage';
import { ProductDetailPage } from './pages/store/ProductDetailPage';
import { CartPage } from './pages/store/CartPage';
import { CheckoutPage } from './pages/store/CheckoutPage';
import { OrderSuccessPage } from './pages/store/OrderSuccessPage';
import { TrackOrderPage } from './pages/store/TrackOrderPage';
import { LoginPage } from './pages/store/LoginPage';
import { RegisterPage } from './pages/store/RegisterPage';
import { ForgotPasswordPage } from './pages/store/ForgotPasswordPage';
import { TermsPage } from './pages/store/TermsPage';
import { PrivacyPolicyPage } from './pages/store/PrivacyPolicyPage';
import { ResetPasswordPage } from './pages/store/ResetPasswordPage';
import { AccountProfilePage } from './pages/store/AccountProfilePage';
import { AccountAddressesPage } from './pages/store/AccountAddressesPage';
import { AccountOrdersPage } from './pages/store/AccountOrdersPage';
import { AccountOrderDetailPage } from './pages/store/AccountOrderDetailPage';
import { AccountWishlistPage } from './pages/store/AccountWishlistPage';
import { PostsPage } from './pages/store/PostsPage';
import { PostDetailPage } from './pages/store/PostDetailPage';

// 12 Admin Pages
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminProductsPage } from './pages/admin/AdminProductsPage';
import { AdminInventoryPage } from './pages/admin/AdminInventoryPage';
import { AdminProductFormPage } from './pages/admin/AdminProductFormPage';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage';
import { AdminBrandsPage } from './pages/admin/AdminBrandsPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminOrderDetailPage } from './pages/admin/AdminOrderDetailPage';
import { AdminCouponsPage } from './pages/admin/AdminCouponsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminReviewsPage } from './pages/admin/AdminReviewsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminPostsPage } from './pages/admin/AdminPostsPage';
import { AdminPostFormPage } from './pages/admin/AdminPostFormPage';
import { AdminChatPage } from './pages/admin/AdminChatPage';

import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <ThemeProvider>
      <SettingsProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <ChatProvider>
                <BrowserRouter>
                  <Toaster
                    position="top-right"
                    toastOptions={{
                      duration: 3000,
                      style: {
                        background: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '14px',
                        fontSize: '13px',
                      },
                    }}
                  />
                  <Routes>
                    {/* Admin Login (standalone) */}
                    <Route path="/admin/login" element={<AdminLoginPage />} />

                    {/* Protected Admin Routes (11 pages + AdminLogin = 12) */}
                    <Route element={<AdminRoute />}>
                      <Route path="/admin" element={<AdminLayout />}>
                        <Route index element={<AdminDashboardPage />} />
                        <Route path="products" element={<AdminProductsPage />} />
                        <Route path="products/new" element={<AdminProductFormPage />} />
                        <Route path="products/:id/edit" element={<AdminProductFormPage />} />
                        <Route path="inventory" element={<AdminInventoryPage />} />
                        <Route path="categories" element={<AdminCategoriesPage />} />
                        <Route path="brands" element={<AdminBrandsPage />} />
                        <Route path="orders" element={<AdminOrdersPage />} />
                        <Route path="orders/:id" element={<AdminOrderDetailPage />} />
                        <Route path="coupons" element={<AdminCouponsPage />} />
                        <Route path="users" element={<AdminUsersPage />} />
                        <Route path="reviews" element={<AdminReviewsPage />} />
                        <Route path="posts" element={<AdminPostsPage />} />
                        <Route path="posts/new" element={<AdminPostFormPage />} />
                        <Route path="posts/:id/edit" element={<AdminPostFormPage />} />
                        <Route path="chat" element={<AdminChatPage />} />
                        <Route path="settings" element={<AdminSettingsPage />} />
                      </Route>
                    </Route>

                    {/* Customer Storefront Routes (17 pages + 404) */}
                    <Route element={<StoreLayout />}>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/categories" element={<CategoriesPage />} />
                      <Route path="/products" element={<ProductsPage />} />
                      <Route path="/products/:slug" element={<ProductDetailPage />} />
                      <Route path="/cart" element={<CartPage />} />
                      <Route path="/checkout" element={<CheckoutPage />} />
                      <Route path="/order-success/:code" element={<OrderSuccessPage />} />
                      <Route path="/track-order" element={<TrackOrderPage />} />
                      <Route path="/posts" element={<PostsPage />} />
                      <Route path="/posts/:slug" element={<PostDetailPage />} />
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/register" element={<RegisterPage />} />
                      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                      <Route path="/dieu-khoan-su-dung" element={<TermsPage />} />
                      <Route path="/chinh-sach-bao-mat" element={<PrivacyPolicyPage />} />
                      <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

                      <Route element={<ProtectedRoute />}>
                        <Route path="/account" element={<AccountLayout />}>
                          <Route path="profile" element={<AccountProfilePage />} />
                          <Route path="addresses" element={<AccountAddressesPage />} />
                          <Route path="orders" element={<AccountOrdersPage />} />
                          <Route path="orders/:id" element={<AccountOrderDetailPage />} />
                          <Route path="wishlist" element={<AccountWishlistPage />} />
                        </Route>
                      </Route>

                      <Route path="*" element={<NotFoundPage />} />
                    </Route>
                  </Routes>

                  <ChatWidget />
                </BrowserRouter>
              </ChatProvider>
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </SettingsProvider>
    </ThemeProvider>
  );
}