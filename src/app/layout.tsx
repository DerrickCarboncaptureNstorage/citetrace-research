import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CiteTrace Research",
  description: "Journal-ready manuscripts backed by traceable evidence."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
