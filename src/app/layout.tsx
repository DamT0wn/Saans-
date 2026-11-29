import { connection } from "next/server";
import type { Metadata } from "next";
import "@fontsource-variable/hanken-grotesk/wght.css";
import "@fontsource-variable/newsreader/wght.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Saans · Urban air quality",
  description:
    "Understand particulate air pollution and find lower-pollution hours for your household.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
