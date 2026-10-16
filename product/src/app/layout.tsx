import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk } from "next/font/google";
import { AppProvider } from "@/ui/di/AppProvider";
import "./globals.css";

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-hanken",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Vidya", template: "%s — Vidya" },
  description: "Your Vidya workspace — courses, sources, lessons and tutorials.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#f3f2f2",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={hanken.variable}>
      <body>
        <a href="#main" className="visually-hidden">
          Skip to content
        </a>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
