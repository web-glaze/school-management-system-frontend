import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ecoleglobale.erp',
  appName: 'ECOLE ERP',
  webDir: 'www',
  server: {
    url: 'https://erp-ecoleglobale.vercel.app',
    cleartext: false,
  },
};

export default config;