import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { CashWarProvider } from "@/components/CashWarProvider";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { StartupSlotMachine } from "@/components/StartupSlotMachine";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600", "700"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: "Cash War — Luke vs. Dylan",
  description:
    "Head-to-head brother money-earning competition tracked every Sunday in British Pound Sterling (£).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-GB"
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="cashwar-backdrop flex min-h-screen flex-col antialiased selection:bg-amber-400/30 selection:text-amber-100">
        <CashWarProvider>
          <StartupSlotMachine />
          <Navbar />
          <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 py-5 sm:px-6 sm:py-8">
            {children}
          </main>
          <Footer />
        </CashWarProvider>
      </body>
    </html>
  );
}
