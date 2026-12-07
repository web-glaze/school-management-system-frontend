import type { Metadata, Viewport } from "next";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "sonner";
import { Google_Sans } from "next/font/google";
import PWARegister from "@/components/pwa-register";

export const metadata: Metadata = {
  title: "ECOLE ERP",
  applicationName: "ECOLE ERP",
  description: "ECOLE Global School ERP",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ECOLE",
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/icons/icon-192x192.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

const googleSans = Google_Sans({
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-['Google_Sans']">
        <PWARegister />

        <TooltipProvider delayDuration={0}>{children}</TooltipProvider>
        <Toaster
          position="top-right"
          richColors
          toastOptions={{
            classNames: {
              title: "!font-bold font-['Google_Sans']",
              description: "font-['Google_Sans']",
            },
          }}
        />
      </body>
    </html>
  );
}
