import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "ANIMA 3D Studio — Professional Cartoon Animation Platform",
  description:
    "World-class professional 3D cartoon animation studio. Create cinematic animations with Disney/Pixar-quality characters, automatic 3D environment assembly, neural lip-sync, and multi-track cinematography.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} dark`}>
      <body className="antialiased min-h-full bg-[#07090f] text-slate-100 flex flex-col">
        {children}
      </body>
    </html>
  );
}
