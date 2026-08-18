import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CountdownBanner } from "@/components/layout/CountdownBanner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL || "http://localhost:3000"),
  title: {
    default: "DashainTees — Dashain & Tihar T-Shirts, Custom Prints in Kathmandu",
    template: "%s | DashainTees",
  },
  description:
    "Festival t-shirts for Dashain and Tihar in Nepal. Browse our designs or create your own custom t-shirt. Fast delivery in Kathmandu, Bhaktapur and Lalitpur. Pay by eSewa, Khalti or Cash on Delivery.",
  keywords: [
    "Dashain t-shirt Nepal",
    "Tihar t-shirt Kathmandu",
    "custom t-shirt Nepal",
    "festival tshirt",
    "printer Kathmandu",
    "dashain 2026",
  ],
  openGraph: {
    title: "DashainTees — Dashain & Tihar T-Shirts",
    description:
      "Festival tees, custom prints and fast delivery in Kathmandu Valley. eSewa, Khalti & COD.",
    type: "website",
    locale: "en_NP",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-stone-50 text-stone-900">
        <Providers>
          <CountdownBanner />
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}