import type { Metadata } from "next";
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { AppShell } from "@/components/layout/AppShell";
import { ChatbotWidget } from "@/components/chatbot/ChatbotWidget";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RedLink — Connecting Lives, Saving Lives",
  description:
    "RedLink is a blood donation platform connecting verified donors with patients and hospitals in real time.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-[#0F172A] font-sans">
        <AppShell>{children}</AppShell>
        <ChatbotWidget />
        <Toaster closeButton richColors position="top-right" />
      </body>
    </html>
  );
}
