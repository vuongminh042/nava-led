import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useRealtime } from '../hooks/useRealtime';

const SettingsContext = createContext(null);

const DEFAULT_SETTINGS = {
  storeName: 'NAVA LED',
  logo: { url: '/logo.svg', publicId: '' },
  tagline: 'Giải pháp chiếu sáng LED hiện đại cho mọi không gian',
  hotline: '0373256336',
  email: 'lienhe@navaled.vn',
  address: '246 Ỷ La - Dương Nội - Hà Đông - Hà Nội',
  openingHours: '08:00 - 17:00 (Thứ 2 - Thứ 7)',
  shippingFee: 30000,
  freeShippingThreshold: 1000000,
  bankInfo: {
    bankId: 'VCB',
    bankName: 'Vietcombank',
    accountNo: '0123456789',
    accountName: 'CONG TY TNHH NAVA LED',
  },
  banners: [],
};

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [cloudinaryReady, setCloudinaryReady] = useState(false);

  const reloadSettings = async () => {
    try {
      const { data } = await api.get('/settings');
      if (data.settings) setSettings({ ...DEFAULT_SETTINGS, ...data.settings });
      setCloudinaryReady(Boolean(data.cloudinaryReady));
    } catch {
      // keep defaults
    }
  };

  useEffect(() => {
    reloadSettings();
  }, []);

  // Realtime: refresh store settings when admin updates them
  useRealtime(['settings'], reloadSettings);

  return (
    <SettingsContext.Provider value={{ settings, cloudinaryReady, reloadSettings, setSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
