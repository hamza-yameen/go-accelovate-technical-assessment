import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ServiceWorker } from "@/components/pwa/service-worker";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Resource Directory",
  description: "Find local resources and services",
  applicationName: "Resource Directory",
  // iOS "Add to Home Screen": open full screen with this name. The icon is app/apple-icon.png.
  appleWebApp: { capable: true, title: "Resources", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#171717",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      {/* Extensions such as ColorZilla add attributes to <body> before React loads; ignore them. */}
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
