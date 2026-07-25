import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QUANT-FX | Technical Analysis & Pattern Engine Dashboard",
  description: "Automated Forex technical analysis, chart pattern recognition (W/M shapes), and real-time opportunity alerts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#0b0e14] text-slate-100 min-h-screen antialiased">
        {children}
      </body>
    </html>
  );
}
