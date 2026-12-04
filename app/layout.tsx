import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tendly — allowances that run themselves",
  description:
    "Tendly is an always-on agent on Celo that sends your child's allowance on schedule, under spending limits the chain enforces.",
  icons: { icon: "/logo.svg" },
};

export const viewport: Viewport = { themeColor: "#0f1f17" };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${jakarta.variable} antialiased`}>{children}</body>
    </html>
  );
}
