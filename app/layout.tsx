import type { Metadata } from "next";
import {Inter} from "next/font/google";
import Navbar from "@/components/navbar/Navbar";
import "./globals.css";
import { Analytics } from '@vercel/analytics/next';
import { CartProvider } from "@/components/cart/CartProvider";
import Footer from "@/components/home/Footer";
import Providers from "./providers";



const inter = Inter({subsets:['latin']});

export const metadata: Metadata = {
  title: "YAPLEATHER",
  description: "Learn, Craft, and Master Leatherwork",
  icons: {
    icon: '/favicon.ico', // Update this path if your favicon is named differently or located in a subdirectory
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          <CartProvider>
            <Navbar />

            <main>{children}</main>

            <Footer />
          </CartProvider>
        </Providers>

        <Analytics />
      </body>
    </html>
  );
}
