import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Property Search Engine — Abundance Abode Realty",
  description:
    "AI-powered Property Intelligence, Discovery and Sourcing SaaS for Nigerian real estate professionals.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
