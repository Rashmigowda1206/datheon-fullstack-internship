import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { getCurrentUser } from "@/lib/data/auth";
import { getBackendMode } from "@/lib/data/store";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "EventGrid — Event Registration Platform",
  description:
    "Discover upcoming tech events, reserve seats atomically, join automatic waiting lists, and manage registrations securely."
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, mode] = await Promise.all([getCurrentUser(), Promise.resolve(getBackendMode())]);

  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable} ${mono.variable}`}>
      <body className="flex min-h-screen flex-col font-sans">
        <Navbar initialUser={user} mode={mode} />
        <main className="flex-1">{children}</main>
        <Footer mode={mode} />
      </body>
    </html>
  );
}
