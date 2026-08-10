import type { Metadata } from "next";
import { Hanken_Grotesk, Fraunces } from "next/font/google";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import "./globals.css";

const hankenGrotesk = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-hanken-grotesk",
  weight: ["300", "700"],
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  weight: ["400"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Zenara — Masajes y bienestar",
  description:
    "Masajes, presoterapia y tratamientos de bienestar. Reservá tu turno online.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className={`${hankenGrotesk.variable} ${fraunces.variable} font-sans antialiased flex min-h-screen flex-col`}>
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
