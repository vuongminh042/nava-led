export const EMAIL_REGEX = /^[a-zA-Z0-9](?:[a-zA-Z0-9._%+-]*[a-zA-Z0-9])?@(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/;
export const VN_PHONE_REGEX = /^(0|\+84)(3|5|7|8|9)\d{8}$/;
// Vietnamese + Latin letters with single/multiple spaces, apostrophe or hyphen
export const NAME_REGEX = /^[\p{L}\s'-]+$/u;
export const HAS_UPPER = /[A-Z]/;
export const HAS_LOWER = /[a-z]/;
export const HAS_DIGIT = /\d/;
export const HAS_SPECIAL = /[^A-Za-z0-9\s]/;
export const HAS_SPACE = /\s/;

export function normalizePhone(value = '') {
  return String(value).replace(/[\s.-]/g, '');
}

export function validateEmailStrict(value = '') {
  const trimmed = String(value).trim();
  if (!trimmed) return 'Vui lòng nhập email.';
  if (HAS_SPACE.test(trimmed)) return 'Email không được chứa khoảng trắng.';
  if (trimmed.length > 120) return 'Email tối đa 120 ký tự.';
  if (trimmed.includes('..')) return 'Email không được chứa hai dấu chấm liên tiếp.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Email không đúng định dạng (ví dụ: ten@domain.com).';
  return '';
}

export function validateNameStrict(value = '') {
  const trimmed = String(value).trim().replace(/\s+/g, ' ');
  if (!trimmed) return 'Vui lòng nhập họ và tên.';
  if (trimmed.length < 2) return 'Họ và tên phải có ít nhất 2 ký tự.';
  if (trimmed.length > 80) return 'Họ và tên tối đa 80 ký tự.';
  if (!NAME_REGEX.test(trimmed)) return 'Họ và tên chỉ được chứa chữ cái, khoảng trắng và dấu gạch nối.';
  return '';
}

export function validatePhoneVN(value = '', { required = false } = {}) {
  const cleaned = normalizePhone(value);
  if (!cleaned) return required ? 'Vui lòng nhập số điện thoại.' : '';
  if (!VN_PHONE_REGEX.test(cleaned)) {
    return 'Số điện thoại VN không hợp lệ (10 số, bắt đầu bằng 03, 05, 07, 08, 09 hoặc +84).';
  }
  return '';
}

export function getPasswordRules(password = '') {
  return [
    { key: 'len', label: 'Từ 8 đến 64 ký tự', ok: password.length >= 8 && password.length <= 64 },
    { key: 'upper', label: 'Có ít nhất 1 chữ in hoa (A-Z)', ok: HAS_UPPER.test(password) },
    { key: 'lower', label: 'Có ít nhất 1 chữ thường (a-z)', ok: HAS_LOWER.test(password) },
    { key: 'digit', label: 'Có ít nhất 1 chữ số (0-9)', ok: HAS_DIGIT.test(password) },
    { key: 'special', label: 'Có ít nhất 1 ký tự đặc biệt (!@#$%...)', ok: HAS_SPECIAL.test(password) },
    { key: 'nospace', label: 'Không chứa khoảng trắng', ok: password.length > 0 && !HAS_SPACE.test(password) },
  ];
}

export function validatePasswordStrict(password = '') {
  if (!password) return 'Vui lòng nhập mật khẩu.';
  if (HAS_SPACE.test(password)) return 'Mật khẩu không được chứa khoảng trắng.';
  if (password.length < 8) return 'Mật khẩu phải có ít nhất 8 ký tự.';
  if (password.length > 64) return 'Mật khẩu tối đa 64 ký tự.';
  if (!HAS_UPPER.test(password)) return 'Mật khẩu phải có ít nhất 1 chữ in hoa (A-Z).';
  if (!HAS_LOWER.test(password)) return 'Mật khẩu phải có ít nhất 1 chữ thường (a-z).';
  if (!HAS_DIGIT.test(password)) return 'Mật khẩu phải có ít nhất 1 chữ số (0-9).';
  if (!HAS_SPECIAL.test(password)) return 'Mật khẩu phải có ít nhất 1 ký tự đặc biệt (vd: @, #, $, !).';
  return '';
}

export function validatePasswordLogin(password = '') {
  if (!password) return 'Vui lòng nhập mật khẩu.';
  if (password.trim().length === 0) return 'Mật khẩu không được chỉ chứa khoảng trắng.';
  if (password.length < 6) return 'Mật khẩu phải có ít nhất 6 ký tự.';
  if (password.length > 100) return 'Mật khẩu tối đa 100 ký tự.';
  return '';
}

export function validateConfirmPassword(password = '', confirmPassword = '') {
  if (!confirmPassword) return 'Vui lòng xác nhận lại mật khẩu.';
  if (password !== confirmPassword) return 'Mật khẩu xác nhận không khớp.';
  return '';
}

export const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
export const MAX_AVATAR_SIZE = 5 * 1024 * 1024;

export function validateAvatarFile(file) {
  if (!file) return 'Vui lòng chọn một file ảnh.';
  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    return 'Chỉ chấp nhận định dạng ảnh JPG, PNG, WEBP, GIF hoặc AVIF.';
  }
  if (file.size > MAX_AVATAR_SIZE) {
    return 'Dung lượng ảnh đại diện tối đa 5MB.';
  }
  return '';
}
