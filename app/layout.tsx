import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Outfit, Syne } from "next/font/google";
import { BackgroundFX } from "@/components/BackgroundFX";
import { EffectsProvider } from "@/components/effects";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { PixelLizard } from "@/components/PixelLizard";
import { TopBar } from "@/components/TopBar";
import "./globals.css";

const sans = Outfit({ subsets: ["latin"], variable: "--font-sans" });
const display = Syne({ subsets: ["latin"], variable: "--font-display" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: {
    default: "GEAR-5",
    template: "%s · GEAR-5",
  },
  description:
    "Solana token & wallet security intelligence. Scan a token, ask the agent, or autopsy a wallet. Not financial advice.",
  applicationName: "GEAR-5",
  openGraph: {
    siteName: "GEAR-5",
    title: "GEAR-5",
    description:
      "Solana token & wallet security intelligence. Scan a token, ask the agent, or autopsy a wallet. Not financial advice.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "GEAR-5",
    description:
      "Solana token & wallet security intelligence. Scan a token, ask the agent, or autopsy a wallet. Not financial advice.",
  },
};

export const viewport: Viewport = {
  themeColor: "#05060a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${sans.variable} ${display.variable} ${mono.variable} bg-ink font-sans text-white antialiased`}>
        <EffectsProvider>
          <BackgroundFX />
          <PixelLizard />
          <div className="relative flex min-h-screen flex-col">
            <TopBar />
            <Header />
            <div className="flex-1">{children}</div>
            <Footer />
          </div>
        </EffectsProvider>
      </body>
    </html>
  );
}
