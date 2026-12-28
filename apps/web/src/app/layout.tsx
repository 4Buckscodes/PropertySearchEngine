import type { Metadata } from "next";
import "./globals.css";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://property-search-engine-git-main-jfolawaley-8796s-projects.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "Property Search Engine — Abundance Abode Realty",
    template: "%s | Property Search Engine",
  },
  description:
    "AI-powered Property Intelligence, Discovery and Sourcing SaaS for Nigerian real estate professionals. Source, verify, compare, and present Lagos properties with confidence.",
  keywords: [
    "Property Search Engine",
    "Abundance Abode Realty",
    "Lagos real estate intelligence",
    "Nigeria property sourcing SaaS",
    "AI property search Nigeria",
    "real estate verification Lagos",
    "property shortlist generator",
  ],
  authors: [{ name: "Abundance Abode Realty" }],
  creator: "Abundance Abode Realty",
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: APP_URL,
    siteName: "Property Search Engine by Abundance Abode Realty",
    title: "Property Search Engine — Abundance Abode Realty",
    description:
      "Transform scattered property advertisements into organised, verified, and client-ready property intelligence across Lagos, Nigeria.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Property Search Engine — Abundance Abode Realty",
    description:
      "AI-powered Property Intelligence, Discovery and Sourcing SaaS for Nigerian real estate professionals.",
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "/",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "Abundance Abode Realty",
      url: APP_URL,
      areaServed: {
        "@type": "Country",
        name: "Nigeria",
      },
    },
    {
      "@type": "SoftwareApplication",
      name: "Property Search Engine (PSE)",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description:
        "AI-powered Property Intelligence, Discovery, Verification, and Sourcing SaaS for independent real estate agents and agencies in Nigeria.",
      provider: {
        "@type": "Organization",
        name: "Abundance Abode Realty",
      },
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "NGN",
      },
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
