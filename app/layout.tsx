import type { Metadata } from "next";
import { Caveat, Instrument_Sans } from "next/font/google";
import Footer from "@/components/Footer";
import Orbs from "@/components/Orbs";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const caveat = Caveat({ variable: "--font-hand", subsets: ["latin"] });
const instrumentSans = Instrument_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: { default: "Mubeen", template: "%s | Mubeen" },
  description: "AI Engineer and content creator.",
  // Next fills the Open Graph title and description from each page's own.
  openGraph: { type: "website", siteName: "Mubeen", locale: "en" },
};

// Runs before first paint so a saved dark theme never flashes light.
const themeScript = `try{if(localStorage.getItem("theme")==="dark")document.documentElement.dataset.theme="dark"}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={`${caveat.variable} ${instrumentSans.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <div className="page">
          <Orbs />
          {children}
          <Footer />
        </div>
      </body>
    </html>
  );
}
