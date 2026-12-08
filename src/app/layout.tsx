import type { Metadata, Viewport } from "next";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "sonner";
import { Google_Sans } from "next/font/google";
import InstallAppButton from "@/components/InstallAppButton";
import SplashScreenController from "@/components/SplashScreenController";
import PullToRefresh from "@/components/PullToRefresh";

export const metadata: Metadata = {
  title: "ECOLE ERP",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 5,
  userScalable: true,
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
        <SplashScreenController />
        <PullToRefresh />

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
        <InstallAppButton />
      </body>
    </html>
  );
}
