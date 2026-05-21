import type { Metadata } from "next";
import { Inter, IBM_Plex_Sans } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-ibm-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Social Copilot — One Dashboard. Every Platform.",
  description:
    "Professional social media management with AI-powered content creation, scheduling, auto-replies, and short video generation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${ibmPlexSans.variable} h-full`}
    >
      <body className="h-full antialiased">
          <Providers>{children}</Providers>
        </body>
    </html>
  );
}
