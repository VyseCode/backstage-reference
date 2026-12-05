import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Backstage | Developer Portal",
  description: "An internal developer portal for the fictional Northstar engineering org.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
