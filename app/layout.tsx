import type { Metadata } from 'next';
import { Cormorant_Garamond, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: "SBOutfit Hasilpur — Winter '26 Luxury Streetwear & Puffer Atelier",
  description:
    "Discover Winter '26 luxury matte puffers, heavyweight hoodies, and vintage selvedge denim crafted for Hasilpur. Free local delivery and Cash on Delivery.",
  openGraph: {
    title: "SBOutfit Hasilpur — Winter '26 Luxury Streetwear & Puffer Atelier",
    description:
      "Haute-luxury winter outerwear, 420 GSM fleece hoodies, and vintage denim. Free Hasilpur delivery & Cash on Delivery.",
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "SBOutfit Hasilpur — Winter '26 Luxury Streetwear & Puffer Atelier",
    description:
      "Haute-luxury winter outerwear, 420 GSM fleece hoodies, and vintage denim. Free Hasilpur delivery & Cash on Delivery.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <body
        suppressHydrationWarning
        className="font-sans antialiased bg-[#FAFBF9] text-[#0D1F18] overflow-x-hidden selection:bg-[#0B3D2E] selection:text-white"
      >
        {children}
      </body>
    </html>
  );
}
