
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DM_Sans, JetBrains_Mono, Newsreader } from "next/font/google";
import { ScoutIQProvider } from "@/context/ScoutIQContext";
import "./globals.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "Prospectra B2B Prospect Intelligence Platform",
  description:
    "Discover. Investigate. Prioritize. Olostep-powered B2B prospect discovery and website intelligence platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${newsreader.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
      >
        <ScoutIQProvider>{children}</ScoutIQProvider>
      </body>
    </html>
  );
}
