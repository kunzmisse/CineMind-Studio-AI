import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CineMind Studio AI — L’atelier des histoires",
  description: "Imagine, développe et dirige tes projets cinématographiques dans un studio créatif propulsé par l’IA.",
  applicationName: "CineMind Studio AI",
  themeColor: "#090a0b",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
