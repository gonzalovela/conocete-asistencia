import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://asistencia.conocete.acropolis.pe"),
  title: "Conócete Asistencia",
  description: "Dashboard de asistencia e inscritos para Conócete a ti mismo.",
  icons: {
    icon: [
      { url: "/megafono.png", type: "image/png" },
      { url: "/conocete-clarin.svg", type: "image/svg+xml" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/megafono.png",
    apple: "/megafono.png",
  },
  openGraph: {
    title: "Conócete Asistencia",
    description: "Dashboard de asistencia e inscritos para Conócete a ti mismo.",
    url: "https://asistencia.conocete.acropolis.pe",
    siteName: "Conócete Asistencia",
    images: [
      {
        url: "/megafono.png",
        width: 1024,
        height: 1024,
        alt: "Conócete Asistencia con megáfono de difusión",
      },
    ],
    locale: "es_PE",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Conócete Asistencia",
    description: "Dashboard de asistencia e inscritos para Conócete a ti mismo.",
    images: ["/megafono.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
