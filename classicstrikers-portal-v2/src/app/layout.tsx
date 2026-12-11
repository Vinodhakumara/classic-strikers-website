import { RegisterWorker } from "@/components/register-worker";
import { ViewBeacon } from "@/components/view-beacon";
import { ThemeStyle } from "@/components/theme-style";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { Oswald, Source_Sans_3, Source_Serif_4 } from "next/font/google";
import { Suspense } from "react";
import { HeaderFallback, SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AuctionAlerts } from "@/components/auction-alerts";
import { StickyRegister } from "@/components/sticky-register";
import { themeScript } from "@/components/theme-toggle";
import "./globals.css";

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source",
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
});

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-oswald",
});

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const proto = requestHeaders.get("x-forwarded-proto") ?? (host?.startsWith("127.") || host?.startsWith("localhost") ? "http" : "https");
  return { metadataBase: host ? new URL(`${proto}://${host}`) : undefined, ...baseMetadata };
}

const baseMetadata: Metadata = {
  openGraph: { images: [{ url: "/og.png", width: 1200, height: 630, alt: "Classic Strikers" }], type: "website" },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
  title: {
    default: "Classic Strikers",
    template: "%s · Classic Strikers",
  },
  description:
    "Classic Strikers club tournament. Register as a player, join the auction from a 500 CSP base price, and play for your group. The group with the most wins takes the tournament.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${sourceSans.variable} ${sourceSerif.variable} ${oswald.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col" suppressHydrationWarning>
        <Suspense fallback={null}>
          <ThemeStyle />
        </Suspense>
        <a
          href="#content"
          className="absolute top-3 left-3 -translate-y-24 bg-card px-3 py-2 text-sm focus:translate-y-0"
        >
          Skip to content
        </a>
        <div className="print:hidden">
          <Suspense fallback={<HeaderFallback />}>
            <SiteHeader />
          </Suspense>
        </div>
        <Suspense fallback={null}>
          <AuctionAlerts />
        </Suspense>
        <RegisterWorker />
        <Suspense fallback={null}>
          <ViewBeacon />
        </Suspense>
        <main id="content" className="flex-1">
          {children}
        </main>
        <div className="print:hidden">
          <Suspense fallback={<div className="h-24" />}>
            <SiteFooter />
          </Suspense>
          <Suspense fallback={null}>
            <StickyRegister />
          </Suspense>
        </div>
      </body>
    </html>
  );
}
