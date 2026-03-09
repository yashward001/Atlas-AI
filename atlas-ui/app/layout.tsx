import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Atlas UI",
  description: "UI-only Atlas console built with Next.js App Router + TailwindCSS"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
