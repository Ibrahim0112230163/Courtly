import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import { Header, Footer } from "@/components/header";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Courtly — Your next game starts here",
    template: "%s | Courtly",
  },
  description:
    "Discover neighborhood courts in Dhaka. Find your sport, reserve a time, and get back to the game.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        <link rel="stylesheet" href="/fonts/google-fonts.css" />
      </head>
      <body>
        <Providers>
          <a href="#main" className="skip-link">
            Skip to content
          </a>
          <Header />
          <main id="main">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
