import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import SkyShell from "@/components/layout/SkyShell";
import { LocationProvider } from "@/components/location/LocationProvider";
import "./globals.css";
import { LocaleProvider } from "./i18n/context";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const description =
  "Sky réunit la photo du jour de la NASA, la météo du jour et des jours à venir, les prochaines éclipses solaires, les phases de la Lune, le lever et le coucher du Soleil, les périgées et périhélies à venir, le ciel du soir et les prochains transits de Mercure et de Vénus visibles depuis votre position, calculés en temps réel.";

export const metadata: Metadata = {
  metadataBase: new URL("https://sky.alexishayat.me"),
  title: {
    default: "Sky — Le ciel, depuis chez vous",
    template: "%s — Sky",
  },
  description,
  applicationName: "Sky",
  keywords: [
    "astronomie",
    "photo du jour NASA",
    "APOD",
    "météo",
    "prévisions météo",
    "transit de Mercure",
    "transit de Vénus",
    "éclipse solaire",
    "phases de la Lune",
    "lever du Soleil",
    "coucher du Soleil",
    "périgée",
    "périhélie",
    "ciel du soir",
  ],
  openGraph: {
    title: "Sky — Le ciel, depuis chez vous",
    description,
    url: "https://sky.alexishayat.me",
    siteName: "Sky",
    locale: "fr_FR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#07070f",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#07070f] text-white">
        <LocaleProvider>
          <LocationProvider>
            <div className="flex flex-col flex-1 items-center bg-[#07070f]">
              {/* Stars background */}
              <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_#1a1040_0%,_#07070f_70%)]" />

              <main className="relative z-10 flex w-full max-w-6xl flex-col gap-10 px-4 py-12 sm:px-6">
                <SiteHeader />
                <SkyShell>{children}</SkyShell>
              </main>

              <SiteFooter />
            </div>
          </LocationProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
