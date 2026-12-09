import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.ecoleglobale.erp",
  appName: "ECOLE ERP",
  webDir: "www",
  server: {
    url: "https://erp-ecoleglobale.vercel.app",
    cleartext: false,
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: "#FFFFFF",
      showSpinner: true,
      spinnerColor: "#FFFFFF",
      androidSpinnerStyle: "large",
    },
  },
};

export default config;
