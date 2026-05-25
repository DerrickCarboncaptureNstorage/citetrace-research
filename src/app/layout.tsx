import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ScholaSeal",
  description: "Research integrity, evidence traceability, and journal compliance for every discipline."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
