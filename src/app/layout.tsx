import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CineMind Studio AI — Your vision, directed.",
  description: "Imagine it. Direct it. Create it. The cinematic AI studio.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
