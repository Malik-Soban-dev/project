import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";

const mona = localFont({
  src: "../fonts/mona-sans-latin-wdth-normal.woff2",
  variable: "--font-mona",
  weight: "200 900",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
});
const urdu = localFont({ src: "../fonts/aasra-urdu.woff2", variable: "--font-urdu", display: "swap", preload: false, adjustFontFallback: false });
const hindi = localFont({ src: "../fonts/aasra-hindi.woff2", variable: "--font-hindi", display: "swap", preload: false, adjustFontFallback: false });

const site = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  ...(site ? { metadataBase: new URL(site) } : {}),
  title: { default: "AASRA. Wear your shelter.", template: "%s | AASRA" },
  description: "AASRA makes coats, knits, kurtas and everyday clothes with room to lean into. Free returns window, honest delivery dates and pay on delivery.",
  applicationName: "AASRA",
};

export const viewport: Viewport = { themeColor: "#4a0c1e", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${mona.variable} ${urdu.variable} ${hindi.variable}`}>
      <body>{children}</body>
    </html>
  );
}
