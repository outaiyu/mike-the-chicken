import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mike the Chicken Fan Hub",
  description: "Updates, fan projects, comments, and problem reports for Mike the Chicken.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-[#fff8e7] text-[#2d1b00]">
        <SiteHeader />
        {children}
        <footer className="border-t border-amber-900/10 px-5 py-6 text-center text-xs text-amber-900/60">
          Made for fans of Mike the Chicken.
        </footer>
      </body>
    </html>
  );
}
