import axios from 'axios';

let accessToken = null;
let onUnauthorized = null;
let refreshRequest = null;

export function setAccessToken(token) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

export function refreshSession() {
  if (!refreshRequest) {
    refreshRequest = axios
      .post('/api/auth/refresh', {}, { withCredentials: true })
      .then(({ data }) => {
        accessToken = data.accessToken;
        return data;
      })
      .catch((error) => {
        accessToken = null;
        if (onUnauthorized) onUnauthorized();
        throw error;
      })
      .finally(() => {
        refreshRequest = null;
      });
  }
  return refreshRequest;
}

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const isAuthEndpoint =
      original?.url?.includes('/auth/login') ||
      original?.url?.includes('/auth/admin/login') ||
      original?.url?.includes('/auth/register') ||
      original?.url?.includes('/auth/refresh');

    if (error.response?.status === 401 && !original._retry && !isAuthEndpoint) {
      original._retry = true;
      try {
        const data = await refreshSession();
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch (refreshErr) {
        return Promise.reject(refreshErr);
      }
    }

    return Promise.reject(error);
  }
);

export function getErrorMessage(err, fallback = 'Đã xảy ra lỗi, vui lòng thử lại.') {
  return err?.response?.data?.message || err?.message || fallback;
}
