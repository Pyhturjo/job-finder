import type { Metadata } from "next";
import { Geist } from "next/font/google";
import type { ReactNode } from "react";
import { FetchProvider } from "@/components/fetch-provider";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  title: { default: "Job Finder", template: "%s | Job Finder" },
  description: "Finds working student software jobs in Germany.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={geist.variable}>
      <body className="min-h-screen pb-16 font-sans antialiased md:pb-0">
        <SiteHeader />
        <FetchProvider>{children}</FetchProvider>
      </body>
    </html>
  );
}
